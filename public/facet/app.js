
(() => {
"use strict";
// ======================================================================
// Facet Care — demonstration build. All residents are FICTIONAL.
// Modules share one state object (S) fed by live database subscriptions.
// ======================================================================
const H = 3600e3, MIN = 60e3, DAY = 24 * H;
const TIMEOUT_MS = 15 * MIN;
const S = {
  cfg: null, res: {}, tasks: {}, events: [], mar: {}, staff: {}, audit: [], udas: {}, reviews: {}, reminders: {}, tts: null, dictation: null, posts: {}, msgs: [], desk: {}, shifts: {}, kudos: {}, training: {}, qapi: {},
  loaded: { cfg: false, res: false, staff: false }, dbState: "connecting",
  db: null, sample: null, session: null, view: "dashboard", tab: "overview",
  hall: null, passTime: null, filters: { taskHall: "all", taskStatus: "open", monHall: "all", docHall: "all", hoHall: "all", hoWin: "shift" },
  chat: [], chatBusy: false, checkoff: {}, hub: {}, orient: {}, steps: {}, procOpen: null, demoStep: null, cc: {}, ccTab: "brief", audits: {}, binder: {}, survTab: "findings", survArea: "all", mockAI: null, mockRid: null, tpl: {}, tplCat: "all", planTime: null, planAI: null, passSort: "priority", hubOpen: null, hubCat: "all", downloads: null, menuOpen: false, sheetOpen: false, askRid: "", coHall: null, open: {}, rec: null, drawerOpen: false, marHist: {}, viewedRes: new Set(), lastActive: Date.now(), locked: false,
};

// ---------- utils ----------
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pad = n => String(n).padStart(2, "0");
const todayKey = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const hhmm = (t) => { const d = new Date(t); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const fmtT = t => t ? new Date(t).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : "—";
const fmtDT = t => t ? new Date(t).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "—";
const fmtD = s => { if (!s) return "—"; const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" }); };
const slotTs = (T, day = Date.now()) => { const [h, m] = T.split(":").map(Number); const d = new Date(day); d.setHours(h, m, 0, 0); return d.getTime(); };
const ago = t => { const m = Math.round((Date.now() - t) / MIN); if (m < 1) return "just now"; if (m < 60) return m + " min ago"; const h = Math.round(m / 60); if (h < 48) return h + " h ago"; return Math.round(h / 24) + " d ago"; };
const age = dob => { if (!dob) return ""; const [y, m, d] = dob.split("-").map(Number); const n = new Date(); let a = n.getFullYear() - y; if (n.getMonth() + 1 < m || (n.getMonth() + 1 === m && n.getDate() < d)) a--; return a; };
const initials = r => ((r.first || "?")[0] + (r.last || "?")[0]).toUpperCase();
const rname = r => r ? `${r.first} ${r.last}` : "—";
const rloc = r => r ? `${r.room}-${r.bed}` : "";
const uid = (p = "x") => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const sevName = ["Routine", "Attention", "Urgent review", "Emergency"];
const sevChip = (t, label) => `<span class="sev sev-${t}">${esc(label || sevName[t])}</span>`;
function sha256js(str) { const K = [], H = [], isP = n => { for (let f = 2; f * f <= n; f++) if (n % f === 0) return false; return true; }, fr = x => ((x - (x | 0)) * 4294967296) | 0; for (let n = 2, c = 0; c < 64; n++) if (isP(n)) { if (c < 8) H[c] = fr(Math.pow(n, 1 / 2)); K[c++] = fr(Math.pow(n, 1 / 3)); } const bytes = Array.from(new TextEncoder().encode(str)); const bl = bytes.length * 8; bytes.push(0x80); while (bytes.length % 64 !== 56) bytes.push(0); for (let i = 7; i >= 0; i--) bytes.push(i >= 4 ? 0 : (bl >>> (i * 8)) & 255); const rr = (x, n) => (x >>> n) | (x << (32 - n)); for (let i = 0; i < bytes.length; i += 64) { const w = []; for (let j = 0; j < 64; j++) { if (j < 16) w[j] = (bytes[i + j * 4] << 24) | (bytes[i + j * 4 + 1] << 16) | (bytes[i + j * 4 + 2] << 8) | bytes[i + j * 4 + 3]; else { const s0 = rr(w[j - 15], 7) ^ rr(w[j - 15], 18) ^ (w[j - 15] >>> 3), s1 = rr(w[j - 2], 17) ^ rr(w[j - 2], 19) ^ (w[j - 2] >>> 10); w[j] = (w[j - 16] + s0 + w[j - 7] + s1) | 0; } } let [a, b, c, d, e, f, g, h] = H; for (let j = 0; j < 64; j++) { const t1 = (h + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & f) ^ (~e & g)) + K[j] + w[j]) | 0, t2 = ((rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0; h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0; } H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0; H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0; } return H.map(x => (x >>> 0).toString(16).padStart(8, "0")).join(""); }
async function sha(s) { if (window.crypto && crypto.subtle) { try { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join(""); } catch {} } return sha256js(s); }
function toast(msg, bad) { const el = document.createElement("div"); el.className = "toast" + (bad ? " bad" : ""); el.textContent = msg; $("#toasts").append(el); setTimeout(() => el.remove(), bad ? 6500 : 3500); }
const store = { get(k) { try { return sessionStorage.getItem(k); } catch { return null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch {} }, del(k) { try { sessionStorage.removeItem(k); } catch {} } };
function md(text) { // tiny, safe markdown: headings, bold, bullets, paragraphs
  const lines = esc(text).split("\n"); let out = "", inUl = false;
  for (let l of lines) {
    l = l.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
    if (/^\s*[-•*] /.test(l)) { if (!inUl) { out += "<ul>"; inUl = true; } out += "<li>" + l.replace(/^\s*[-•*] /, "") + "</li>"; continue; }
    if (inUl) { out += "</ul>"; inUl = false; }
    if (/^#{1,4} /.test(l)) out += "<p><b>" + l.replace(/^#{1,4} /, "") + "</b></p>"; else if (l.trim()) out += "<p>" + l + "</p>";
  }
  if (inUl) out += "</ul>"; return out;
}
const I = { // inline icons (stroke)
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
  hall: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 10v10M15 10v10"/></svg>',
  pill: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="2.5" y="8.5" width="19" height="7" rx="3.5" transform="rotate(-35 12 12)"/><path d="M9 7.5l5 8"/></svg>',
  pulse: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h4l2-6 4 12 2-6h6"/></svg>',
  doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z"/><path d="M14 3v5h5M8 13h8M8 17h6"/></svg>',
  alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h.01"/></svg>',
  swap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 7h13l-4-4M17 17H4l4 4"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 12l3 3 5-6"/></svg>',
  shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/></svg>',
  spark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/></svg>',
  chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5M12 16.5h.01"/></svg>',
  mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
  list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/></svg>',
  grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="4" y="4" width="6" height="6" rx="1.5"/><rect x="14" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><rect x="14" y="14" width="6" height="6" rx="1.5"/></svg>',
  tick: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',
  sheet: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h3"/></svg>',
  book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M8 7h7"/></svg>',
  route: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="5" r="2"/><circle cx="18" cy="19" r="2"/><path d="M8 5h7a3.5 3.5 0 0 1 0 7H9a3.5 3.5 0 0 0 0 7h7"/></svg>',
  grad: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5M22 9v6"/></svg>',
  bulb: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/></svg>',
  sort: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h10M4 12h7M4 18h4M17 5v14M14 16l3 3 3-3"/></svg>',
  clip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 13l2 2 4-4"/></svg>',
  me: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/><path d="M17 3l1 2 2 1-2 1-1 2-1-2-2-1 2-1z"/></svg>',
  chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
};

// ---------- roles & permissions ----------
const ROLES = ["Administrator", "DON", "ADON", "RN", "LPN", "Med Tech", "CNA", "Clinical Staff"];
const PERMS = {
  "Administrator": ["view", "staff", "audit", "facility", "admit", "tasks.view"],
  "DON": ["view", "meds", "mar", "vitals", "notes", "incidents", "tasks", "handoff", "notify", "orders", "params", "staff", "audit", "facility", "admit", "ai"],
  "ADON": ["view", "meds", "mar", "vitals", "notes", "incidents", "tasks", "handoff", "notify", "orders", "params", "audit", "admit", "ai"],
  "RN": ["view", "meds", "mar", "vitals", "notes", "incidents", "tasks", "handoff", "notify", "orders", "params", "admit", "ai"],
  "LPN": ["view", "meds", "mar", "vitals", "notes", "incidents", "tasks", "handoff", "notify", "orders", "admit", "ai"],
  "Med Tech": ["view", "meds", "mar", "vitals", "tasks", "notes.med", "ai"],
  "CNA": ["view", "vitals", "tasks.cna", "ai"],
  "Clinical Staff": ["view", "notes", "tasks", "ai"],
};
const myRoles = () => { const st = S.session && S.staff[S.session.sid]; const rs = st && Array.isArray(st.roles) && st.roles.length ? st.roles : st ? [st.role] : []; return rs.filter(r => PERMS[r]); };
const can = p => { if (p === "ai" && window.__STANDALONE) return false; const r = S.session && PERMS[S.session.role] || []; return r.includes(p); };
const canTask = t => can("tasks") || (can("tasks.cna") && ["Repositioning", "Vital signs", "Intake and output", "ADL care"].includes(t.type));
const NOTE_KINDS = ["Routine nursing note", "Head-to-toe assessment", "Focus assessment", "Change in condition", "Fall documentation", "Pain assessment", "Skin assessment", "Wound documentation", "Behavior documentation", "Medication-related note", "PRN effectiveness", "Resident refusal", "Provider notification", "Family notification", "Incident report", "Admission assessment", "Discharge documentation"];
const noteKindsAllowed = () => can("notes") ? NOTE_KINDS : can("notes.med") ? ["Medication-related note", "PRN effectiveness", "Resident refusal"] : [];
const INCIDENT_KINDS = ["Fall", "Injury", "Sudden change in condition", "Respiratory distress", "Altered mental status", "Chest pain", "Hypoglycemia", "Hyperglycemia", "Skin breakdown", "Medication error", "Resident refusal"];
const TASK_TYPES = ["Vital signs", "Blood glucose", "Medication administration", "Wound care", "Dressing change", "Treatment", "Assessment", "Repositioning", "Intake and output", "Pain reassessment", "Fall follow-up", "Physician call", "Family notification", "Documentation", "ADL care", "PRN effectiveness"];

// ---------- derived clinical logic ----------
const halls = () => (S.cfg && S.cfg.halls) || [];
const resolveHall = x => { x = String(x || "all").trim(); if (!x || /^all( halls)?$/i.test(x)) return "all"; const norm = y => String(y).toLowerCase().replace(/\bhall\b/g, "").trim(); const h = halls().find(h => h.id === x || norm(h.name) === norm(x) || norm(h.id) === norm(x)); return h ? h.id : x.replace(/hall\s*/i, ""); };
const gemDot = h => h && h.color ? `<span class="gem" style="background:${esc(h.color)}" aria-hidden="true"></span>` : "";
const hallName = id => (halls().find(h => h.id === id) || { name: "Hall " + id }).name;
const residents = (hall) => Object.values(S.res).filter(r => r.status !== "discharged" && (!hall || hall === "all" || r.hall === hall)).sort((a, b) => (a.hall + a.room + a.bed).localeCompare(b.hall + b.room + b.bed, undefined, { numeric: true }));
const VK = ["sbp", "dbp", "hr", "rr", "temp", "spo2", "bg", "pain", "wt", "loc"];
function vitalsSorted(r) { return (r.vitals || []).slice().sort((a, b) => a.ts - b.ts); }
function latestV(r) { const out = {}; for (const x of vitalsSorted(r)) for (const k of VK) if (x[k] !== undefined && x[k] !== null && x[k] !== "") out[k] = { v: x[k], ts: x.ts, by: x.by }; return out; }
function lastVitalsTs(r) { const v = vitalsSorted(r); return v.length ? v[v.length - 1].ts : 0; }

const ALLERGY_MAP = { "Penicillin": ["penicillin", "amoxicillin", "ampicillin", "piperacillin", "nafcillin"], "Sulfa drugs": ["sulfamethoxazole", "sulfasalazine", "sulfadiazine"], "Codeine": ["codeine"], "Morphine": ["morphine"], "Aspirin": ["aspirin"], "Latex": [], "Shellfish": [], "Iodine contrast": [] };
const CROSS = { "Penicillin": ["cephalexin", "cefazolin", "ceftriaxone", "cefuroxime"] };
const HOLD = { // hold parameters as written on typical orders; displayed for nurse verification only
  glar: L => L.bg && L.bg.v < 80 ? `Latest BG ${L.bg.v} — order says hold if BG < 80` : null,
  lisp: L => !L.bg ? "Obtain BG before dosing per sliding scale" : L.bg.v < 70 ? `Latest BG ${L.bg.v} — low blood sugar. Treat per protocol and call the provider before giving mealtime insulin` : null,
  meto: L => (L.hr && L.hr.v < 55) || (L.sbp && L.sbp.v < 100) ? `HR ${L.hr ? L.hr.v : "—"}, SBP ${L.sbp ? L.sbp.v : "—"} — check hold parameters (HR < 55 / SBP < 100)` : null,
  lisi: L => L.sbp && L.sbp.v < 100 ? `SBP ${L.sbp.v} — check hold parameter (SBP < 100)` : null,
  amlo: L => L.sbp && L.sbp.v < 100 ? `SBP ${L.sbp.v} — check hold parameter (SBP < 100)` : null,
  furo: L => L.sbp && L.sbp.v < 90 ? `SBP ${L.sbp.v} — check hold parameter (SBP < 90)` : null,
  carb: L => L.sbp && L.sbp.v < 90 ? `SBP ${L.sbp.v} — orthostatic precautions before dosing` : null,
};
const ingredients = m => (m.generic || "").toLowerCase().split(/[-\s/]+/).filter(w => w.length > 3);
function medFlags(r, m) {
  const f = []; const g = (m.generic + " " + m.name + " " + m.cls).toLowerCase();
  for (const a of r.allergies || []) {
    if ((ALLERGY_MAP[a] || []).some(k => g.includes(k)) || g.includes(a.toLowerCase().replace(/ drugs?/, ""))) f.push({ lvl: "block", code: "allergy", text: `Allergy conflict: resident allergic to ${a}. Do not administer — hold and clarify with provider.` });
    if ((CROSS[a] || []).some(k => g.includes(k))) f.push({ lvl: "warn", code: "cross", text: `Possible cross-sensitivity with ${a} allergy — verify with pharmacy/provider.` });
  }
  if (m.expires && m.expires < todayKey()) f.push({ lvl: "block", code: "expired", text: `Order expired ${fmtD(m.expires)} — obtain renewal before administering.` });
  const ing = ingredients(m);
  for (const o of r.meds || []) if (o.id !== m.id && o.status === "active" && ingredients(o).some(x => ing.includes(x)) && !(o.name === m.name && o.prn !== m.prn && m.cls === "Bronchodilator")) { f.push({ lvl: "warn", code: "dup", text: `Duplicate therapy: also ordered ${o.name} ${o.dose}${o.prn ? " PRN" : ""}. Check total daily dose.` }); break; }
  const hp = HOLD[m.key] && HOLD[m.key](latestV(r)); if (hp) f.push({ lvl: "warn", code: "hold", text: hp });
  return f;
}
function incidentsFor(rid, ms = 30 * DAY) { return S.events.filter(e => e.type === "incident" && e.rid === rid && Date.now() - e.ts < ms); }
let AC = new WeakMap();
function alertsFor(r) {
  if (AC.has(r)) return AC.get(r);
  const L = latestV(r), p = r.params || {}, b = r.baseline || {}, A = [];
  const add = (tier, label, detail, rule, ts) => A.push({ tier, label, detail, rule, ts, rid: r.id });
  if (L.sbp) { const s = L.sbp.v, d = L.dbp ? L.dbp.v : "—";
    if (s >= 200 || s < 70) add(3, "Blood pressure", `BP ${s}/${d}`, "SBP ≥ 200 or < 70", L.sbp.ts);
    else if (s > 190 || s < 80) add(2, "Blood pressure", `BP ${s}/${d}`, "SBP > 190 or < 80", L.sbp.ts);
    else if (s > p.sbpHi || s < p.sbpLo) add(1, "Blood pressure", `BP ${s}/${d}`, `Outside resident parameters ${p.sbpLo}–${p.sbpHi}`, L.sbp.ts);
    else if (b.sbp && Math.abs(s - b.sbp) >= 30) add(1, "BP change from baseline", `SBP ${s} vs baseline ${b.sbp}`, "Change ≥ 30 mmHg from baseline", L.sbp.ts); }
  if (L.hr) { const v = L.hr.v;
    if (v >= 150 || v < 40) add(3, "Heart rate", `HR ${v}`, "HR ≥ 150 or < 40", L.hr.ts);
    else if (v > 130 || v < 45) add(2, "Heart rate", `HR ${v}`, "HR > 130 or < 45", L.hr.ts);
    else if (v > p.hrHi || v < p.hrLo) add(1, "Heart rate", `HR ${v}`, `Outside parameters ${p.hrLo}–${p.hrHi}`, L.hr.ts); }
  if (L.rr) { const v = L.rr.v;
    if (v > 32 || v < 8) add(3, "Respiratory rate", `RR ${v}`, "RR > 32 or < 8", L.rr.ts);
    else if (v > 28) add(2, "Respiratory rate", `RR ${v}`, "RR > 28", L.rr.ts);
    else if (v > (p.rrHi || 24) || v < 10) add(1, "Respiratory rate", `RR ${v}`, `RR > ${p.rrHi || 24} or < 10`, L.rr.ts); }
  if (L.temp) { const v = +L.temp.v;
    if (v >= 103) add(3, "Temperature", `T ${v}°F`, "Temp ≥ 103°F", L.temp.ts);
    else if (v >= 101.5 || v < 95) add(2, "Temperature", `T ${v}°F`, "Temp ≥ 101.5°F or < 95°F", L.temp.ts);
    else if (v >= (p.tempHi || 100.4)) add(1, "Temperature", `T ${v}°F`, `Temp ≥ ${p.tempHi || 100.4}°F`, L.temp.ts); }
  if (L.spo2) { const v = L.spo2.v, lo = p.spo2Lo || 92;
    if (v < 85) add(3, "Oxygen saturation", `SpO₂ ${v}%`, "SpO₂ < 85%", L.spo2.ts);
    else if (v < lo - 2) add(2, "Oxygen saturation", `SpO₂ ${v}%`, `SpO₂ < ${lo - 2}% (resident goal ≥ ${lo}%)`, L.spo2.ts);
    else if (v < lo) add(1, "Oxygen saturation", `SpO₂ ${v}%`, `Below resident goal ≥ ${lo}%`, L.spo2.ts); }
  if (L.bg) { const v = L.bg.v;
    if (v < 54) add(3, "Blood glucose", `BG ${v} mg/dL`, "BG < 54 (level 2 hypoglycemia)", L.bg.ts);
    else if (v < (p.bgLo || 70)) add(2, "Blood glucose", `BG ${v} mg/dL`, `BG < ${p.bgLo || 70}`, L.bg.ts);
    else if (v > 400) add(2, "Blood glucose", `BG ${v} mg/dL`, "BG > 400", L.bg.ts);
    else if (v > (p.bgHi || 300)) add(1, "Blood glucose", `BG ${v} mg/dL`, `BG > ${p.bgHi || 300}`, L.bg.ts);
    else { const prev = vitalsSorted(r).filter(x => x.bg != null).slice(-2); if (prev.length === 2 && Math.abs(prev[1].bg - prev[0].bg) >= 100) add(1, "Blood glucose swing", `BG ${prev[0].bg} → ${prev[1].bg}`, "Change ≥ 100 between readings", L.bg.ts); } }
  if (L.pain) { const v = +L.pain.v;
    if (v >= 7) add(1, "Pain", `Pain ${v}/10`, "Pain ≥ 7/10", L.pain.ts);
    else if (b.pain != null && v - b.pain >= 3) add(1, "Worsening pain", `Pain ${v}/10 vs baseline ${b.pain}`, "Increase ≥ 3 from baseline", L.pain.ts); }
  if (L.wt && b.wt) { const pct = (L.wt.v - b.wt) / b.wt * 100; if (Math.abs(pct) >= (p.wtPct || 5)) add(1, "Weight change", `${L.wt.v} lb (${pct > 0 ? "+" : ""}${pct.toFixed(1)}%)`, `Change ≥ ${p.wtPct || 5}% from baseline ${b.wt} lb`, L.wt.ts); }
  if (L.loc && b.loc && L.loc.v !== b.loc) add(2, "Change in mental status", L.loc.v, `Differs from baseline: ${b.loc}`, L.loc.ts);
  const falls = incidentsFor(r.id).filter(e => e.data.kind === "Fall"); if (falls.length >= 2) add(1, "Repeated falls", `${falls.length} falls in 30 days`, "≥ 2 falls in 30 days", falls[0].ts);
  for (const m of r.meds || []) if (m.status === "active") for (const f of medFlags(r, m)) if (f.code === "allergy") add(2, "Medication allergy conflict", `${m.name} vs ${(r.allergies || []).join(", ")}`, "Active order conflicts with documented allergy", Date.now());
  A.sort((a, b) => b.tier - a.tier || b.ts - a.ts); AC.set(r, A); return A;
}
const topTier = r => { const a = alertsFor(r); return a.length ? a[0].tier : 0; };
function allAlerts(hall) { const out = []; for (const r of residents(hall)) for (const a of alertsFor(r)) out.push(a); return out.sort((a, b) => b.tier - a.tier || b.ts - a.ts); }

// tasks
const TASK_OUTCOMES = ["Completed", "Declined", "Unable to complete"];
const TASK_REASONS = { "Declined": ["Resident declined", "Resident asleep, declined when woken", "Family asked us not to"], "Unable to complete": ["Resident out of the building", "Resident at therapy or an appointment", "Supplies or equipment not available", "Needs a second person", "Change in condition, nurse informed", "Ran out of time this shift"] };
const taskKey = t => t.recurring ? todayKey() : (t.date || todayKey());
const taskOcc = (t, field) => (t[field] || {})[taskKey(t)] || null;
// Deferring, transferring and cancelling a task take a licensed nurse or therapist; the database enforces the same rule.
const canManageTask = () => S.session && ["DON", "ADON", "RN", "LPN", "Clinical Staff"].includes(S.session.role);
const canReviewTasks = () => S.session && ["DON", "ADON", "RN"].includes(S.session.role);
function taskStatus(t) {
  if (t.cancelled) return "Cancelled";
  const d = taskDoneRec(t);
  if (d) { const st = d.status || "Completed"; return st !== "Completed" && !d.review ? "Awaiting review" : st; }
  const e = taskOcc(t, "escalated"); if (e && !e.resolved) return "Escalated";
  if (taskOcc(t, "started")) return "In progress";
  if (taskOcc(t, "defer")) return "Deferred";
  return Date.now() >= taskDue(t) - 60 * MIN ? "Pending" : "Scheduled";
}
const taskNeedsReview = t => !t.cancelled && ["Awaiting review", "Escalated"].includes(taskStatus(t));
const TASK_TAG = { "Completed": "ok", "Declined": "warn", "Unable to complete": "warn", "Awaiting review": "warn", "Escalated": "bad", "In progress": "info", "Deferred": "info" };
function taskDue(t) { const day = t.recurring ? todayKey() : (t.date || todayKey()); const [y, m, d] = day.split("-").map(Number); const df = (t.defer || {})[day]; const [hh, mm] = ((df && df.to) || t.due || "23:59").split(":").map(Number); return new Date(y, m - 1, d, hh, mm).getTime(); }
function taskDoneRec(t) { const k = t.recurring ? todayKey() : (t.date || todayKey()); return (t.done || {})[k] || null; }
function taskState(t) { if (taskDoneRec(t)) return "done"; const due = taskDue(t); if (Date.now() > due) return "overdue"; if (due - Date.now() < 60 * MIN) return "soon"; return "open"; }
function tasksList(hall) { return Object.values(S.tasks).filter(t => !t.cancelled && (t.recurring || t.date === todayKey() || (!taskDoneRec(t) && t.date < todayKey())) && (!hall || hall === "all" || t.hall === hall)).sort((a, b) => taskDue(a) - taskDue(b)); }

// MAR
const passTimes = () => (S.cfg && S.cfg.passTimes) || ["06:00", "08:00", "12:00", "17:00", "20:00", "21:00"];
const marId = (rid, mid, T, date = todayKey()) => `${date}_${rid}_${mid}_${T.replace(":", "")}`;
function marStatus(r, m, T) { const rec = S.mar[marId(r.id, m.id, T)]; if (rec) return { st: rec.status, rec }; return { st: Date.now() > slotTs(T) + (medPriority(m).tc ? 30 : 60) * MIN ? "Overdue" : "Pending", rec: null }; }
function passItems(hall, T) { const out = []; for (const r of residents(hall)) for (const m of r.meds || []) if (m.status === "active" && !m.prn && (m.times || []).includes(T)) out.push({ r, m, ...marStatus(r, m, T) }); return out; }
function currentPass() { const now = Date.now(); const ts = passTimes(); for (const T of ts) if (slotTs(T) + 60 * MIN >= now) return T; return ts[ts.length - 1]; }
function prnPending() { return Object.entries(S.mar).filter(([id, m]) => m.prn && m.status === "Administered" && !m.effect).map(([id, m]) => ({ id, ...m })); }

// shift
function shiftNow(t = Date.now()) { const d = new Date(t); const h = d.getHours(); const st = new Date(d); let name, next;
  if (h >= 7 && h < 15) { name = "Day"; next = "Evening"; st.setHours(7, 0, 0, 0); } else if (h >= 15 && h < 23) { name = "Evening"; next = "Night"; st.setHours(15, 0, 0, 0); } else { name = "Night"; next = "Day"; if (h < 7) st.setDate(st.getDate() - 1); st.setHours(23, 0, 0, 0); }
  return { name, next, start: st.getTime(), end: st.getTime() + 8 * H }; }

// ======================================================================
// Database
// ======================================================================
async function boot() {
  const cl = window.claude;
  if (!cl || !cl.use) { S.dbState = "none"; render(); return; }
  const loadTimer = setTimeout(() => { if (!S.loaded.res) { S.dbState = "slow"; render(); } }, 10000);
  cl.use("sample").then(s => { S.sample = s; render(); }).catch(() => {});
  cl.use("downloads").then(d => { S.downloads = d; }).catch(() => {});
  cl.use("tts").then(t => { S.tts = t; }).catch(() => {});
  cl.use("dictation").then(d => { S.dictation = d; }).catch(() => {});
  const db = await cl.use("db");
  if (!db) { clearTimeout(loadTimer); S.dbState = "none"; render(); return; }
  S.db = db; S.dbState = "connecting";
  const fail = name => e => { console.warn(name, e); if (e && e.code === "revoked") S.dbState = "revoked"; render(); };
  db.doc("config/facility").onSnapshot(s => { S.cfg = s.exists ? s.data() : null; S.loaded.cfg = !s.metadata.fromCache || !!S.cfg; render(); }, fail("cfg"));
  db.collection("residents").onSnapshot(s => { const o = {}; s.docs.forEach(d => o[d.id] = { ...d.data(), id: d.id }); S.res = o; if (!s.metadata.fromCache) { S.loaded.res = true; S.dbState = "ok"; clearTimeout(loadTimer); } render(); }, fail("res"));
  db.collection("staff").onSnapshot(s => { const o = {}; s.docs.forEach(d => o[d.id] = { ...d.data(), id: d.id }); S.staff = o; if (!s.metadata.fromCache) S.loaded.staff = true; render(); }, fail("staff"));
  db.collection("wounds").onSnapshot(s => { const o = {}; s.docs.forEach(d => o[d.id] = d.data()); S.wounds = o; if (["wounds", "insights", "standup"].includes(S.view)) render(); }, fail("wounds"));
  db.collection("tasks").onSnapshot(s => { const o = {}; s.docs.forEach(d => o[d.id] = { ...d.data(), id: d.id }); S.tasks = o; render(); }, fail("tasks"));
  db.collection("events").orderBy("ts", "desc").limit(600).onSnapshot(s => { S.events = s.docs.map(d => ({ ...d.data(), id: d.id })); render(); }, fail("events"));
  db.collection("mar").where("date", "==", todayKey()).onSnapshot(s => { const o = {}; s.docs.forEach(d => o[d.id] = d.data()); S.mar = o; render(); }, fail("mar"));
  db.collection("checkoff").where("date", "in", [todayKey(), todayKey(Date.now() - DAY)]).onSnapshot(s => { const o = {}; s.docs.forEach(d => o[d.id] = d.data()); S.checkoff = o; render(); }, fail("checkoff"));
  db.collection("udas").onSnapshot(s => { const o = {}; s.docs.forEach(d => o[d.id] = d.data()); S.udas = o; if (S.view === "myshift") render(); }, fail("udas"));
  db.collection("shiftreviews").onSnapshot(s => { const o = {}; s.docs.forEach(d => o[d.id] = d.data()); S.reviews = o; if (S.view === "myshift") render(); }, fail("shiftreviews"));
  db.collection("reminders").where("date", "==", todayKey()).onSnapshot(s => { const o = {}; s.docs.forEach(d => o[d.id] = d.data()); S.reminders = o; render(); }, fail("reminders"));
  const nosSub = (c, k) => db.collection(c).onSnapshot(s => { const o = {}; s.docs.forEach(d => o[d.id] = d.data()); S[k] = o; render(); }, fail(c));
  nosSub("posts", "posts"); nosSub("desk", "desk"); nosSub("shifts", "shifts"); nosSub("timeoff", "timeoff"); nosSub("shiftstart", "shiftstart"); nosSub("concerns", "concerns"); nosSub("calendar", "calendar"); nosSub("avail", "avail"); nosSub("snapshots", "snapshots"); nosSub("goals", "goals"); nosSub("kudos", "kudos"); nosSub("training", "training"); nosSub("qapi", "qapi");
  db.collection("msgs").orderBy("ts", "desc").limit(400).onSnapshot(s => { S.msgs = s.docs.map(d => ({ ...d.data(), id: d.id })); render(); }, fail("msgs"));
  db.collection("hub").onSnapshot(s => { const o = {}; s.docs.forEach(d => o[d.id] = d.data()); S.hub = o; render(); }, fail("hub"));
  db.collection("orientation").onSnapshot(s => { const o = {}; s.docs.forEach(d => o[d.id] = d.data()); S.orient = o; if (["orientation", "hub"].includes(S.view)) render(); }, fail("orientation"));
  db.collection("templates").onSnapshot(s => { const o = {}; s.docs.forEach(d => o[d.id] = d.data()); S.tpl = o; if (["templates", "docs"].includes(S.view)) render(); }, fail("templates"));
  db.collection("audits").where("date", ">=", todayKey(Date.now() - 45 * DAY)).onSnapshot(s => { const o = {}; s.docs.forEach(d => o[d.id] = d.data()); S.audits = o; render(); }, fail("audits"));
  db.doc("compliance/binder").onSnapshot(s => { S.binder = s.exists ? s.data() : {}; if (S.view === "survey") render(); }, fail("binder"));
  db.collection("audit").orderBy("ts", "desc").limit(300).onSnapshot(s => { S.audit = s.docs.map(d => ({ ...d.data(), id: d.id })); if (["admin", "dashboard", "myshift"].includes(S.view)) render(); }, fail("audit"));
}
async function write(fn, okMsg) {
  if (!S.db) { toast("Not connected to the facility database. Check your connection and reload the page.", true); return false; }
  try { await fn(S.db); if (okMsg) toast(okMsg); return true; }
  catch (e) { console.warn(e); const c = e && e.code;
    toast(c === "quota_exceeded" ? "Storage for this demo is full. Ask an administrator to clear old records." : c === "not_granted" || c === "revoked" ? "Your role doesn't have permission to save that, or your session ended. If it keeps happening, sign in again." : c === "invalid" ? "That couldn't be saved because it breaks a record rule (for example a missing reason, or a bed that is already taken)." : "Could not save. Check your connection and try again.", true); return false; }
}
function audit(action, target, detail) {
  if (!S.db || !S.session) return;
  S.db.collection("audit").add({ ts: Date.now(), by: S.session.name, sid: S.session.sid, role: S.session.role, action, target: target || "", detail: detail || "" }).catch(() => {});
}
const by = () => S.session ? S.session.name : "Unknown";
function addEvent(type, r, data) { return S.db.collection("events").doc(uid("e")).set({ type, rid: r ? r.id : null, hall: r ? r.hall : null, ts: Date.now(), by: by(), role: S.session.role, data }); }
async function addTask(t) { const id = uid("k"); await S.db.doc("tasks/" + id).set({ id, recurring: false, date: todayKey(), done: {}, createdBy: by(), createdAt: Date.now(), priority: "Routine", ...t }); return id; }

// ======================================================================
// Session / auth
// ======================================================================
function loadSession() { try { const s = JSON.parse(store.get("pk_session") || "null"); if (s && Date.now() - s.lastActive < TIMEOUT_MS) { S.session = s; S.lastActive = s.lastActive; } else if (s) { S.session = s; S.locked = true; } } catch {} }
function saveSession() { if (S.session) store.set("pk_session", JSON.stringify({ ...S.session, lastActive: S.lastActive })); }
async function signIn(email, pw) {
  email = (email || "").trim().toLowerCase(); pw = (pw || "").trim();
  let st = Object.values(S.staff).find(s => (s.email || "").toLowerCase() === email);
  if (!st) { try { const sd = JSON.parse(document.getElementById("demo-seed").textContent).staff || {}; const k = Object.keys(sd).find(k => (sd[k].email || "").toLowerCase() === email && sd[k].demo); if (k) st = { id: k, ...sd[k] }; } catch {} }
  if (!st && !Object.keys(S.staff).length) return "Still connecting to the facility database — wait a few seconds and try again.";
  if (!st || !st.active) return "That email and password don't match an active staff account.";
  if (!window.__fcAuth && (await sha(email + "|" + pw)) !== st.pw) return "That email and password don't match an active staff account.";
  if (window.__fcAuth) { const authErr = await window.__fcAuth(st.email, pw); if (authErr) return authErr; }
  S.session = { sid: st.id, name: st.name, role: st.role, hall: st.hall, email: st.email, at: Date.now() };
  S.lastActive = Date.now(); S.locked = false; saveSession(); audit("Signed in", st.email);
  if (!S.hall) S.hall = st.hall || (halls()[0] || {}).id;
  return null;
}
function signOut(reason) { audit(reason || "Signed out", S.session && S.session.email); if (window.__fcSignOut) setTimeout(window.__fcSignOut, 400); S.menuOpen = false; S.session = null; S.locked = false; store.del("pk_session"); closeModal(); closeDrawer(); render(); }
["pointerdown", "keydown", "touchstart", "scroll"].forEach(ev => window.addEventListener(ev, () => { if (S.session && !S.locked) { S.lastActive = Date.now(); } }, { passive: true }));
setInterval(() => { if (S.session && !S.locked && Date.now() - S.lastActive > TIMEOUT_MS) { S.locked = true; audit("Session timed out", S.session.email); closeModal(); closeDrawer(); render(); } else if (S.session) saveSession(); }, 20e3);
setInterval(() => { if (S.session && !S.locked && !document.activeElement?.closest("#main input,#main textarea,#main select")) render(); }, 60e3);

// ======================================================================
// Rendering
// ======================================================================
let rq = 0;
function render() { if (rq) return; rq = requestAnimationFrame(() => { rq = 0; doRender(); }); }
function doRender() {
  AC = new WeakMap();
  const app = $("#app");
  // preserve in-progress form input in the main column across live updates
  const keep = {}; const act = document.activeElement; let focusId = null, sel = null;
  app.querySelectorAll("input[id],textarea[id],select[id]").forEach(el => keep[el.id] = el.type === "checkbox" ? { c: el.checked } : { v: el.value });
  if (act && act.id && app.contains(act)) { focusId = act.id; try { sel = [act.selectionStart, act.selectionEnd]; } catch {} }
  const sy = window.scrollY;
  app.innerHTML = shell();
  for (const [id, v] of Object.entries(keep)) { const el = document.getElementById(id); if (!el || !app.contains(el) || el.dataset.fresh) continue; if ("c" in v) el.checked = v.c; else el.value = v.v; }
  if (focusId) { const el = document.getElementById(focusId); if (el) { el.focus({ preventScroll: true }); if (sel && sel[0] != null) try { el.setSelectionRange(sel[0], sel[1]); } catch {} } }
  window.scrollTo(0, sy);
}
function shell() {
  if (S.dbState === "none") return gate("Sign in to claude.ai to open Facet Care", "This page keeps the facility's records in a shared database that only opens for signed-in claude.ai accounts. Open the page again from claude.ai while signed in.");
  if (S.dbState === "revoked") return gate("Access to this page changed", "Reload the page from claude.ai to continue.");
  if (!S.loaded.res || !S.loaded.staff) return S.dbState === "slow" ? gate("Still connecting to the facility database", "The records can't be reached yet. Check your connection; the page keeps trying on its own.") : `<div class="loading"><span class="spin"></span> Connecting to Facet Care…</div>`;
  if (!Object.keys(S.staff).length || !S.cfg) return `<div class="loading" style="max-width:560px;margin:10vh auto;text-align:left;display:grid;gap:14px"><div class="brand-mark" style="width:48px;height:48px;font-size:1.4rem">F</div><h1>Welcome to Facet Care</h1><p class="muted">This workspace is empty. Load the demonstration facility: Gemstone Gardens, four halls and 100 residents. Every person and record is fictional.</p><div><button class="btn pri" data-act="loaddemo">Load the demo facility</button></div><p class="faint small">Takes about a minute. Don\'t close the page while it loads.</p></div>`;
  if (!MS.nosChecked && S.db && S.session && S.session.role === "DON" && S.loaded.staff && Object.keys(S.staff).length) { MS.nosChecked = true; setTimeout(() => nosSeed(false).catch(e => console.warn(e)), 800); }
  if (S.session && S.loaded.res && MS.orderSynced !== todayKey() + S.session.sid && Object.keys(S.tasks).length) { MS.orderSynced = todayKey() + S.session.sid; setTimeout(() => syncOrderTasks().catch(e => console.warn(e)), 1200); }
  if (!S.session) return loginView();
  if (S.loaded.res && !Object.keys(S.res).length && !S.locked) return `<div class="loading" style="max-width:560px;margin:10vh auto;text-align:left;display:grid;gap:14px"><div class="brand-mark" style="width:48px;height:48px;font-size:1.4rem">F</div><h1>Load the demo facility</h1><p class="muted">You're signed in, but this database has no residents yet. Load Gemstone Gardens: four halls and 100 residents. Every person and record is fictional.</p><div>${S.session.role === "DON" ? `<button class="btn pri" data-act="loaddemo">Load the demo facility</button> ` : ""}<button class="btn" data-act="signout">Sign out</button></div><p class="faint small">${S.session.role === "DON" ? "Takes about a minute. Keep this page open while it loads." : "Only the Director of Nursing account can load the demo facility. Sign in as don@facet.demo to load it."}</p></div>`;
  if (S.locked) return lockView();
  if (S.session && roleKind() === "lpn" && S.lpnHallSid !== S.session.sid) { S.lpnHallSid = S.session.sid; let h = null; try { h = localStorage.getItem("fc_lpn_hall_" + S.session.sid); } catch {} if (h) adaptiveHall(h); } // only a hall the nurse chose earlier is restored
  const sh = shiftNow();
  const urgentCt = new Set(allAlerts().filter(a => a.tier >= 2).map(a => a.rid)).size;
  const overdueCt = tasksList().filter(t => taskState(t) === "overdue").length;
  let nav = [
    myShiftAllowed() ? ["myshift", "Command Center", I.me, 0] : null,
    ["rn", "lpn", "medtech", "stna", "therapy"].includes(roleKind()) ? ["myday", "My Day", I.clip, 0] : null,
    ["rn", "lpn", "medtech", "stna", "therapy"].includes(roleKind()) ? ["schedule", "My Schedule", I.sheet, 0] : null,
    ["floorplan", "Floor Plan", I.grid, 0],
    roleKind() !== "admin" ? ["copilot", "Facet Copilot", I.spark, 0] : null,
    roleKind() === "leader" ? null : ["dashboard", "Facility overview", I.home, urgentCt],
    ...halls().map(h => ["hall-" + h.id, h.name, I.hall, 0]),
    "My work",
    (can("tasks") || can("tasks.cna") || can("tasks.view")) ? ["tasks", "Tasks", I.list, overdueCt] : null,
    ["monitor", "Alerts", I.pulse, 0],
    can("meds") && roleKind() !== "leader" ? ["planner", "Pass Planner", I.sort, 0] : null,
    myShiftAllowed() && can("vitals") ? ["udas", "Assessments (UDAs)", I.clip, 0] : null,
    (can("notes") || can("notes.med")) ? ["docs", "Notes", I.doc, 0] : null,
    ["rn", "lpn", "leader"].includes(roleKind()) ? ["wounds", "Wound Care", I.doc, 0] : null,
    can("incidents") ? ["incidents", "Incidents", I.alert, 0] : null,
    can("handoff") ? ["handoff", "Handoff", I.swap, 0] : null,
    roleKind() !== "leader" ? ["checkoff", "Check-off", I.check, 0] : null,
    ["rn", "lpn", "leader"].includes(roleKind()) ? ["admit", "New Admission", I.plus, 0] : null,
    ["rn", "lpn", "leader"].includes(roleKind()) ? ["insights", "Clinical Insights", I.pulse, (() => { try { return residents().filter(r => rehospRisk(r).tier >= 3).length; } catch { return 0; } })()] : null,
    (can("ai") || (window.__STANDALONE && can("notes"))) ? ["ai", "AI Briefing", I.spark, 0] : null,
    (can("notes") || can("notes.med")) ? ["templates", "Note Templates", I.sheet, 0] : null,
    can("meds") && roleKind() !== "leader" ? ["medpass", "eMAR & Med Pass", I.pill, 0] : null,
    roleKind() === "leader" ? "Covering the floor" : null,
    roleKind() === "leader" ? ["medpass", "eMAR & Med Pass", I.pill, 0] : null,
    roleKind() === "leader" ? ["planner", "Pass Planner", I.sort, 0] : null,
    roleKind() === "leader" ? ["checkoff", "Check-off", I.check, 0] : null,
    "Facility",
    ["messages", "Messages", I.chat, (() => { try { return msgUnreadTotal(); } catch { return 0; } })()],
    ["desk", "DON & ADON Desk", I.shield, (() => { try { return isLeader() ? deskItems().filter(d => d.status === "Open").length : 0; } catch { return 0; } })()],
    isLeader() ? ["brief", "Morning Brief", I.doc, 0] : null,
    ["rn", "leader", "admin"].includes(roleKind()) ? ["standup", "Morning Meeting", I.list, 0] : null,
    ["shifts", "Open Shifts", I.grid, 0],
    ["availability", "Availability", I.sheet, (() => { try { return timeoffPending().length; } catch { return 0; } })()],
    isLeader() ? ["calendar", "Calendar", I.grid, 0] : null,
    ["survey", "Survey Ready", I.clip, (() => { try { return can("audit") ? complianceFindings().filter(f => f.sev === 3).length : 0; } catch { return 0; } })()],
    ["quality", "Quality (QAPI)", I.chart, 0],
    ["rn", "leader"].includes(roleKind()) ? ["mds", "MDS & PDPM", I.sheet, 0] : null,
    (can("audit") || can("facility")) ? ["analytics", "Analytics", I.chart, 0] : null,
    ["kudos", "Recognition", I.spark, 0],
    "Grow",
    myShiftAllowed() ? ["performance", "My Performance", I.pulse, 0] : null,
    ["training", "Training", I.grad, 0],
    ["hub", "Policies & References", I.bulb, 0],
    ["scenarios", "Guided scenarios", I.spark, 0],
    ["safeguards", "Safeguards", I.shield, 0],
    (can("staff") || can("audit") || can("facility")) ? "Admin" : null,
    (can("staff") || can("audit") || can("facility")) ? ["admin", "Staff & audit", I.shield, 0] : null,
  ].filter(Boolean).filter(n => typeof n === "string" || navAllowed(n[0])).filter((n, i, arr) => typeof n !== "string" || (arr[i + 1] && typeof arr[i + 1] !== "string"));
  if (roleKind() === "lpn") { // the owner's adaptive menu: grouped by the work, not by module
    const flat = nav.filter(n => typeof n !== "string"), byId = id => flat.find(n => n[0] === id), used = new Set(), it = (id, label) => { const n = byId(id); if (!n) return null; used.add(id); return [id, label || n[1], n[2], n[3]]; };
    const plan = ["My Shift", it("myshift", "My Shift"), it("myday", "My Day"), it("schedule", "My Schedule"), it("hall-" + myHall(), "My Residents"), it("floorplan"), it("copilot"),
      "Direct resident care", it("medpass", "Med Pass"), it("planner", "Pass Planner"), it("tasks", "Tasks & Treatments"), it("monitor", "Alerts & Vitals"), it("wounds", "Wound Care"), it("udas", "Assessments"),
      "Documentation", it("docs", "Progress Notes"), it("incidents", "Incidents & Falls"), it("admit", "Admissions & Returns"), it("templates", "Note Templates"),
      "Shift continuity", it("handoff", "Handoff & Report"), it("checkoff", "Shift Check-off"), it("performance", "My Shift Review"),
      "My team", it("messages"), it("desk", "Contact Leadership"), it("kudos"),
      "My employment", it("availability", "Time Off & Availability"), it("shifts", "Open Shifts"),
      "Knowledge & resources", it("training"), it("hub"), it("scenarios"), it("safeguards"), it("insights"), it("survey"), it("quality")];
    const rest = flat.filter(n => !used.has(n[0]) && !n[0].startsWith("hall-"));
    nav = [...plan, ...(rest.length ? ["More tools", ...rest] : [])].filter(Boolean).filter((n, i, arr) => typeof n !== "string" || (arr[i + 1] && typeof arr[i + 1] !== "string"));
  }
  const cur = S.view.startsWith("r-") ? "hall-" + (S.res[S.view.slice(2)] || {}).hall : S.view === "dashboard" && roleKind() === "leader" ? "myshift" : S.view;
  const link = n => `<a href="#${n[0]}" ${cur === n[0] ? 'aria-current="page"' : ""}>${n[2]}${esc(n[1])}${n[3] ? `<span class="ct">${n[3]}</span>` : ""}</a>`;
  const firstHall = nav.findIndex(n => typeof n !== "string" && n[0].startsWith("hall-")); // The side menu is grouped into drop-downs. Each person's open and closed groups are remembered on this device.
  const groups = []; let grp = { name: "My Shift", items: [] };
  nav.forEach((n, i) => { if (typeof n === "string") { if (grp.items.length) groups.push(grp); grp = { name: n, items: [] }; } else { if (i === firstHall && roleKind() !== "lpn") { if (grp.items.length) groups.push(grp); grp = { name: "Halls", items: [] }; } grp.items.push(n); } });
  if (grp.items.length) groups.push(grp);
  const navState = navGroups(), curGrp = (groups.find(g => g.items.some(n => n[0] === cur)) || {}).name;
  if (curGrp && MS.navView !== cur) { MS.navView = cur; if (navState[curGrp] === false) { navState[curGrp] = true; saveNavGroups(navState); } }   // going to a page opens its group
  const rail = groups.map((g, gi) => { const open = navState[g.name] != null ? navState[g.name] : (gi === 0 || g.name === curGrp || (roleKind() === "lpn" && gi === 1)), ct = g.items.reduce((a, n) => a + (+n[3] || 0), 0);
    return `<div class="navg ${open ? "open" : ""}"><button type="button" class="label grp navg-h" data-act="navgrp" data-g="${esc(g.name)}" aria-expanded="${open}"><span>${esc(g.name)}</span>${!open && ct ? `<span class="ct">${ct}</span>` : ""}<svg class="navg-c" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button><div class="navg-b" ${open ? "" : "hidden"}>${g.items.map(link).join("")}</div></div>`; }).join("");
  const tabs = roleKind() === "leader" ? [["myshift", "Command", I.me], ["standup", "Meeting", I.list], ["tasks", "Tasks", I.list], ["messages", "Messages", I.chat]] : [myShiftAllowed() ? ["myshift", "Command", I.me] : ["dashboard", "Home", I.home], can("meds") ? ["medpass", "Med Pass", I.pill] : ["hall-" + (S.session.hall || (halls()[0] || {}).id), "My hall", I.hall], ["checkoff", "Check-off", I.check], can("ai") ? ["ask", "Ask AI", I.chat] : ["tasks", "Tasks", I.list]];
  const initialsOf = S.session.name.split(" ").map(x => x[0]).slice(0, 2).join("");
  return `<header class="top"><div class="top-in">
    <a class="brand" href="#dashboard" style="text-decoration:none;color:inherit"><div class="brand-mark">F</div><div style="min-width:0"><b>Facet Care</b><span>${esc(S.cfg.short || S.cfg.name)} · ${esc(sh.name)} shift</span></div></a>
    <div class="top-mid">
      <span class="chip demo hide-sm" title="All residents are fictional. Do not enter real patient information.">Demo · fictional data</span>
      ${S.cfg && S.cfg.demo && S.demoStep == null ? `<button class="btn sm" data-act="demostart" title="Guided demo">▶ <span class="hide-sm">Tour</span></button>` : ""}${S.session && roleKind() !== "admin" ? `<a class="btn sm" href="#copilot" title="Facet Copilot">${I.spark} <span class="hide-sm">Copilot</span></a>` : ""}<button class="btn sm" data-act="cmd" title="Search (⌘K / Ctrl+K)">🔎 <span class="hide-sm">Search ⌘K</span></button>
      ${can("ai") ? `<button class="btn sm" data-act="drawer">${I.chat} <span class="hide-sm">Quick ask</span></button>` : ""}
      <button class="avatar" data-act="menu" aria-label="Account menu for ${esc(S.session.name)}">${esc(initialsOf)}</button>
    </div></div>
    ${S.menuOpen ? `<div class="menu"><div style="padding:6px 8px"><b>${esc(S.session.name)}</b><div class="faint small">${esc(S.session.role)} · ${esc(S.session.email)}</div><div class="faint tiny" style="margin-top:4px">Demo environment — every resident is fictional.</div></div>${myRoles().length > 1 ? `<div class="label" style="margin:8px 8px 2px">Working as</div>${myRoles().map(x => `<button class="btn ${x === S.session.role ? "pri" : "ghost"} sm" data-act="workas" data-role="${esc(x)}" style="justify-content:flex-start">${esc(x)}</button>`).join("")}` : ""}${S.cfg && S.cfg.demo ? `<div class="label" style="margin:8px 8px 2px">Switch demo role</div>${Object.values(S.staff).filter(x => x.demo && x.active && x.id !== S.session.sid).sort((a, b) => ROLES.indexOf(a.role) - ROLES.indexOf(b.role)).map(x => `<button class="btn ghost sm" data-act="switchrole" data-sid="${x.id}" style="justify-content:flex-start">${esc(x.role)} · ${esc(x.name.split(",")[0])}</button>`).join("")}${["DON", "ADON"].includes(S.session.role) ? `<button class="btn ghost" data-act="refreshdemo" style="justify-content:flex-start">Refresh demo data</button>` : ""}` : ""}<button class="btn ghost" data-act="signout" style="justify-content:flex-start">Sign out</button></div>` : ""}</header>
  <div class="shell">
    <nav class="rail" aria-label="Main">${rail}</nav>
    <main id="main">${view()}</main>
  </div>
  <nav class="tabbar" aria-label="Main">${tabs.map(t => `<a href="#${t[0]}" ${cur === t[0] ? 'aria-current="page"' : ""}>${t[2]}${esc(t[1])}</a>`).join("")}<button data-act="sheet">${I.grid}More</button></nav>
  ${S.sheetOpen ? `<div class="scrim" data-act="sheetclose" style="align-items:flex-end;padding:0"></div><div class="sheet">${nav.filter(n => typeof n !== "string").map(n => `<a href="#${n[0]}" data-act="sheetclose">${n[2]}${esc(n[1])}</a>`).join("")}<button class="btn" data-act="signout" style="grid-column:1/-1">Sign out</button></div>` : ""}${demoPanel()}${copilotBubble()}`;
}

// ======================================================================
// Home (friendly dashboard)
// ======================================================================
function dashboardView() {
  if (roleKind() === "leader") return leaderView();
  const sh = shiftNow(); const hr = new Date().getHours();
  const greet = hr < 12 ? "Good morning" : hr < 17 ? "Good afternoon" : "Good evening";
  const first = S.session.name.split(/[ ,]/)[0];
  const alerts = allAlerts(); const urgent = alerts.filter(a => a.tier >= 2);
  const tasks = tasksList(); const overdue = tasks.filter(t => taskState(t) === "overdue");
  const notif = S.events.filter(e => e.type === "notify" && e.data.status === "pending");
  const T = currentPass(); const myHall = S.session.hall;
  const pass = passItems(myHall || "all", T); const pend = pass.filter(x => !x.rec).length;
  const co = checkoffModel(myHall || (halls()[0] || {}).id);
  const urgentRes = new Set(urgent.map(a => a.rid)).size;
  const summary = [`${residents().length} residents`, urgentRes ? `<b style="color:var(--urgent)">${urgentRes} need${urgentRes === 1 ? "s" : ""} review now</b>` : "no urgent flags", overdue.length ? `${overdue.length} overdue task${overdue.length > 1 ? "s" : ""}` : "no overdue tasks", notif.length ? `${notif.length} call${notif.length > 1 ? "s" : ""} to follow up` : ""].filter(Boolean).join(" · ");
  const tiles = [
    can("meds") ? `<a class="tile main" href="#planner" data-act="setpasshall" data-hall="${myHall || (halls()[0] || {}).id}"><span class="ic">${I.sort}</span><span>Plan & start med pass<small>${T} pass · ${pend} dose${pend === 1 ? "" : "s"} to go${myHall ? " on " + esc(hallName(myHall)) : ""}</small></span></a>` : "",
    `<a class="tile" href="#checkoff"><span class="ic">${I.check}</span><span>Shift check-off<small>${co.done} of ${co.total} done</small></span></a>`,
    can("vitals") ? `<button class="tile" data-act="vitals"><span class="ic">${I.pulse}</span><span>Record vitals<small>Alerts update right away</small></span></button>` : "",
    noteKindsAllowed().length ? `<a class="tile" href="#docs"><span class="ic">${I.mic}</span><span>Say or write a note<small>AI turns it into charting</small></span></a>` : "",
    can("ai") ? `<a class="tile" href="#ask"><span class="ic">${I.chat}</span><span>Ask AI<small>Meds, conditions, residents</small></span></a>` : "",
    can("audit") ? (() => { const F = complianceFindings(); const hi = F.filter(f => f.sev >= 2).length; return `<a class="tile" href="#survey"><span class="ic">${I.clip}</span><span>Survey readiness<small>${hi ? hi + " to fix today" : "No fix-today items"}</small></span></a>`; })() : "",
  ].filter(Boolean).join("");
  const needs = [...urgent.slice(0, 6).map(alertRow), ...overdue.slice(0, 4).map(t => taskRow(t))];
  const hallCards = halls().map(h => { const rs = residents(h.id); const att = new Set(alerts.filter(a => a.rid && S.res[a.rid].hall === h.id && a.tier >= 2).map(a => a.rid)).size; const hp = passItems(h.id, T); const pct = hp.length ? Math.round(hp.filter(x => x.rec).length / hp.length * 100) : 100;
    return `<a class="hall" href="#hall-${h.id}"><div class="hall-top"><h3>${gemDot(h)}${esc(h.name)}</h3><span class="faint small">${esc(h.unit || "")}</span><span class="cen">${rs.length}/${h.capacity} beds</span></div>
      <div class="hall-line">${att ? sevChip(2, att + " need review") : '<span class="tag ok">Steady</span>'}${tasks.filter(t => t.hall === h.id && taskState(t) === "overdue").length ? `<span class="tag warn">${tasks.filter(t => t.hall === h.id && taskState(t) === "overdue").length} overdue</span>` : ""}</div>
      <div class="progress small muted"><span>${T} pass</span><div class="bar"><i style="width:${pct}%"></i></div><span class="mono">${pct}%</span></div></a>`; }).join("");
  return `<div class="page">
    ${staleDays() >= 2 && canEditHub() ? `<div class="ai-box" style="flex-direction:row;align-items:center;flex-wrap:wrap"><div class="grow small" style="flex:1;min-width:200px"><b>Demo data is ${staleDays()} days old.</b> Refresh it so times, passes and alerts are dated today.</div><button class="btn pri sm" data-act="refreshdemo">Refresh demo data</button></div>` : ""}
    <div class="hello"><h1>${greet}, ${esc(first)}</h1><div class="muted">${esc(sh.name)} shift until ${fmtT(sh.end)} · ${summary}</div></div>
    <div class="tiles">${tiles}</div>
    ${panel("Needs you now", listOr(needs, "You're all caught up. Nothing urgent or overdue right now."), `<a class="btn sm ghost" href="#monitor">All alerts</a>`)}
    <div><div class="label" style="margin:0 2px 8px">Halls</div><div class="grid g4">${hallCards}</div></div>
    <details class="more" id="d-more" ${S.open["d-more"] ? "open" : ""}><summary>Everything else this shift <span class="faint small" style="font-weight:400">calls, documentation, incidents, orders, labs, handoffs</span></summary>${dashboardDetails()}</details>
  </div>`;
}

// ======================================================================
// Ask AI
// ======================================================================
const ASK_GROUPS = [
  ["Medications", ["What should I check before giving metoprolol?", "Common side effects of donepezil to watch for", "Can apixaban be crushed?", "What labs matter for a resident on warfarin?"]],
  ["Conditions", ["Early signs of a UTI in a resident with dementia", "What should I watch for after a fall?", "Signs that heart failure is getting worse", "First steps for low blood sugar in an alert resident"]],
  ["My residents", ["Which residents need follow-up?", "Who has abnormal vitals right now?", "What's still outstanding on my hall?", "Help me organize my med pass by priority"]],
  ["Charting", ["What should I include in my SBAR call?", "Help me document a fall", "Summarize this resident's last 24 hours"]],
  ["Survey", ["What would a surveyor cite on my hall today?", "Which residents have survey risks?", "What do I do when surveyors arrive?"]],
  ["Processes", ["Walk me through a new admission", "What do I do first after a fall?", "How fast do I have to report suspected abuse?", "What can an STNA not do?"]],
];
function chatLog() { return S.chat.map(m => `<div class="msg ${m.role === "user" ? "u" : "a"}">${m.role === "user" ? esc(m.content) : (m.content ? md(m.content) : '<span class="spin"></span> Looking that up…')}</div>`).join(""); }
function chatIntro(compact) { return `<div class="small muted">Ask anything you'd normally look up or ask a coworker: a medication, a condition, or one of your residents. Answers about residents come from the live chart.</div>
  <div class="sugg">${(compact ? ASK_GROUPS.flatMap(g => g[1]).filter((_, i) => i % 2 === 0) : ASK_GROUPS[0][1]).map(s => `<button data-act="sugg" data-q="${esc(s)}">${esc(s)}</button>`).join("")}</div>`; }
function chatBox(px, cls = "") {
  return `<div class="chat ${cls}" id="chatlog-${px}">${S.chat.length ? chatLog() : chatIntro(px === "d")}</div>
  <form class="chat-in" data-form="chat"><textarea id="chat-in-${px}" placeholder="${S.sample ? "Type a question…" : "Ask about your shift, e.g. What are my priorities today?"}" aria-label="Question for the assistant"></textarea><button class="btn pri" ${S.chatBusy ? "disabled" : ""}>Ask</button></form>${S.sample ? "" : `<div class="faint tiny" style="padding:4px 2px">Scripted answers from the demonstration records. Live AI is not connected.</div>`}`;
}
function refreshChats() { document.querySelectorAll('.chat[id^="chatlog-"]').forEach(el => { if (S.chat.length) el.innerHTML = chatLog(); el.scrollTop = 1e9; }); document.querySelectorAll(".chat-in button").forEach(b => b.disabled = S.chatBusy); }
function askView() {
  const rid = S.askRid || "";
  return `<div class="page">
    <div class="page-head"><div><h1>Ask AI</h1><div class="sub">Quick answers while you work — medications, conditions and your residents' charts</div></div>
      <div class="actions">${S.chat.length ? `<button class="btn" data-act="newchat">New conversation</button>` : ""}</div></div>
    <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));align-items:start">
      <section class="panel" style="grid-column:span 2;min-width:0;display:flex;flex-direction:column">
        <div class="panel-h"><label class="field" style="flex:1;min-width:220px"><span>Asking about</span><select id="ask-rid" data-act-change="askrid"><option value="">General question (no resident)</option>${resOptions(rid)}</select></label></div>
        ${chatBox("p", "page-chat")}
      </section>
      <div class="grid" style="gap:12px">
        ${ASK_GROUPS.map(([g, qs]) => panel(esc(g), `<div class="panel-b sugg">${qs.map(q => `<button data-act="sugg" data-q="${esc(q)}">${esc(q)}</button>`).join("")}</div>`)).join("")}
        <div class="ai-box"><b>How to use answers</b><div class="small">General drug and condition information is for reference. Follow the order, your facility's policy and drug reference, and call the pharmacist or provider when unsure. The AI never changes orders or marks a dose as given.</div></div>
      </div>
    </div></div>`;
}

// ======================================================================
// Shift check-off
// ======================================================================
const CO_START = [["report", "Received report from the off-going nurse"], ["narc-in", "Narcotic count with the off-going nurse"], ["cart", "Med cart stocked, clean and locked"], ["gluco", "Glucometer control check"], ["crash", "Emergency cart and oxygen checked"], ["orders", "Reviewed new orders"]];
const CO_END = [["narc-out", "Narcotic count with the oncoming nurse"], ["charting", "Charting complete for my residents"], ["prn", "PRN effectiveness documented", "auto"], ["handoff", "Handoff report given", "auto"]];
function checkoffModel(hall) {
  const sh = shiftNow(); const id = `${todayKey(sh.start)}_${hall}_${sh.name}`; const doc = S.checkoff[id] || { items: {} }; const items = doc.items || {};
  const passes = passTimes().map(T => ({ T, ts: slotTs(T, sh.start) < sh.start ? slotTs(T, sh.start + DAY) : slotTs(T, sh.start) })).filter(p => p.ts >= sh.start && p.ts < sh.end).map(p => { const it = passItems(hall, p.T); return { ...p, total: it.length, done: it.filter(x => x.rec).length }; }).filter(p => p.total && can("meds"));
  const rounds = [1, 3, 5, 7].map(h => ({ key: "round-" + hhmm(sh.start + h * H).replace(":", ""), label: `Safety round ${fmtT(sh.start + h * H)} — call lights in reach, beds low, residents clean and dry`, ts: sh.start + h * H }));
  const tasks = tasksList(hall).filter(t => { const d = taskDue(t); return d >= sh.start && d < sh.end; });
  const auto = { prn: !prnPending().some(p => p.hall === hall), handoff: S.events.some(e => e.type === "handoff" && e.ts >= sh.start && (e.data.scope === hall || e.data.scope === "all")) };
  const manual = [...coStart(), ...rounds.map(r => [r.key, r.label]), ...coEnd().filter(x => !x[2])];
  const done = manual.filter(([k]) => items[k]).length + passes.filter(p => p.done === p.total).length + tasks.filter(t => taskDoneRec(t)).length + coEnd().filter(x => x[2] && auto[x[0]]).length;
  const total = manual.length + passes.length + tasks.length + coEnd().filter(x => x[2]).length;
  return { sh, id, items, passes, rounds, tasks, auto, done, total };
}
const tick = on => `<span class="checkbtn ${on ? "on" : ""} auto" aria-hidden="true">${on ? I.tick : ""}</span>`;
function checkoffView() {
  const hall = S.coHall || S.session.hall || (halls()[0] || {}).id; const m = checkoffModel(hall); const pct = m.total ? Math.round(m.done / m.total * 100) : 0;
  const manualRow = ([k, label]) => { const it = m.items[k]; return `<li class="${it ? "done" : ""}"><button class="checkbtn ${it ? "on" : ""}" data-act="cotoggle" data-hall="${hall}" data-k="${k}" aria-pressed="${!!it}" aria-label="${esc(label)}">${it ? I.tick : ""}</button><div class="grow"><div class="ct">${esc(label)}</div>${it ? `<div class="faint tiny">${esc(it.by)} · ${fmtT(it.ts)}</div>` : ""}</div></li>`; };
  return `<div class="page">
    <div class="page-head"><div><h1>Shift check-off</h1><div class="sub">${esc(hallName(hall))} · ${esc(m.sh.name)} shift ${fmtT(m.sh.start)}–${fmtT(m.sh.end)} · tap a box to check it off</div></div>
      <div class="actions"><div class="seg" role="group" aria-label="Hall">${halls().map(h => `<button aria-pressed="${h.id === hall}" data-act="cohall" data-hall="${h.id}">${esc(h.name)}</button>`).join("")}</div></div></div>
    <section class="panel"><div class="panel-h" style="padding-block:16px"><div class="ring" style="--p:${pct}"><span>${pct}%</span></div><div><h2>${m.done} of ${m.total} done</h2><div class="muted small">Med passes, handoff and PRN follow-ups check themselves off from the chart. Tasks need a short note when you complete them.</div></div></div></section>
    <div class="grid g2">
      ${panel("Start of shift", `<ul class="checks">${coStart().map(manualRow).join("")}</ul>`)}
      ${panel("Medication passes", m.passes.length ? `<ul class="checks">${m.passes.map(p => `<li class="${p.done === p.total ? "done" : ""}">${tick(p.done === p.total)}<div class="grow"><div class="ct"><b class="mono">${p.T}</b> pass — ${p.done} of ${p.total} doses documented</div><div class="bar" style="margin-top:6px"><i style="width:${Math.round(p.done / p.total * 100)}%"></i></div></div>${can("meds") ? `<a class="btn sm" href="#medpass" data-act="gopass" data-hall="${hall}" data-t="${p.T}">Open</a>` : ""}</li>`).join("")}</ul>` : `<div class="empty">No scheduled passes this shift.</div>`)}
      ${panel("Safety rounds", `<ul class="checks">${m.rounds.map(r => manualRow([r.key, r.label])).join("")}</ul>`)}
      ${panel("Tasks & treatments this shift", m.tasks.length ? `<ul class="checks">${m.tasks.map(t => { const d = taskDoneRec(t); const st = taskState(t); return `<li class="${d ? "done" : ""}">${d ? tick(true) : canTask(t) ? `<button class="checkbtn" data-act="complete" data-id="${t.id}" aria-label="Complete ${esc(t.title)}"></button>` : tick(false)}<div class="grow"><div class="ct">${esc(t.title)} <span class="faint small">· ${esc(rname(S.res[t.rid]))} ${esc(rloc(S.res[t.rid]))}</span></div><div class="faint tiny">Due ${fmtT(taskDue(t))}${d ? ` · done by ${esc(d.by)} ${fmtT(d.ts)}` : st === "overdue" ? " · overdue" : ""}</div></div>${st === "overdue" && !d ? '<span class="status st-Overdue">Overdue</span>' : ""}</li>`; }).join("")}</ul>` : `<div class="empty">No tasks due this shift.</div>`)}
      ${panel("End of shift", `<ul class="checks">${coEnd().map(([k, label, a]) => a ? `<li class="${m.auto[k] ? "done" : ""}">${tick(m.auto[k])}<div class="grow"><div class="ct">${esc(label)}</div><div class="faint tiny">${m.auto[k] ? "Done — from the chart" : k === "handoff" ? "Checks off when you save a handoff" : "Checks off when every PRN follow-up is documented"}</div></div>${!m.auto[k] && k === "handoff" && can("handoff") ? `<a class="btn sm" href="#handoff" data-act="hoscope" data-hall="${hall}">Start</a>` : ""}</li>` : manualRow([k, label])).join("")}</ul>`)}
    </div></div>`;
}

// ======================================================================
// 7-day trend charts
// ======================================================================
function niceStep(raw) { const p = Math.pow(10, Math.floor(Math.log10(raw || 1))); const n = raw / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p; }
function trendChart(r, spec) {
  const d0 = new Date(); d0.setHours(0, 0, 0, 0); const start = d0.getTime() - 6 * DAY, end = d0.getTime() + DAY;
  const vs = vitalsSorted(r).filter(v => v.ts >= start);
  const series = spec.series.map(s => ({ ...s, pts: vs.filter(v => v[s.key] !== undefined && v[s.key] !== null && v[s.key] !== "").map(v => ({ t: v.ts, v: +v[s.key], by: v.by })) }));
  const all = series.flatMap(s => s.pts.map(p => p.v));
  const head = (val, out) => `<div class="trend-h"><h3>${esc(spec.title)}</h3><span class="faint tiny">${esc(spec.unit)}</span>${val != null ? `<span class="now ${out ? "out" : ""}">${val}</span>` : ""}</div>`;
  if (!all.length) return `<div class="trend">${head()}<div class="faint small" style="padding:34px 0;text-align:center">${esc(spec.empty || "No readings in the last 7 days")}</div></div>`;
  let mn = Math.min(...all, spec.lo ?? Infinity), mx = Math.max(...all, spec.hi ?? -Infinity);
  const step = niceStep((mx - mn) / 3 || 1); mn = Math.floor(mn / step) * step; mx = Math.ceil(mx / step) * step; if (mn === mx) mx += step;
  const W = 320, Hh = 150, L = 34, R = 10, T = 10, B = 22;
  const x = t => L + (t - start) / (end - start) * (W - L - R), y = v => T + (1 - (v - mn) / (mx - mn)) * (Hh - T - B);
  let g = "";
  if (spec.lo != null && spec.hi != null) g += `<rect x="${L}" y="${y(Math.min(spec.hi, mx)).toFixed(1)}" width="${W - L - R}" height="${Math.max(0, y(Math.max(spec.lo, mn)) - y(Math.min(spec.hi, mx))).toFixed(1)}" fill="var(--band)"/>`;
  for (let v = mn; v <= mx + 1e-9; v += step) g += `<line x1="${L}" x2="${W - R}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" stroke="var(--line)" stroke-width="1"/><text x="${L - 6}" y="${(y(v) + 3.5).toFixed(1)}" text-anchor="end">${+v.toFixed(1)}</text>`;
  for (let i = 0; i < 7; i++) { const dt = start + i * DAY; g += `<text x="${x(dt + DAY / 2).toFixed(1)}" y="${Hh - 6}" text-anchor="middle">${i === 6 ? "Today" : new Date(dt).toLocaleDateString([], { weekday: "short" })}</text>`; }
  const isOut = (s, v) => (s.lo != null && v < s.lo) || (s.hi != null && v > s.hi);
  for (const s of series) { if (!s.pts.length) continue;
    g += `<path d="${s.pts.map((p, i) => `${i ? "L" : "M"}${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`).join("")}" fill="none" stroke="${s.color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
    for (const p of s.pts) { const o = isOut(s, p.v); g += `<circle cx="${x(p.t).toFixed(1)}" cy="${y(p.v).toFixed(1)}" r="${o ? 4.5 : 3.5}" fill="${o ? "var(--urgent)" : s.color}" stroke="var(--surface)" stroke-width="2"/><circle class="hit" cx="${x(p.t).toFixed(1)}" cy="${y(p.v).toFixed(1)}" r="11" data-tip="${esc(`${s.name ? s.name + " " : ""}${p.v} ${spec.unit} · ${fmtDT(p.t)}${o ? " · outside range" : ""}`)}" aria-label="${esc(`${s.name || spec.title} ${p.v} at ${fmtDT(p.t)}`)}"/>`; } }
  const s0 = series[0]; const last = s0.pts[s0.pts.length - 1]; const s1 = series[1]; const last1 = s1 && s1.pts[s1.pts.length - 1];
  const val = last ? (s1 && last1 ? `${last.v}/${last1.v}` : last.v) : null;
  return `<div class="trend">${head(val, last && isOut(s0, last.v))}<div class="chart-wrap"><svg viewBox="0 0 ${W} ${Hh}" role="img" aria-label="${esc(spec.title)}, last 7 days">${g}</svg><div class="ctip" hidden></div></div>
    <div class="leg">${series.length > 1 ? series.map(s => `<span><i style="background:${s.color}"></i>${esc(s.name)}</span>`).join("") : ""}${spec.lo != null ? `<span><i style="background:var(--band);height:8px"></i>Target ${spec.lo}–${spec.hi}${spec.bandNote ? " " + esc(spec.bandNote) : ""}</span>` : ""}</div></div>`;
}
function trendCharts(r) { const p = r.params || {};
  return `<div class="trends">
    ${trendChart(r, { title: "Blood pressure", unit: "mmHg", lo: p.sbpLo, hi: p.sbpHi, bandNote: "(systolic)", series: [{ key: "sbp", name: "Systolic", color: "var(--c1)", lo: p.sbpLo, hi: p.sbpHi }, { key: "dbp", name: "Diastolic", color: "var(--c2)" }] })}
    ${trendChart(r, { title: "Pulse", unit: "bpm", lo: p.hrLo, hi: p.hrHi, series: [{ key: "hr", color: "var(--c1)", lo: p.hrLo, hi: p.hrHi }] })}
    ${trendChart(r, { title: "Blood sugar", unit: "mg/dL", lo: p.bgLo, hi: 180, empty: "No glucose checks recorded this week", series: [{ key: "bg", color: "var(--c1)", lo: p.bgLo, hi: p.bgHi }] })}
    ${trendChart(r, { title: "Oxygen", unit: "% SpO₂", lo: p.spo2Lo, hi: 100, series: [{ key: "spo2", color: "var(--c1)", lo: p.spo2Lo }] })}
  </div>`; }

// ======================================================================
// Quick edits (tap a chip)
// ======================================================================
const FLAG_OPTS = ["Do not crush", "Crush meds OK", "Meds in applesauce", "Swallow precautions", "Thickened liquids", "Fluid restriction", "Bleeding precautions", "Isolation precautions", "Hard of hearing", "Low vision", "Elopement risk", "Refuses often — re-approach"];
const canQuick = () => can("meds") || can("notes") || can("params");
function chipBar(r, editable) {
  const b = (f, cls, label) => editable ? `<button class="tag ${cls}" data-act="qedit" data-rid="${r.id}" data-f="${f}" title="Tap to update">${label}</button>` : `<span class="tag ${cls}">${label}</span>`;
  const al = (r.allergies || []).filter(x => x !== "NKDA");
  return `${b("code", "code", esc(r.code))}${al.length ? al.map(a => b("allergies", "allergy", "⚠ " + esc(a))).join("") : b("allergies", "ok", "NKDA")}${b("fall", r.fallRisk === "High" ? "warn" : "", "Fall: " + esc(r.fallRisk))}${b("diet", "", esc(r.diet))}${(r.flags || []).map(f => b("flags", "warn", esc(f))).join("")}${editable ? `<button class="tag add" data-act="qedit" data-rid="${r.id}" data-f="flags">+ Flag</button>` : ""}`;
}
function qeditModal(rid, f) {
  const r = S.res[rid]; let body = "";
  if (f === "code") body = `<label class="field"><span>Code status</span><select id="q-v">${["Full Code", "DNR-CC", "DNR-CCA", "DNR (comfort care only)"].map(c => `<option ${c === r.code ? "selected" : ""}>${c}</option>`).join("")}</select></label><label class="check"><input type="checkbox" id="q-ok"> I verified this against the signed order / advance directive.</label>`;
  if (f === "allergies") body = `<div class="field"><span>Current allergies</span>${(r.allergies || []).filter(a => a !== "NKDA").map((a, i) => `<label class="check"><input type="checkbox" id="q-a${i}" checked data-val="${esc(a)}"> ${esc(a)}</label>`).join("") || '<span class="faint small">No known drug allergies</span>'}</div><label class="field"><span>Add allergy</span><input type="text" id="q-new" placeholder="e.g. Sulfa drugs — rash"></label><div class="hint">Uncheck to remove. Allergy changes are logged and should match the pharmacy profile.</div>`;
  if (f === "fall") body = `<label class="field"><span>Fall risk</span><select id="q-v">${["Low", "Moderate", "High"].map(c => `<option ${c === r.fallRisk ? "selected" : ""}>${c}</option>`).join("")}</select></label>`;
  if (f === "diet") body = `<label class="field"><span>Diet order</span><input type="text" id="q-v" value="${esc(r.diet)}"></label><div class="hint">Match the current diet order.</div>`;
  if (f === "flags") body = `<div class="fgrid">${FLAG_OPTS.map((o, i) => `<label class="check"><input type="checkbox" id="q-f${i}" data-val="${esc(o)}" ${(r.flags || []).includes(o) ? "checked" : ""}> ${esc(o)}</label>`).join("")}${(r.flags || []).filter(x => !FLAG_OPTS.includes(x)).map((o, i) => `<label class="check"><input type="checkbox" id="q-c${i}" data-val="${esc(o)}" checked> ${esc(o)}</label>`).join("")}</div><label class="field"><span>Other flag</span><input type="text" id="q-new" placeholder="e.g. Takes pills one at a time"></label>`;
  const titles = { code: "Update code status", allergies: "Update allergies", fall: "Update fall risk", diet: "Update diet", flags: "Care flags" };
  openModal(titles[f], `<form class="form" data-form="qedit" id="qf" data-rid="${rid}" data-f="${f}"><div><b>${esc(rname(r))}</b> <span class="mono faint">${esc(rloc(r))}</span></div>${body}<div class="err" id="q-err"></div></form>`, `<button class="btn" data-act="close">Cancel</button><button class="btn pri" type="submit" form="qf">Save</button>`);
}

// ======================================================================
// Face sheet
// ======================================================================
function faceSheetHTML(r) { const L = latestV(r); const meds = (r.meds || []).filter(m => m.status === "active");
  const sec = (h, v) => `<div><h4>${h}</h4><div>${v}</div></div>`;
  return `<div class="fs"><div class="fs-top"><div><div class="label">${esc(S.cfg.name)} · Resident face sheet</div><h2 style="font-size:1.4rem">${esc(r.last)}, ${esc(r.first)}</h2><div class="small muted">Room <b class="mono">${esc(rloc(r))}</b> · ${esc(hallName(r.hall))} · DOB ${fmtD(r.dob)} (${age(r.dob)}) · ${esc(r.sex)} · Admitted ${fmtD(r.admit)}</div><div class="tiny" style="color:var(--emerg);font-weight:700">FICTIONAL DEMONSTRATION RECORD</div></div><div class="fs-code"><div class="label">Code status</div>${esc(r.code)}</div></div>
    <div class="allergy-banner">ALLERGIES: ${esc((r.allergies || []).join(", ") || "NKDA")}</div>
    <div class="fs-grid">${sec("Diagnoses", `<ul>${(r.dx || []).map(d => `<li>${esc(d)}</li>`).join("")}</ul>`)}${sec("Attending", `${esc(r.physician.name)}<br><span class="mono small">${esc(r.physician.phone)}</span>`)}${sec("Pharmacy", esc(r.pharmacy))}${sec("Emergency contact", (r.contacts || []).map(c => `${esc(c.name)} (${esc(c.rel)})<br><span class="mono small">${esc(c.phone)}</span>`).join("<br>") || "—")}
      ${sec("Diet", esc(r.diet))}${sec("Mobility / transfers", `${esc(r.mobility)}<br>Fall risk: ${esc(r.fallRisk)}`)}${sec("Cognition / behavior", `${esc(r.cognition)}<br>${esc(r.behavior)}`)}${sec("Care flags", esc((r.flags || []).join(", ") || "None recorded"))}</div>
    <div><h4>Active medications (${meds.length})</h4><div class="tbl-wrap"><table><tbody>${meds.map(m => `<tr><td><b>${esc(m.name)}</b> ${esc(m.dose)} ${esc(m.route)}</td><td class="small">${m.prn ? "PRN — " + esc(m.indication) : esc(m.freq) + " " + esc((m.times || []).join(", "))}</td></tr>`).join("")}</tbody></table></div></div>
    ${sec("Latest vitals", esc([L.sbp ? `BP ${L.sbp.v}/${L.dbp ? L.dbp.v : "—"}` : "", L.hr ? `HR ${L.hr.v}` : "", L.rr ? `RR ${L.rr.v}` : "", L.temp ? `T ${L.temp.v}°F` : "", L.spo2 ? `SpO₂ ${L.spo2.v}%` : "", L.bg ? `BG ${L.bg.v}` : "", L.wt ? `Wt ${L.wt.v} lb` : ""].filter(Boolean).join(" · ") + (lastVitalsTs(r) ? ` (as of ${fmtDT(lastVitalsTs(r))})` : "")))}
    <div class="faint tiny">Prepared ${fmtDT(Date.now())} by ${esc(by())}. Verify against current orders before transfer.</div></div>`; }
const pdfSafe = s => String(s ?? "").replace(/₂/g, "2").replace(/[→]/g, "->").replace(/≥/g, ">=").replace(/≤/g, "<=").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/⚠/g, "!").replace(/[^\x00-\xFF—–•]/g, "");
function faceSheetPDF(r) {
  const J = window.jspdf && window.jspdf.jsPDF; if (!J) throw new Error("pdf_unavailable");
  const d = new J({ unit: "pt", format: "letter" }); const W = 612, M = 40, CW = W - 2 * M; let y = M;
  const t = (s, x, yy, size = 10, bold = false, color = [27, 42, 46]) => { d.setFont("helvetica", bold ? "bold" : "normal"); d.setFontSize(size); d.setTextColor(...color); d.text(pdfSafe(s), x, yy); };
  const wrapT = (s, x, yy, w, size = 9.5, bold = false, lh = 1.3) => { d.setFont("helvetica", bold ? "bold" : "normal"); d.setFontSize(size); d.setTextColor(27, 42, 46); const lines = d.splitTextToSize(pdfSafe(s), w); d.text(lines, x, yy); return yy + lines.length * size * lh; };
  t(S.cfg.name, M, y, 10, true, [79, 97, 102]);
  d.setFont("helvetica", "bold"); d.setFontSize(10); d.text("RESIDENT FACE SHEET", W - M, y, { align: "right" });
  y += 14; t("FICTIONAL DEMONSTRATION RECORD — NOT A REAL PERSON", M, y, 8, true, [180, 35, 42]);
  y += 24; t(`${r.last}, ${r.first}`, M, y, 20, true);
  d.setDrawColor(27, 42, 46); d.setLineWidth(1.5); d.roundedRect(W - M - 150, y - 31, 150, 37, 4, 4); t("CODE STATUS", W - M - 140, y - 18, 7.5, true, [79, 97, 102]); t(r.code, W - M - 140, y, 14, true);
  y += 18; t(`Room ${rloc(r)}  ·  ${hallName(r.hall)}  ·  DOB ${fmtD(r.dob)} (age ${age(r.dob)})  ·  ${r.sex}  ·  Admitted ${fmtD(r.admit)}  ·  ${r.payer || ""}`, M, y, 9.5);
  y += 16; d.setLineWidth(.75); d.line(M, y, W - M, y); y += 14;
  const al = (r.allergies || []).join(", ") || "NKDA"; d.setDrawColor(180, 35, 42); d.setFillColor(251, 227, 227); const alH = 26; d.roundedRect(M, y - 4, CW, alH, 4, 4, "FD"); t("ALLERGIES: " + al, M + 10, y + 13, 11, true, [180, 35, 42]); y += alH + 14;
  const colW = (CW - 20) / 2, xL = M, xR = M + colW + 20; let yl = y, yr = y;
  const blockL = (h, s) => { t(h.toUpperCase(), xL, yl, 7.5, true, [123, 139, 143]); yl = wrapT(s, xL, yl + 11, colW) + 6; };
  const blockR = (h, s) => { t(h.toUpperCase(), xR, yr, 7.5, true, [123, 139, 143]); yr = wrapT(s, xR, yr + 11, colW) + 6; };
  blockL("Diagnoses", (r.dx || []).map(x => "• " + x).join("\n")); blockL("Attending physician", `${r.physician.name}  ${r.physician.phone}`); blockL("Pharmacy", r.pharmacy); blockL("Emergency contact", (r.contacts || []).map(c => `${c.name} (${c.rel})  ${c.phone}`).join("\n") || "—");
  blockR("Diet", r.diet); blockR("Mobility / transfers", `${r.mobility}. Fall risk: ${r.fallRisk}`); blockR("Cognition", r.cognition); blockR("Behavior", r.behavior); blockR("Care flags", (r.flags || []).join(", ") || "None recorded");
  y = Math.max(yl, yr) + 4; d.setDrawColor(225, 232, 234); d.line(M, y, W - M, y); y += 14;
  const meds = (r.meds || []).filter(m => m.status === "active");
  t(`ACTIVE MEDICATIONS (${meds.length})`, M, y, 7.5, true, [123, 139, 143]); y += 13;
  const fs = meds.length > 14 ? 8 : 9;
  for (const m of meds) { if (y > 700) { t(`+ ${meds.length - meds.indexOf(m)} more — see MAR`, M, y, 8, true); y += 12; break; } d.setFont("helvetica", "bold"); d.setFontSize(fs); d.setTextColor(27, 42, 46); const nm = pdfSafe(`${m.name} ${m.dose} ${m.route}`); d.text(nm, M, y); d.setFont("helvetica", "normal"); d.text(pdfSafe(m.prn ? `PRN — ${m.indication}` : `${m.freq} ${(m.times || []).join(", ")}  ·  ${m.indication}`).slice(0, 80), M + 230, y); y += fs * 1.55; }
  y += 6; d.line(M, y, W - M, y); y += 14;
  const L = latestV(r); t("LATEST VITALS", M, y, 7.5, true, [123, 139, 143]); y = wrapT([L.sbp ? `BP ${L.sbp.v}/${L.dbp ? L.dbp.v : "-"}` : "", L.hr ? `HR ${L.hr.v}` : "", L.rr ? `RR ${L.rr.v}` : "", L.temp ? `Temp ${L.temp.v}°F` : "", L.spo2 ? `SpO2 ${L.spo2.v}%` : "", L.bg ? `BG ${L.bg.v}` : "", L.wt ? `Weight ${L.wt.v} lb` : ""].filter(Boolean).join("   ") + (lastVitalsTs(r) ? `   (as of ${fmtDT(lastVitalsTs(r))})` : ""), M, y + 11, CW);
  t(`Prepared ${fmtDT(Date.now())} by ${by()}. Verify against current orders before transfer. Facet Care demo.`, M, 760, 7.5, false, [123, 139, 143]);
  return d.output("arraybuffer");
}
function faceSheetModal(rid) { const r = S.res[rid]; audit("Viewed face sheet", rname(r));
  openModal("Face sheet", faceSheetHTML(r), `<span class="hint" style="margin-right:auto">The page can't open your printer directly — download the PDF, then print it.</span><button class="btn" data-act="close">Close</button><button class="btn pri" data-act="fspdf" data-rid="${rid}">${I.download} Download PDF</button>`, true); }

// ======================================================================
// Voice dictation
// ======================================================================
function dictate(el) {
  const p = el.dataset.p; const st = $(`#${p}-micst`), tip = $(`#${p}-mictip`), box = $(`#${p}-raw`);
  if (S.rec) { try { S.rec.stop(); } catch {} return; }
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const blocked = () => { st.textContent = "Use your keyboard's microphone"; tip.innerHTML = "Voice capture isn't available inside this page view. Tap the note box, then tap the <b>microphone key on your phone or tablet keyboard</b> and speak — your words land in the box the same way."; el.classList.remove("rec"); S.rec = null; box.focus(); };
  if (!SR) return blocked();
  let rec; try { rec = new SR(); } catch { return blocked(); }
  rec.lang = "en-US"; rec.continuous = true; rec.interimResults = true; S.rec = rec; const base = box.value ? box.value.replace(/\s*$/, " ") : ""; let finalText = "";
  rec.onstart = () => { el.classList.add("rec"); st.textContent = "Listening… tap again to stop"; };
  rec.onresult = e => { let interim = ""; for (let i = e.resultIndex; i < e.results.length; i++) { const tr = e.results[i][0].transcript; if (e.results[i].isFinal) finalText += tr + " "; else interim += tr; } box.value = base + finalText; tip.textContent = interim ? "…" + interim : "Speak naturally. Say what you saw, what you did, and how the resident responded."; };
  rec.onerror = e => { if (["not-allowed", "service-not-allowed", "audio-capture"].includes(e.error)) blocked(); else { st.textContent = "Didn't catch that — tap to try again"; } };
  rec.onend = () => { el.classList.remove("rec"); S.rec = null; if (!st.textContent.startsWith("Use")) st.textContent = box.value.trim() ? "Got it. Tap “Turn into charted note” below." : "Tap the mic and speak your note"; };
  try { rec.start(); } catch { blocked(); }
}

function gate(t, p) { return `<div class="loading" style="max-width:560px;margin:10vh auto;text-align:left"><h1>${esc(t)}</h1><p class="muted">${esc(p)}</p></div>`; }
function loginView() {
  const accts = Object.values(S.staff).filter(s => s.demo && s.active).sort((a, b) => ROLES.indexOf(a.role) - ROLES.indexOf(b.role));
  return `<div class="login"><div class="login-l"><div class="brand-mark" style="background:var(--accent-ink);color:var(--accent);width:44px;height:44px;font-size:1.3rem">F</div>
    <h1>Facet Care</h1><p class="login-tag">Your entire nursing workplace, intelligently connected.</p><p>${esc(S.cfg.name)} · ${halls().length} halls. A talking shift co-pilot, med pass, assessments, messages, open shifts, recognition and training in one place.</p>
    <p class="small" style="opacity:.8">${residents().length} residents · every name, chart and order here is fictional demonstration data.</p></div>
  <div class="login-r"><form class="login-card" data-form="login" autocomplete="on">
    <div><h2>Staff sign-in</h2><p class="muted small">Demo: tap any account below to sign in instantly. Sessions lock after 15 minutes without activity.</p></div>
    <label class="field"><span>Work email</span><input type="email" id="lg-email" autocomplete="username" required></label>
    <label class="field"><span>Password</span><input type="password" id="lg-pw" autocomplete="current-password" required></label>
    <div class="err" id="lg-err"></div>
    <button class="btn pri" type="submit">Sign in</button>
    <div class="panel"><div class="panel-h"><h3>Demo accounts</h3><span class="r faint tiny">password <span class="mono">Facet!2026</span></span></div>
      <div class="panel-b demo-acc">${accts.map(s => `<button type="button" data-act="fill" data-email="${esc(s.email)}">${esc(s.email)}</button><span class="faint">${esc(s.role)}</span>`).join("")}</div></div>
  </form></div></div>`;
}
function lockView() { return `<div class="login"><div class="login-l"><h1>Session locked</h1><p>For resident privacy, Facet Care locks after 15 minutes without activity.</p></div>
  <div class="login-r"><form class="login-card" data-form="unlock"><div><h2>${esc(S.session.name)}</h2><p class="muted small">${esc(S.session.role)} · ${esc(S.session.email)}</p></div>
  <label class="field"><span>Password</span><input type="password" id="ul-pw" autocomplete="current-password" required></label><div class="err" id="ul-err"></div>
  <button class="btn pri" type="submit">Unlock</button><button class="btn" type="button" data-act="signout">Sign in as someone else</button></form></div></div>`; }

// ======================================================================
// My Shift — the nurse's AI co-pilot (voice, shift intelligence, planner,
// alerts, UDAs, reference search, end-of-shift review). Fictional data only.
// The co-pilot organizes, reminds and coaches. It never documents care,
// gives orders, changes medications or marks anything as done by itself.
// ======================================================================
const MS = { convo: [], unlocked: false, greeted: {}, seenCrit: null, announced: {}, lastCheckin: 0, last: null, listening: false, dict: null, bubbleOpen: false, reviewAi: null };
const VDEF = { on: true, voice: "buttery", rate: 1, pro: "high" };
const vprefs = () => { try { return { ...VDEF, ...(JSON.parse(localStorage.getItem("fc_voice") || "null") || {}) }; } catch { return { ...VDEF }; } };
const setVprefs = p => { try { localStorage.setItem("fc_voice", JSON.stringify(p)); } catch {} };
const VOICES = [["buttery", "Warm"], ["airy", "Light and bright"], ["rounded", "Soft and steady"], ["glassy", "Clear and crisp"]];
const myShiftAllowed = () => !!S.session;
const myHall = () => S.myHall || S.session.hall || (halls()[0] || {}).id;
const firstName = () => (S.session.name || "").split(/[ ,]/)[0];
const greetWord = () => { const h = new Date().getHours(); return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"; };
const roomOf = r => `room ${r.room}-${r.bed}`;
const minsTo = t => Math.round((t - Date.now()) / MIN);
const relT = t => { const m = minsTo(t); if (Math.abs(m) < 1) return "now"; if (m > 0) return m < 60 ? `in ${m} min` : `at ${fmtT(t)}`; return -m < 60 ? `${-m} min late` : `since ${fmtT(t)}`; };

// ---------- assessments (UDAs) ----------
const UDA = {
  morse: { name: "Morse Fall Scale", every: 90, why: "Measures fall risk so the care plan's fall interventions match the resident.", applies: () => true,
    q: [["History of falling in the last 3 months", [["No", 0], ["Yes", 25]]], ["Secondary diagnosis (more than one active diagnosis)", [["No", 0], ["Yes", 15]]], ["Ambulatory aid", [["None, bed rest or nurse assists", 0], ["Crutches, cane or walker", 15], ["Holds onto furniture", 30]]], ["IV or saline lock", [["No", 0], ["Yes", 20]]], ["Gait", [["Normal, bed rest or wheelchair", 0], ["Weak", 10], ["Impaired", 20]]], ["Mental status", [["Oriented to own ability", 0], ["Overestimates or forgets limitations", 15]]]],
    bands: [[45, "High fall risk", 3], [25, "Moderate fall risk", 1], [0, "Low fall risk", 0]] },
  braden: { name: "Braden Scale (pressure injury risk)", every: 7, why: "Weekly skin-risk check that drives turning, surfaces and nutrition interventions. Lower scores mean higher risk.", applies: () => true,
    q: [["Sensory perception", [["Completely limited", 1], ["Very limited", 2], ["Slightly limited", 3], ["No impairment", 4]]], ["Moisture", [["Constantly moist", 1], ["Very moist", 2], ["Occasionally moist", 3], ["Rarely moist", 4]]], ["Activity", [["Bedfast", 1], ["Chairfast", 2], ["Walks occasionally", 3], ["Walks frequently", 4]]], ["Mobility", [["Completely immobile", 1], ["Very limited", 2], ["Slightly limited", 3], ["No limitation", 4]]], ["Nutrition", [["Very poor", 1], ["Probably inadequate", 2], ["Adequate", 3], ["Excellent", 4]]], ["Friction and shear", [["Problem", 1], ["Potential problem", 2], ["No apparent problem", 3]]]],
    bands: [[19, "No risk", 0], [15, "Mild risk", 1], [13, "Moderate risk", 1], [10, "High risk", 2], [0, "Very high risk", 3]], low: true },
  painad: { name: "PAINAD (pain in advanced dementia)", every: 14, why: "Pain check for residents who can't reliably rate their pain with numbers.", applies: r => /dementia|alzheimer/i.test((r.dx || []).join(" ") + " " + (r.cognition || "")),
    q: [["Breathing", [["Normal", 0], ["Occasional labored breathing", 1], ["Noisy, labored, Cheyne-Stokes", 2]]], ["Negative vocalization", [["None", 0], ["Occasional moan or groan", 1], ["Repeated calling out, crying", 2]]], ["Facial expression", [["Smiling or inexpressive", 0], ["Sad, frightened, frown", 1], ["Grimacing", 2]]], ["Body language", [["Relaxed", 0], ["Tense, pacing, fidgeting", 1], ["Rigid, fists clenched, striking out", 2]]], ["Consolability", [["No need to console", 0], ["Distracted or reassured by voice or touch", 1], ["Unable to console", 2]]]],
    bands: [[7, "Severe pain", 3], [4, "Moderate pain", 2], [1, "Mild pain", 1], [0, "No pain", 0]] },
  elope: { name: "Elopement risk", every: 90, why: "Screens for exit-seeking so the right supervision and door alerts are in place.", applies: r => r.hall === "300" || /dementia|alzheimer/i.test((r.dx || []).join(" ")),
    q: [["History of exit-seeking or elopement", [["No", 0], ["Yes", 1]]], ["Wanders without purpose", [["No", 0], ["Yes", 1]]], ["Says they want to leave or go home", [["No", 0], ["Yes", 1]]], ["Walks or self-propels independently", [["No", 0], ["Yes", 1]]], ["Impaired judgment or safety awareness", [["No", 0], ["Yes", 1]]], ["Admitted in the last 30 days", [["No", 0], ["Yes", 1]]]],
    bands: [[3, "At risk for elopement", 2], [0, "Low elopement risk", 0]] },
};
const hashN = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
function udaFor(r, type) {
  const u = UDA[type], rec = S.udas[`${r.id}_${type}`];
  // Before any real entry, a stable fictional "last done" date spreads due dates across the census.
  const last = rec ? rec.ts : (() => { const d = new Date(); d.setHours(8, 0, 0, 0); const h = hashN(r.id + type); return d.getTime() - ((h % u.every) + 1 + (h % 13 === 0 ? 3 : 0)) * DAY; })();
  const due = last + u.every * DAY; const d0 = new Date(); d0.setHours(23, 59, 0, 0);
  const st = rec && Date.now() - rec.ts < DAY ? "done" : due < Date.now() - DAY ? "overdue" : due <= d0.getTime() ? "today" : due - Date.now() < 3 * DAY ? "soon" : "ok";
  return { r, type, u, rec, last, due, st };
}
function udaList(hall) { const out = []; for (const r of residents(hall)) for (const type of Object.keys(UDA)) if (UDA[type].applies(r)) out.push(udaFor(r, type)); return out.sort((a, b) => a.due - b.due); }
function udaHints(r, type) {
  const h = []; const falls = incidentsFor(r.id, 90 * DAY).filter(e => e.data.kind === "Fall").length;
  if (type === "morse") { h.push(falls ? `Chart shows ${falls} fall${falls > 1 ? "s" : ""} in the last 90 days` : "No falls charted in the last 90 days"); h.push(`${(r.dx || []).length} active diagnoses on file`); if (r.mobility) h.push(`Mobility: ${r.mobility}`); if (r.cognition) h.push(`Cognition: ${r.cognition}`); }
  if (type === "braden") { if (r.mobility) h.push(`Mobility: ${r.mobility}`); if (r.adl) h.push(`ADLs: bathing ${r.adl.bathing || "—"}, eating ${r.adl.eating || "—"}, transfers ${r.adl.transfers || "—"}`); if (r.diet) h.push(`Diet: ${r.diet}`); const w = latestV(r).wt; if (w && r.baseline && r.baseline.wt) h.push(`Weight ${w.v} lb vs baseline ${r.baseline.wt} lb`); }
  if (type === "painad") { const p = latestV(r).pain; if (p) h.push(`Last pain rating charted: ${p.v}/10 (${ago(p.ts)})`); if (r.behavior) h.push(`Behavior: ${r.behavior}`); }
  if (type === "elope") { if (r.behavior) h.push(`Behavior: ${r.behavior}`); if (r.mobility) h.push(`Mobility: ${r.mobility}`); if (r.admit) h.push(`Admitted ${fmtD(r.admit)}`); }
  return h;
}
function udaModal(rid, type) {
  const r = S.res[rid], u = UDA[type], x = udaFor(r, type);
  openModal(u.name, `<div class="stack">
    <div class="note-box"><b>${esc(rname(r))} · ${esc(rloc(r))}</b> <span class="faint">· fictional resident</span><br><span class="muted small">${esc(u.why)} Due ${fmtD(todayKey(x.due))}${x.rec ? ` · last completed ${fmtD(todayKey(x.rec.ts))} by ${esc(x.rec.by)} (${esc(x.rec.band)})` : ""}.</span></div>
    <div class="panel" style="margin:0"><div class="panel-b"><b class="small">From the chart, for you to verify</b><ul class="small muted" style="margin:6px 0 0;padding-left:18px">${udaHints(r, type).map(t => `<li>${esc(t)}</li>`).join("") || "<li>Nothing relevant found. Assess at the bedside.</li>"}</ul><div class="faint tiny" style="margin-top:6px">These are reminders only. Nothing is pre-selected: you choose every answer from your own assessment.</div></div></div>
    <form id="uda-f" class="stack" data-rid="${rid}" data-type="${type}">${u.q.map(([q, opts], i) => `<fieldset class="uda-q"><legend>${i + 1}. ${esc(q)}</legend><div class="uda-opts">${opts.map(([lab, sc]) => `<label><input type="radio" name="q${i}" value="${sc}" data-live="0"> ${esc(lab)} <span class="faint">(${sc})</span></label>`).join("")}</div></fieldset>`).join("")}</form>
    <div class="uda-total" id="uda-total">Answer all ${u.q.length} items to see the total.</div></div>`,
    `<button class="btn" data-act="close">Cancel</button><button class="btn pri" data-act="udasave" data-rid="${rid}" data-type="${type}">Sign and save assessment</button>`, true);
  const upd = () => { const f = $("#uda-f"); const vals = u.q.map((_, i) => { const c = f.querySelector(`input[name=q${i}]:checked`); return c ? +c.value : null; });
    const n = vals.filter(v => v !== null).length; const tot = vals.reduce((a, b) => a + (b || 0), 0);
    $("#uda-total").innerHTML = n < u.q.length ? `${n} of ${u.q.length} answered · running total ${tot}` : (() => { const b = u.bands.find(([min]) => tot >= min); return `<b>Total ${tot}</b> · ${sevChip(b[2], b[1])} <span class="faint small">Standard scale bands. Your nursing judgment decides the care plan response.</span>`; })(); };
  $("#uda-f").addEventListener("change", upd);
}

// ---------- shift model ----------
function shiftModel(hall = myHall()) {
  const sh = shiftNow(), now = Date.now(), co = checkoffModel(hall), items = [];
  const add = (kind, label, due, w, done, extra = {}) => items.push({ kind, label, due, w, done: done === true ? 1 : done === false ? 0 : done, ...extra });
  for (const [k, l] of coStart()) add("start", l, sh.start + 45 * MIN, 1, !!co.items[k], { href: "#checkoff" });
  for (const r of co.rounds) add("round", "Safety round", r.ts, 1, !!co.items[r.key], { href: "#checkoff" });
  if (can("meds")) for (const p of co.passes) { const it = passItems(hall, p.T); add("pass", `${p.T} med pass · ${p.total} doses`, p.ts + 60 * MIN, Math.max(2, Math.ceil(p.total / 3)), p.total ? p.done / p.total : 1, { T: p.T, total: p.total, doneN: p.done, overdueN: it.filter(i => i.st === "Overdue").length, start: p.ts, href: "#medpass" }); }
  for (const t of co.tasks) add("task", t.title, taskDue(t), t.priority === "Urgent" ? 3 : 2, !!taskDoneRec(t), { rid: t.rid, id: t.id, type: t.type, href: "#tasks" });
  const carried = tasksList(hall).filter(t => !taskDoneRec(t) && taskDue(t) < sh.start && canTask(t));
  for (const t of carried) add("carried", t.title, sh.start + 60 * MIN, 2, false, { rid: t.rid, id: t.id, type: t.type, href: "#tasks", from: taskDue(t) });
  const udas = ["rn", "lpn", "leader"].includes(roleKind()) ? udaList(hall) : [];
  for (const x of udas.filter(x => x.st === "overdue" || x.st === "today")) add("uda", `${x.u.name} · ${rname(x.r)}`, x.st === "overdue" ? sh.start + 2 * H : sh.end - 60 * MIN, 3, false, { rid: x.r.id, udaType: x.type });
  for (const x of udas.filter(x => x.st === "done" && x.rec && x.rec.ts >= sh.start)) add("uda", `${x.u.name} · ${rname(x.r)}`, x.rec.ts, 3, true, { rid: x.r.id, udaType: x.type });
  const prn = prnPending().filter(p => p.hall === hall);
  for (const p of prn) add("prn", `PRN follow-up · ${p.med}`, p.ts + 60 * MIN, 1, false, { rid: p.rid, href: "#medpass" });
  const hoIn = S.events.filter(e => e.type === "handoff" && (e.data.scope === hall || e.data.scope === "all") && e.ts < sh.start + 30 * MIN && e.ts > sh.start - 10 * H).sort((a, b) => b.ts - a.ts)[0];
  if (hoIn) add("ack", "Acknowledge the off-going nurse's handoff", sh.start + 30 * MIN, 1, !!hoIn.data.ack, { evId: hoIn.id });
  for (const [k, l, a] of coEnd()) add("end", l, sh.end - 15 * MIN, 1, a ? !!co.auto[k] : !!co.items[k], { href: k === "handoff" ? "#handoff" : "#checkoff" });
  items.sort((a, b) => a.due - b.due);
  const totalW = items.reduce((s, x) => s + x.w, 0), doneW = items.reduce((s, x) => s + x.w * x.done, 0);
  const dueItems = items.filter(x => x.due <= now), expW = dueItems.reduce((s, x) => s + x.w, 0), dueDoneW = dueItems.reduce((s, x) => s + x.w * x.done, 0);
  const alerts = allAlerts(hall), crit = alerts.filter(a => a.tier >= 3), urgent = alerts.filter(a => a.tier === 2);
  const overdue = items.filter(x => x.done < 1 && x.due <= now), soon = items.filter(x => x.done < 1 && x.due > now && x.due - now <= 60 * MIN);
  const pace = expW ? dueDoneW / expW : 1;
  const status = crit.length ? { k: "attn", label: "Needs you now", tier: 3 } : pace >= 0.9 ? { k: "ok", label: "On track", tier: 0 } : pace >= 0.7 ? { k: "slight", label: "A little behind", tier: 1 } : { k: "behind", label: "Behind", tier: 2 };
  const elapsed = Math.min(1, Math.max(0, (now - sh.start) / (sh.end - sh.start)));
  return { hall, sh, co, items, totalW, doneW, progress: totalW ? doneW / totalW : 1, pace, expW, status, elapsed, alerts, crit, urgent, overdue, soon, carried, udas, prn, hoIn, rs: residents(hall) };
}
function nextActions(m) {
  const out = [], seen = new Set();
  for (const a of [...m.crit, ...m.urgent]) { if (seen.has(a.rid)) continue; seen.add(a.rid); const r = S.res[a.rid]; out.push({ tier: a.tier, title: `Assess ${rname(r)} · ${rloc(r)}`, why: `${a.detail}. ${a.tier >= 3 ? "Emergency range: assess now and follow your escalation protocol." : "Urgent review: assess and notify the provider if confirmed."}`, href: `#r-${a.rid}`, say: `${rname(r)} in ${roomOf(r)}, ${a.detail.replace("SpO₂", "oxygen")}` }); }
  const ack = m.items.find(x => x.kind === "ack" && !x.done); if (ack) out.push({ tier: 1, title: "Acknowledge your handoff", why: `From ${m.hoIn.by}. Read what carried over before you start.`, act: `data-act="ackhandoff" data-id="${m.hoIn.id}"`, btn: "Acknowledge", say: "acknowledge your handoff report" });
  for (const x of m.overdue) out.push({ tier: x.kind === "pass" || x.kind === "uda" ? 2 : 1, title: x.label, why: `${x.kind === "pass" ? `${x.total - x.doneN} doses still open, ${x.overdueN} past their window` : x.kind === "carried" ? `Carried over from ${fmtT(x.from)} — still open` : "Past due"} · ${relT(x.due)}`, href: x.href, item: x, say: x.label.replace(" · ", ", ") });
  for (const x of m.soon) out.push({ tier: 0, title: x.label, why: `Due ${relT(x.due)}`, href: x.href, item: x, say: x.label.replace(" · ", ", ") });
  return out.slice(0, 6);
}
function categorize(m) {
  const C = { critical: [], time: [], docs: [], coord: [], eff: [] };
  try { for (const r of m.rs) { const x = rehospRisk(r); if (x.tier >= 3) C.critical.push({ t: 2, text: `${rname(r)} ${rloc(r)}: high rehospitalization risk — ${x.f.slice(0, 3).join(", ")}`, href: "#insights" }); } } catch {}
  for (const a of m.alerts.filter(a => a.tier >= 2)) { const r = S.res[a.rid]; C.critical.push({ t: a.tier, text: `${rname(r)} ${rloc(r)}: ${a.label} — ${a.detail}`, href: `#r-${a.rid}` }); }
  for (const x of m.overdue) C.time.push({ t: 2, text: `${x.label} — ${relT(x.due)}`, href: x.href });
  for (const x of m.soon) C.time.push({ t: 1, text: `${x.label} — due ${relT(x.due)}`, href: x.href });
  for (const x of m.udas.filter(x => x.st === "overdue" || x.st === "today")) C.docs.push({ t: x.st === "overdue" ? 2 : 1, text: `${x.u.name} for ${rname(x.r)} ${x.st === "overdue" ? "is overdue" : "is due today"}`, act: `data-act="udaopen" data-rid="${x.r.id}" data-type="${x.type}"` });
  for (const p of m.prn) C.docs.push({ t: 1, text: `PRN effectiveness for ${p.med} (${rname(S.res[p.rid])}) — given ${fmtT(p.ts)}`, href: "#medpass" });
  const noted = new Set(S.events.filter(e => e.type === "note" && e.ts >= m.sh.start).map(e => e.rid));
  for (const rid of new Set(m.alerts.filter(a => a.tier >= 2).map(a => a.rid))) if (!noted.has(rid)) C.docs.push({ t: 1, text: `No note yet this shift for ${rname(S.res[rid])}'s change in condition`, href: "#docs" });
  if (m.hoIn && !m.hoIn.data.ack) C.coord.push({ t: 1, text: `Handoff from ${m.hoIn.by} waiting for your acknowledgment`, act: `data-act="ackhandoff" data-id="${m.hoIn.id}"` });
  for (const x of m.items.filter(x => (x.type === "Physician call" || x.type === "Family notification") && !x.done)) C.coord.push({ t: 1, text: `${x.label} (${rname(S.res[x.rid])})`, href: "#tasks" });
  for (const rm of myReminders().filter(r => !r.done)) C.coord.push({ t: 0, text: `Reminder ${rm.at <= Date.now() ? "now" : fmtT(rm.at)}: ${rm.text}`, act: `data-act="remdone" data-id="${rm.id}"`, btn: "Done" });
  // efficiency suggestions (sequencing only — never changes times, orders or priorities)
  const nextPass = m.items.find(x => x.kind === "pass" && x.done < 1 && x.start > Date.now());
  const quick = m.items.filter(x => x.done < 1 && ["start", "prn", "ack"].includes(x.kind));
  if (nextPass) { const gap = minsTo(nextPass.start); if (gap > 15 && quick.length) C.eff.push({ t: 0, text: `${gap} minutes until the ${nextPass.T} pass. Clear ${quick.length} quick item${quick.length > 1 ? "s" : ""} first: ${quick.slice(0, 3).map(q => q.label.toLowerCase()).join("; ")}.` }); }
  if (nextPass && can("meds")) { const bg = passItems(m.hall, nextPass.T).filter(i => /insulin/i.test(i.m.cls + " " + i.m.name)).map(i => i.r); const u = [...new Set(bg.map(r => r.id))]; if (u.length) C.eff.push({ t: 0, text: `${u.length} resident${u.length > 1 ? "s need" : " needs"} a blood sugar check before ${nextPass.T} insulin: ${u.slice(0, 4).map(id => rloc(S.res[id])).join(", ")}. Check them on your way down the hall.` }); }
  if (m.prn.length) C.eff.push({ t: 0, text: "Chart PRN follow-ups while you're at the cart. They take under a minute each." });
  const late = m.udas.filter(x => x.st === "overdue" || x.st === "today"); if (late.length >= 2) C.eff.push({ t: 0, text: `Pair assessments with care you're already giving: ${late.slice(0, 2).map(x => `${x.u.name.split(" (")[0]} for ${x.r.first} ${x.r.last}`).join(", ")}.` });
  return C;
}

// ---------- reminders ----------
const myReminders = () => Object.entries(S.reminders || {}).map(([id, r]) => ({ id, ...r })).filter(r => S.session && r.sid === S.session.sid && r.date === todayKey()).sort((a, b) => a.at - b.at);
async function addReminder(text, mins) { const id = uid("rm"); const at = Date.now() + mins * MIN; await write(db => db.doc("reminders/" + id).set({ sid: S.session.sid, text, at, date: todayKey(), done: false, fired: false })); return at; }

// ---------- voice ----------
function speak(text, force) {
  const p = vprefs(); if ((!p.on && !force) || !MS.unlocked) return;
  const clean = String(text).replace(/[*#•]/g, "").replace(/SpO₂/g, "oxygen").replace(/\bBG\b/g, "blood sugar").replace(/\bBP\b/g, "blood pressure").replace(/\bPRN\b/g, "P R N").replace(/\bUDA/g, "U D A").replace(/(\d+)\/(\d+)/g, "$1 over $2").slice(0, 1900);
  if (S.tts) { S.tts.speak(clean, { voice: p.voice, rate: p.rate }).catch(() => {}); return; }
  try { const ss = window.speechSynthesis; if (!ss) return; ss.cancel(); const u = new SpeechSynthesisUtterance(clean); u.rate = p.rate; const vs = ss.getVoices(); const pick = vs.find(v => /en/i.test(v.lang) && /(samantha|aria|jenny|female|zira|google us english)/i.test(v.name)) || vs.find(v => /^en/i.test(v.lang)); if (pick) u.voice = pick; ss.speak(u); } catch {}
}
function stopSpeaking() { try { S.tts && S.tts.stop(); } catch {} try { window.speechSynthesis && speechSynthesis.cancel(); } catch {} }
function say(text, opts = {}) { MS.last = { text, ts: Date.now(), kind: opts.kind || "info" }; MS.convo.push({ who: "ai", text, ts: Date.now() }); if (MS.convo.length > 40) MS.convo.shift(); if (opts.speak !== false) speak(text, opts.force); render(); }
function briefingText(m) {
  const na = nextActions(m), meds = m.items.filter(x => x.kind === "pass"), dosesLeft = meds.reduce((s, x) => s + (x.total - x.doneN), 0);
  const parts = [`${greetWord()}, ${firstName()}. Welcome to your ${m.sh.name.toLowerCase()} shift on ${hallName(m.hall)}. You have ${m.rs.length} residents${can("meds") ? `, ${dosesLeft} medication doses still to give this shift` : ""}, and ${m.items.filter(x => x.done < 1).length} open items on your plan.`];
  if (m.crit.length || m.urgent.length) { const ids = [...new Set([...m.crit, ...m.urgent].map(a => a.rid))]; parts.push(`${ids.length} resident${ids.length > 1 ? "s need" : " needs"} your attention first: ${ids.slice(0, 3).map(id => `${rname(S.res[id])} in ${roomOf(S.res[id])}`).join(", ")}.`); }
  if (m.hoIn && !m.hoIn.data.ack) parts.push("Your handoff report is waiting. Let's review it before the med pass.");
  if (na[0] && !m.crit.length) parts.push(`First up: ${na[0].say}.`);
  parts.push("I'll keep an eye on your shift and let you know when something needs you.");
  return parts.join(" ");
}
function statusText(m) {
  const left = m.items.filter(x => x.done < 1).length;
  if (m.status.k === "attn") return `You have ${m.crit.length} emergency-range alert${m.crit.length > 1 ? "s" : ""}. That comes before everything else, so don't worry about the schedule while you handle it. ${nextActions(m)[0] ? "Start with " + nextActions(m)[0].say + "." : ""}`;
  if (m.status.k === "ok") return `You're on track, ${firstName()}. ${Math.round(m.progress * 100)} percent of your shift's work is done and nothing important is late. ${left} items left.${m.soon[0] ? ` Next: ${m.soon[0].label.replace(" · ", ", ")} ${relT(m.soon[0].due)}.` : ""}`;
  return `You're ${m.status.label.toLowerCase()}. ${m.overdue.length} item${m.overdue.length === 1 ? " is" : "s are"} past due${m.overdue[0] ? `, starting with ${m.overdue[0].label.replace(" · ", ", ")}` : ""}. Take them one at a time.${m.status.k === "behind" ? " If the workload is too much for the time left, tell your supervisor now so tasks can be shared." : ""}`;
}

// ---------- conversation ----------
async function copilotAsk(q) {
  q = (q || "").trim(); if (!q) return; MS.convo.push({ who: "me", text: q, ts: Date.now() }); render();
  const m = shiftModel(), l = q.toLowerCase(); let a = null;
  const rem = l.match(/remind me (?:to )?(.+?)(?: in (\d+) ?(min|mins|minutes|hour|hours|hr|hrs))?[.!]?$/);
  const who = !rem && /(what happened|summar|tell me about|how is|how's|update on|catch me up on|brief me on)/.test(l) ? findResident(q) : null;
  const ra = !rem && !who && roleAnswer(l);
  if (who) { const ls = residentSummary(who); a = ls.slice(0, 7).join(" "); if (S.sample) { try { const res = await aiCall(`${AI_RULES}\nTurn these chart facts (fictional) into a 4-sentence spoken update for a nurse. Most important first. Use only these facts.\n${ls.join("\n")}`, { purpose: "Resident summary" }); if (res.text) a = res.text.trim(); } catch {} } say(a, { kind: "answer" }); return; }
  if (ra) a = ra;
  else if (rem) { const n = rem[2] ? +rem[2] * (/h/.test(rem[3]) ? 60 : 1) : 30; const at = await addReminder(rem[1], n); a = `Okay. I'll remind you to ${rem[1]} at ${fmtT(at)}.`; }
  else if (/how (do|should|far|often|long)|what should i (document|chart|write)|policy|procedure|where (can|do) i find|protocol for/.test(l)) { const refs = refSearch(q, 3); a = refs.length ? `From the reference hub, ${refs[0].t}: ${refs[0].b.replace(/[*#]/g, "").split("\n").filter(Boolean).slice(0, 4).join(" ")}${refs[1] ? ` You can also check ${refs[1].t}.` : ""} Always follow your facility's approved policy.` : "I couldn't find that in the reference hub. Ask your supervisor for the facility policy."; }
  else if (/(what|which).*(now|next|first)|priorit|where (do|should) i start/.test(l)) { const na = nextActions(m); a = na.length ? `Here's your order right now. ${na.slice(0, 3).map((x, i) => `${i + 1}: ${x.title.replace(" · ", ", ")}.`).join(" ")}` : "Nothing urgent is open. This is a good time to catch up on charting or round on your residents."; }
  else if (/behind|on track|how am i doing|progress|doing ok/.test(l)) a = statusText(m);
  else if (/attention|who needs|which resident|sickest|worr/.test(l)) { const ids = [...new Set(m.alerts.map(a => a.rid))]; a = ids.length ? `${ids.length} resident${ids.length > 1 ? "s have" : " has"} alerts. ${ids.slice(0, 4).map(id => { const al = alertsFor(S.res[id])[0]; return `${rname(S.res[id])}, ${rloc(S.res[id])}: ${al.detail}`; }).join(". ")}.` : "No resident on your hall has an active alert right now."; }
  else if (/med|pass|dose/.test(l)) { const p = m.items.filter(x => x.kind === "pass" && x.done < 1); a = p.length ? p.map(x => `${x.T} pass: ${x.doneN} of ${x.total} given${x.overdueN ? `, ${x.overdueN} past window` : ""}`).join(". ") + `.${m.prn.length ? ` Plus ${m.prn.length} PRN follow-up${m.prn.length > 1 ? "s" : ""}.` : ""}` : "All your med passes for this shift are documented."; }
  else if (/haven'?t|not (done|finished|completed)|left|outstanding|remaining|missing/.test(l)) { const o = m.items.filter(x => x.done < 1); a = o.length ? `${o.length} items are still open. ${o.slice(0, 5).map(x => x.label.replace(" · ", ", ")).join("; ")}${o.length > 5 ? `; and ${o.length - 5} more` : ""}.` : "Everything on your plan is done. Nice work."; }
  else if (/organi[sz]e|plan|rest of (my )?shift|schedule/.test(l)) { const up = m.items.filter(x => x.done < 1).slice(0, 6); a = up.length ? `Here's a plan for the rest of your shift. ${up.map(x => `${x.due <= Date.now() ? "Now" : fmtT(x.due)}: ${x.label.replace(" · ", ", ")}`).join(". ")}. Emergencies and changes in condition always jump the line.` : "Your plan is clear. Use the time for rounding and charting."; }
  else if (/uda|assessment|braden|morse|painad|elope/.test(l)) { const u = m.udas.filter(x => x.st === "overdue" || x.st === "today"); a = u.length ? `${u.length} assessment${u.length > 1 ? "s are" : " is"} due: ${u.slice(0, 4).map(x => `${x.u.name.split(" (")[0]} for ${rname(x.r)}${x.st === "overdue" ? ", overdue" : ""}`).join("; ")}. Open one from the Assessments card and I'll show what the chart already says.` : "No assessments are due today on your hall."; }
  else if (/handoff|report/.test(l)) a = m.hoIn ? (m.hoIn.data.ack ? `You acknowledged ${m.hoIn.by}'s handoff at ${fmtT(m.hoIn.data.ack.ts)}.` : `${m.hoIn.by}'s handoff is waiting for you. Tap Acknowledge after you've read it.`) : "No handoff was saved for your hall at shift change. Ask the off-going nurse for a verbal report and document it.";
  else { const refs = refSearch(q, 3);
    if (S.sample) { try { const ctx = `Shift: ${m.sh.name}, ${hallName(m.hall)}, ${m.rs.length} residents. Status: ${m.status.label}. Open items: ${m.items.filter(x => x.done < 1).slice(0, 10).map(x => x.label).join("; ")}. Alerts: ${m.alerts.slice(0, 6).map(x => rname(S.res[x.rid]) + " " + x.detail).join("; ")}.\nReference cards:\n${refs.map(r => r.t + ": " + r.b.slice(0, 600)).join("\n")}`;
        const res = await aiCall(`${AI_RULES}\nYou are the nurse's warm, encouraging shift co-pilot. Answer in 2-4 short spoken sentences, plain words, no markdown. If the question needs a facility policy or clinical judgment, say so and point to the reference card or supervisor.\nContext (fictional):\n${ctx}\nNurse asks: ${q}`, { purpose: "Co-pilot question" }); a = (res.text || "").trim(); } catch { a = null; } }
    if (!a) a = refs.length ? `Here's what the reference hub says. ${refs[0].t}: ${refs[0].b.replace(/[*#]/g, "").split("\n").filter(Boolean).slice(0, 3).join(" ")}` : "I can help with your priorities, med passes, alerts, assessments, reminders and what's left on your shift. Try: what should I do now?"; }
  say(a, { kind: "answer" });
}
function refSearch(q, n = 5) {
  const words = q.toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter(w => w.length > 2 && !["the", "and", "for", "what", "how", "should", "after", "with", "can", "does", "this", "that", "when", "where", "who"].includes(w));
  if (!words.length) return [];
  const docs = [...allHubCards().map(([id, c, t, b]) => ({ t: (S.hub[id] && S.hub[id].title) || t, b: hubText(id, b), href: "#hub", src: "Knowledge Hub" })), ...Object.entries(LEARN_DUTIES).flatMap(([k, d]) => d.sections.map(([id, t, b]) => ({ t: d.title + " — " + t, b: hubText(id, b), href: "#duties-" + k, src: "Duties" }))), ...LEARN_PROCESSES.map(([id, t, w, a, b]) => ({ t: "Process: " + t, b: hubText(id, b), href: "#processes", src: "Processes" }))];
  return docs.map(d => { const tx = (d.t + " " + d.b).toLowerCase(); const s = words.reduce((s, w) => s + (d.t.toLowerCase().includes(w) ? 3 : 0) + (tx.includes(w) ? 1 : 0), 0); return { ...d, s }; }).filter(d => d.s > 0).sort((a, b) => b.s - a.s).slice(0, n);
}

// ---------- end-of-shift review ----------
function shiftReview(m) {
  const passes = m.items.filter(x => x.kind === "pass"), doses = passes.reduce((s, x) => s + x.total, 0), given = passes.reduce((s, x) => s + x.doneN, 0);
  const onTime = Object.values(S.mar).filter(r => r.hall === m.hall && !r.prn && r.ts >= m.sh.start && r.ts < m.sh.end).filter(r => r.ts <= slotTs(r.slot, r.ts) + 60 * MIN).length;
  const tasks = m.items.filter(x => x.kind === "task" || x.kind === "carried"), tDone = tasks.filter(x => x.done).length;
  const udaDone = m.items.filter(x => x.kind === "uda" && x.done).length, udaOpen = m.items.filter(x => x.kind === "uda" && !x.done).length;
  const notes = S.events.filter(e => e.type === "note" && e.ts >= m.sh.start && e.by === by()).length;
  const emerg = S.events.filter(e => e.type === "incident" && e.hall === m.hall && e.ts >= m.sh.start).length + m.crit.length;
  const pct = (a, b) => b ? Math.round(a / b * 100) : 100;
  const dims = [["Medications documented", pct(given, doses), `${given} of ${doses} doses`], ...(given ? [["Given within the window", pct(onTime, given), `${onTime} of ${given} documented on time`]] : []), ["Tasks and treatments", pct(tDone, tasks.length), `${tDone} of ${tasks.length}`], ["Assessments", pct(udaDone, udaDone + udaOpen), `${udaDone} done, ${udaOpen} open`], ["Check-off", pct(m.co.done, m.co.total), `${m.co.done} of ${m.co.total}`], ["Handoff", m.co.auto.handoff ? 100 : 0, m.co.auto.handoff ? "Given" : "Not yet given"]];
  const raw = Math.round(dims.reduce((s, d) => s + d[1], 0) / dims.length);
  const credit = Math.min(15, emerg * 5); const score = Math.min(100, raw + credit);
  const good = [], better = [];
  if (pct(given, doses) >= 95) good.push("Your med passes are fully documented."); else better.push(`Finish documenting ${doses - given} open dose${doses - given === 1 ? "" : "s"} before you hand off, or record why each wasn't given.`);
  if (given && pct(onTime, given) >= 90) good.push("Doses were given within their windows."); else if (given) better.push("Several doses were documented late. Start the pass 10 minutes earlier and use the Pass Planner order.");
  if (notes) good.push(`You wrote ${notes} note${notes > 1 ? "s" : ""} during the shift instead of saving them all for the end.`); else better.push("Chart closer to the time of care. A short note right after an event is faster and more accurate.");
  if (udaOpen) better.push(`Review assessments in your first 30 minutes. ${udaOpen} were still open.`); else if (udaDone) good.push("Your due assessments are complete.");
  if (m.co.auto.handoff) good.push("You handed off pending work to the next nurse."); else better.push("Give your handoff before you leave so open items carry forward with their history.");
  if (emerg) good.push(`You handled ${emerg} urgent situation${emerg > 1 ? "s" : ""}. Time spent there is credited, not counted against you.`);
  const tip = udaOpen ? "Start next shift by opening the Assessments card and scheduling the ones due today." : pct(onTime, given) < 90 ? "Next shift, open the Pass Planner 15 minutes before the first pass." : "Keep the same rhythm. Check My Shift after each pass to stay ahead.";
  return { score, raw, credit, dims, good, better, tip, notes, emerg };
}
const myReviews = () => Object.entries(S.reviews || {}).map(([id, r]) => ({ id, ...r })).filter(r => S.session && r.sid === S.session.sid).sort((a, b) => b.ts - a.ts);
function patternsText() {
  const rv = myReviews(); if (rv.length < 3) return `After ${3 - rv.length} more saved shift review${3 - rv.length === 1 ? "" : "s"}, I'll show patterns in how you work, like when your busiest hours are and which tasks tend to slip.`;
  const avg = k => Math.round(rv.slice(0, 6).reduce((s, r) => s + ((r.dims || []).find(d => d[0] === k) || [0, 100])[1], 0) / Math.min(6, rv.length));
  const weakest = ["Medications documented", "Given within the window", "Tasks and treatments", "Assessments", "Check-off", "Handoff"].map(k => [k, avg(k)]).sort((a, b) => a[1] - b[1])[0];
  return `Across your last ${Math.min(6, rv.length)} shifts, your average score is ${Math.round(rv.slice(0, 6).reduce((s, r) => s + r.score, 0) / Math.min(6, rv.length))}. Your strongest habit is consistent check-offs; the area that slips most is ${weakest[0].toLowerCase()} (${weakest[1]}%). I'll remind you about it earlier.`;
}

// ---------- view ----------
function myShiftView() {
  { const rk = roleKind(); if (rk === "leader") return leaderView(); if (rk === "admin") return adminCommandView(); if (rk === "stna") return stnaView(); }
  if (!myShiftAllowed()) return `<div class="page"><h1>My Shift</h1><p class="muted">The Command Center is for clinical staff. Administrators can use Facility overview and Analytics.</p></div>`;
  const m = shiftModel(), na = nextActions(m), C = categorize(m), p = vprefs(), pctDone = Math.round(m.progress * 100), pctTime = Math.round(m.elapsed * 100);
  const hallSel = halls().map(h => `<button aria-pressed="${h.id === m.hall}" data-act="myhall" data-hall="${h.id}">${gemDot(h)}${esc(h.name.replace(" Hall", ""))}</button>`).join("");
  const kpi = (v, l, s, t = 0, href = "") => `<${href ? `a href="${href}"` : "div"} class="stat ${t ? "s" + t : ""}"><span class="label">${l}</span><span class="v">${v}${s ? ` <small>${s}</small>` : ""}</span></${href ? "a" : "div"}>`;
  const dosesLeft = m.items.filter(x => x.kind === "pass").reduce((s, x) => s + (x.total - x.doneN), 0);
  const catDef = [["critical", "Critical clinical", 3], ["time", "Time-sensitive", 2], ["docs", "Documentation", 1], ["coord", "Coordination", 1], ["eff", "Smarter ways to work", 0]];
  const catTab = S.msCat || (C.critical.length ? "critical" : C.time.length ? "time" : "docs");
  const catItems = C[catTab] || [];
  const now = Date.now();
  const tl = m.items.filter(x => !(x.kind === "round" && x.done && x.due < now - 2 * H));
  const nowIdx = tl.findIndex(x => x.due > now);
  const tlRow = x => { const st = x.done >= 1 ? "done" : x.due <= now ? "late" : x.due - now < 60 * MIN ? "soon" : "later";
    const act = x.kind === "uda" && !x.done ? `<button class="btn sm" data-act="udaopen" data-rid="${x.rid}" data-type="${x.udaType}">Open</button>` : x.kind === "ack" && !x.done ? `<button class="btn sm" data-act="ackhandoff" data-id="${x.evId}">Acknowledge</button>` : x.href && x.done < 1 ? `<a class="btn sm" href="${x.href}">Go</a>` : "";
    return `<li class="tl ${st}"><time>${fmtT(x.due)}</time><span class="dotx" aria-hidden="true">${x.done >= 1 ? I.tick : ""}</span><div class="grow"><div class="ct">${esc(x.label)}${x.rid && !/·/.test(x.label) ? ` <span class="faint small">· ${esc(rname(S.res[x.rid]))}</span>` : ""}</div>${x.kind === "pass" ? `<div class="bar" style="margin-top:6px;max-width:260px"><i style="width:${Math.round(x.done * 100)}%"></i></div>` : ""}<div class="faint tiny">${st === "done" ? "Done" : st === "late" ? "Past due · " + relT(x.due) : st === "soon" ? "Due " + relT(x.due) : "Later"}${x.kind === "carried" ? " · carried over from last shift" : ""}</div></div>${act}</li>`; };
  const timeline = tl.map((x, i) => (i === nowIdx ? `<li class="tl-now"><span>Now · ${fmtT(now)}</span></li>` : "") + tlRow(x)).join("") + (nowIdx === -1 ? `<li class="tl-now"><span>Now · ${fmtT(now)}</span></li>` : "");
  const udaDue = m.udas.filter(x => x.st !== "ok").slice(0, 8);
  const rv = shiftReview(m), endSoon = m.sh.end - now < 90 * MIN;
  const convo = MS.convo.slice(-6).map(c => `<div class="msg ${c.who}"><div>${esc(c.text)}</div><time>${fmtT(c.ts)}</time></div>`).join("") || `<div class="msg ai"><div>${esc(briefingText(m))}</div><time>${fmtT(now)}</time></div>`;
  const listening = MS.listening;
  // The LPN home page is the signature layout alone; the earlier tools stay reachable at #shifttools.
  if (roleKind() === "lpn" && S.view !== "shifttools") return `<div class="page myshift">${shiftStartCard()}${concernBar()}${lpnPanel(m)}<p class="sg-more"><a class="btn" href="#shifttools">More shift tools</a> <span class="faint small">On-track check, alerts and reminders, reference hub and the end-of-shift review.</span></p></div>`;
  return `<div class="page myshift">${S.view === "shifttools" ? `<p><a class="btn sm" href="#myshift">← Back to My Shift</a></p>` : ""}${shiftStartCard()}${concernBar()}
  <section class="ms-hero">
    <div class="ms-greet">
      <div class="faint small">${new Date().toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" })} · ${esc(m.sh.name)} shift ${fmtT(m.sh.start)}–${fmtT(m.sh.end)}</div>
      <h1>${greetWord()}, ${esc(firstName())}</h1>
      <div class="role-chip">${esc(ROLE_INFO[roleKind()][0])}</div>
      <div class="seg ms-halls" role="group" aria-label="My hall">${hallSel}</div>
    </div>
    <div class="ms-status s-${m.status.k}">
      <div class="ring big" style="--p:${pctDone}"><span>${pctDone}%</span></div>
      <div><div class="ms-pill">${esc(m.status.label)}</div><div class="small muted" style="margin-top:4px">${pctDone}% of the shift's work done · ${pctTime}% of the shift gone</div><button class="btn sm" data-act="msstatus" style="margin-top:8px">${I.chat} Am I on track?</button></div>
    </div>
  </section>
  ${roleStrip()}${nosPulse(m)}
  ${rolePanel(m)}
  <div class="stats">${kpi(m.rs.length, "Residents", hallName(m.hall), 0, "#hall-" + m.hall)}${can("meds") ? kpi(dosesLeft, "Doses left", "this shift", m.items.some(x => x.kind === "pass" && x.overdueN) ? 2 : 0, "#planner") : ""}${kpi(m.items.filter(x => x.done < 1 && x.kind !== "pass").length, "Open items", `${m.overdue.length} past due`, m.overdue.length ? 1 : 0)}${kpi(new Set(m.alerts.filter(a => a.tier >= 2).map(a => a.rid)).size, "Need attention", "residents", m.crit.length ? 3 : m.urgent.length ? 2 : 0, "#monitor")}${kpi(udaDue.filter(x => x.st === "overdue" || x.st === "today").length, "Assessments due", "today", udaDue.some(x => x.st === "overdue") ? 1 : 0)}</div>
  <div class="grid g2 ms-grid">
    <section class="panel copilot">
      <div class="panel-h"><h2 class="cp-h">${I.spark} Your co-pilot</h2><div class="r"><button class="btn sm ${p.on ? "on" : ""}" data-act="voicetoggle" aria-pressed="${p.on}">${p.on ? "🔊 Voice on" : "🔇 Voice off"}</button><button class="btn sm" data-act="voiceset" aria-label="Voice settings">⚙</button></div></div>
      <div class="convo" id="ms-convo">${convo}</div>
      <form class="ask-row" data-form="copilot"><button type="button" class="mic ${listening ? "rec" : ""}" data-act="copilotmic" aria-label="${listening ? "Stop listening" : "Talk to your co-pilot"}">${I.mic}</button><input id="cp-q" placeholder="${listening ? "Listening…" : "Ask: what should I do now?"}" autocomplete="off"><button class="btn pri" type="submit">Ask</button></form>
      <div class="chips-row">${["What should I do now?", "Am I behind?", "Which residents need me?", "What haven't I done?", "Help me plan the rest of my shift", "Remind me to call pharmacy in 20 minutes"].map(s => `<button class="chip" data-act="cpchip" data-q="${esc(s)}">${esc(s)}</button>`).join("")}</div>
    </section>
    <section class="panel">
      <div class="panel-h"><h2>Do this now</h2><div class="r faint tiny">Ranked by clinical priority, then time</div></div>
      <ol class="todo">${na.length ? na.map(x => `<li class="t${x.tier}"><div class="grow"><b>${esc(x.title)}</b><div class="small muted">${esc(x.why)}</div></div>${x.act ? `<button class="btn sm pri" ${x.act}>${esc(x.btn)}</button>` : x.item && x.item.kind === "uda" ? `<button class="btn sm" data-act="udaopen" data-rid="${x.item.rid}" data-type="${x.item.udaType}">Open</button>` : x.href ? `<a class="btn sm" href="${x.href}">Go</a>` : ""}</li>`).join("") : `<li><div class="grow"><b>You're caught up.</b><div class="small muted">Nothing urgent or due in the next hour. Round on your residents or get ahead on charting.</div></div></li>`}</ol>
    </section>
  </div>
  <section class="panel">
    <div class="panel-h"><h2>Alerts and reminders</h2><div class="seg" role="tablist">${catDef.map(([k, l, t]) => `<button role="tab" aria-pressed="${k === catTab}" data-act="mscat" data-k="${k}">${esc(l)}${C[k].length ? ` <span class="ct t${t}">${C[k].length}</span>` : ""}</button>`).join("")}</div></div>
    <ul class="list cat">${catItems.length ? catItems.slice(0, 10).map(x => `<li><span class="sevdot t${x.t}"></span><div class="grow small">${esc(x.text)}</div>${x.act ? `<button class="btn sm" ${x.act}>${esc(x.btn || "Open")}</button>` : x.href ? `<a class="btn sm" href="${x.href}">Go</a>` : ""}</li>`).join("") : `<li class="muted small">Nothing in this category right now.</li>`}</ul>
  </section>
  <div class="grid g2">
    ${panel("My shift plan", `<ul class="timeline">${timeline}</ul><div class="faint tiny" style="padding:0 16px 14px">Built from your hall's orders, tasks, assessments and check-off. Times come from the orders and facility schedule; the plan never moves a medication time or skips a required step.</div>`, `<span class="faint tiny">${m.items.filter(x => x.done >= 1).length} of ${m.items.length} done</span>`)}
    <div class="stack">
      ${!["rn", "lpn"].includes(roleKind()) ? "" : panel("Assessments (UDAs)", udaDue.length ? `<ul class="list">${udaDue.map(x => `<li><span class="sevdot t${x.st === "overdue" ? 2 : x.st === "today" ? 1 : 0}"></span><div class="grow small"><b>${esc(x.u.name.split(" (")[0])}</b> · ${esc(rname(x.r))} ${esc(rloc(x.r))}<div class="faint tiny">${x.st === "overdue" ? "Overdue since " + fmtD(todayKey(x.due)) : x.st === "today" ? "Due today" : x.st === "done" ? "Completed today" : "Due " + fmtD(todayKey(x.due))}</div></div>${x.st !== "done" ? `<button class="btn sm" data-act="udaopen" data-rid="${x.r.id}" data-type="${x.type}">Open</button>` : ""}</li>`).join("")}</ul>` : `<div class="panel-b muted small">No assessments due in the next 3 days.</div>`, `<span class="faint tiny">Morse · Braden · PAINAD · Elopement</span>`)}
      ${panel("Reference hub", `<div class="panel-b stack"><input type="search" id="ms-ref" placeholder="e.g. medication refusal, fall, eye drops" data-live="1">${(() => { const q = (($("#ms-ref") || {}).value || "").trim(); if (!q) return `<div class="faint small">Search duties, processes and quick references. Or ask your co-pilot out loud.</div>`; const r = refSearch(q, 4); return r.length ? `<ul class="list">${r.map(d => `<li><div class="grow small"><b>${esc(d.t)}</b><div class="muted tiny">${esc(d.b.replace(/[*#]/g, "").slice(0, 150))}…</div></div><a class="btn sm" href="${d.href}">Open</a></li>`).join("")}</ul>` : `<div class="faint small">No match. Try a simpler word, or ask your supervisor for the facility policy.</div>`; })()}</div>`, `<a class="btn sm" href="#hub">All references</a>`)}
    </div>
  </div>
  <section class="panel ${endSoon ? "glow" : ""}">
    <div class="panel-h"><h2>Shift review and coaching</h2><div class="r">${endSoon ? `<span class="chip">Shift ends ${relT(m.sh.end)}</span>` : `<span class="faint tiny">Live preview · final review at end of shift</span>`}</div></div>
    <div class="panel-b review">
      <div class="score"><div class="ring big" style="--p:${rv.score}"><span>${rv.score}</span></div><div class="faint tiny" style="text-align:center;margin-top:6px">Organization score${rv.credit ? `<br>includes +${rv.credit} for urgent care` : ""}</div></div>
      <div class="dims">${rv.dims.map(([l, v, s]) => `<div><div class="small"><b>${esc(l)}</b> <span class="faint">${esc(s)}</span></div><div class="bar"><i style="width:${v}%"></i></div></div>`).join("")}</div>
      <div class="coach"><div><b class="small">What went well</b><ul class="small">${rv.good.map(t => `<li>${esc(t)}</li>`).join("") || "<li class='muted'>Your wins will show here as the shift goes on.</li>"}</ul></div><div><b class="small">What to try</b><ul class="small">${rv.better.map(t => `<li>${esc(t)}</li>`).join("") || "<li class='muted'>Nothing to fix right now.</li>"}</ul></div><div class="tipbox small"><b>Next shift:</b> ${esc(rv.tip)}</div>${MS.reviewAi ? `<div class="tipbox small">${md(MS.reviewAi)}</div>` : ""}<div class="faint tiny">${esc(patternsText())}</div></div>
    </div>
    <div class="panel-b" style="display:flex;gap:8px;flex-wrap:wrap;border-top:1px solid var(--line)"><button class="btn" data-act="msreview">🔊 Read my review</button>${S.sample ? `<button class="btn" data-act="msreviewai">${I.spark} Personal coaching</button>` : ""}<button class="btn pri" data-act="msreviewsave">Save shift review</button><span class="faint tiny" style="align-self:center">A coaching tool for you, not a performance evaluation. Emergencies and acuity never count against you.</span></div>
  </section>
</div>`;
}

// ---------- floating co-pilot bubble (all pages) ----------
function copilotBubble() {
  if (!S.session || S.locked || !myShiftAllowed()) return "";
  const p = vprefs(), last = MS.last;
  return `<div class="cp-fab ${MS.bubbleOpen ? "open" : ""}">${MS.bubbleOpen && last ? `<div class="cp-card"><div class="faint tiny">Co-pilot · ${fmtT(last.ts)}</div><div class="small">${esc(last.text)}</div><div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap"><a class="btn sm pri" href="#myshift">My Shift</a><button class="btn sm" data-act="cpreplay">Replay</button><button class="btn sm" data-act="cpclose">Hide</button></div></div>` : ""}<button class="cp-btn ${MS.listening ? "rec" : ""} ${last && Date.now() - last.ts < 60e3 ? "fresh" : ""}" data-act="cpbubble" aria-label="Open co-pilot">${I.spark}${p.on ? "" : '<span class="mute">🔇</span>'}</button></div>`;
}

// ---------- proactive engine ----------
function copilotTick(first) {
  if (!S.session || S.locked || !myShiftAllowed() || !S.loaded.res) return;
  const m = shiftModel(), p = vprefs(), now = Date.now(), shiftKey = todayKey(m.sh.start) + m.sh.name + S.session.sid;
  const critKeys = m.crit.map(a => a.rid + a.label);
  if (MS.seenCrit === null) MS.seenCrit = new Set(critKeys);
  if (!MS.greeted[shiftKey] && MS.unlocked) { MS.greeted[shiftKey] = 1; MS.lastCheckin = now; say(roleGreeting() || briefingText(m), { kind: "greet" }); MS.seenCrit = new Set(critKeys); return; }
  if (!MS.unlocked) return;
  for (const a of m.crit) { const k = a.rid + a.label; if (!MS.seenCrit.has(k)) { MS.seenCrit.add(k); const r = S.res[a.rid]; MS.bubbleOpen = true; say(`Alert, ${firstName()}. ${rname(r)} in ${roomOf(r)}: ${a.detail}. This is in the emergency range. Please assess now.`, { kind: "crit", force: true }); return; } }
  for (const rm of myReminders()) if (!rm.done && !rm.fired && rm.at <= now) { write(db => db.doc("reminders/" + rm.id).update({ fired: true })); MS.bubbleOpen = true; say(`Reminder: ${rm.text}.`, { kind: "rem" }); return; }
  if (can("meds")) for (const x of m.items.filter(x => x.kind === "pass" && x.done < 1)) { const k = shiftKey + x.T, lead = x.start - now; if (lead > 0 && lead <= 15 * MIN && !MS.announced[k]) { MS.announced[k] = 1; say(`Heads up: the ${x.T} med pass starts in ${Math.round(lead / MIN)} minutes. ${x.total - x.doneN} doses. The Pass Planner has them in priority order.`, { kind: "pass" }); return; } }
  const wrapK = shiftKey + "wrap"; if (m.sh.end - now <= 45 * MIN && m.sh.end > now && !MS.announced[wrapK]) { MS.announced[wrapK] = 1; const o = m.items.filter(x => x.done < 1).length; say(`About 45 minutes left in your shift. ${o ? `${o} items are still open. Let's finish documentation and give your handoff so nothing is lost.` : "Everything is done. Give your handoff and you're set."}`, { kind: "wrap" }); return; }
  const every = ["leader", "admin", "stna", "therapy"].includes(roleKind()) ? 0 : p.pro === "high" ? 30 : p.pro === "mid" ? 60 : 0;
  if (every && now - MS.lastCheckin >= every * MIN) { MS.lastCheckin = now; say(`Check-in: ${statusText(m)}`, { kind: "checkin" }); }
}
setInterval(() => { try { copilotTick(); } catch (e) { console.warn(e); } }, 30e3);
document.addEventListener("pointerdown", () => { if (!MS.unlocked) { MS.unlocked = true; setTimeout(() => { try { copilotTick(true); } catch (e) { console.warn(e); } }, 400); } }, { capture: true });

// ---------- listening ----------
async function copilotListen() {
  if (MS.listening) { try { MS.dict ? await MS.dict.stop() : MS.rec && MS.rec.stop(); } catch {} MS.listening = false; render(); return; }
  stopSpeaking(); const box = () => $("#cp-q");
  if (S.dictation) {
    try { MS.dict = S.dictation; let text = "";
      S.dictation.onPartial(({ text: t }) => { const b = box(); if (b) b.value = (text + " " + t).trim(); });
      S.dictation.onFinal(({ text: t }) => { text = (text + " " + t).trim(); const b = box(); if (b) b.value = text; });
      S.dictation.onState(({ state }) => { MS.listening = state === "listening"; if (state === "idle" && text) { copilotAsk(text); text = ""; } render(); });
      MS.listening = true; render(); await S.dictation.start(); return;
    } catch (e) { MS.listening = false; toast("Microphone isn't available here. Type your question instead.", true); render(); return; }
  }
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { toast("Voice input isn't available in this browser. Type your question, or use your keyboard's microphone key.", true); const b = box(); if (b) b.focus(); return; }
  try { const rec = new SR(); MS.rec = rec; rec.lang = "en-US"; rec.interimResults = true; let fin = "";
    rec.onresult = e => { let t = ""; for (let i = e.resultIndex; i < e.results.length; i++) { if (e.results[i].isFinal) fin += e.results[i][0].transcript; else t += e.results[i][0].transcript; } const b = box(); if (b) b.value = (fin + t).trim(); };
    rec.onend = () => { MS.listening = false; render(); if (fin.trim()) copilotAsk(fin.trim()); };
    rec.onerror = () => { MS.listening = false; render(); };
    MS.listening = true; render(); rec.start();
  } catch { MS.listening = false; render(); }
}
function voiceSettingsModal() {
  const p = vprefs();
  openModal("Co-pilot voice", `<div class="stack">
    <label class="field"><span>Voice</span><select id="vs-voice">${VOICES.map(([v, l]) => `<option value="${v}" ${p.voice === v ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></label>
    <label class="field"><span>Speaking speed</span><select id="vs-rate">${[[0.85, "Slower"], [1, "Normal"], [1.15, "A little faster"], [1.3, "Fast"]].map(([v, l]) => `<option value="${v}" ${+p.rate === v ? "selected" : ""}>${l}</option>`).join("")}</select></label>
    <label class="field"><span>How often should I check in?</span><select id="vs-pro">${[["high", "Very proactive: greet me, check in every 30 minutes, announce passes and alerts"], ["mid", "Check in every hour, plus alerts and passes"], ["low", "Only alerts, reminders and passes"]].map(([v, l]) => `<option value="${v}" ${p.pro === v ? "selected" : ""}>${l}</option>`).join("")}</select></label>
    <div class="faint small">Emergency-range alerts are always spoken, even with voice off.</div></div>`,
    `<button class="btn" data-act="voicetest">Test voice</button><button class="btn pri" data-act="voicesave">Save</button>`);
}

// ======================================================================
// Facet Care — facility workplace modules: announcements & channels,
// DON/ADON desk, open shifts, recognition, training, QAPI, performance.
// All people and records are fictional demonstration data.
// ======================================================================
const isLeader = () => S.session && ["DON", "ADON", "Administrator"].includes(S.session.role);
const staffList = () => Object.values(S.staff).filter(s => s.active).sort((a, b) => a.name.localeCompare(b.name));
const staffName = sid => (S.staff[sid] || {}).name || "Former staff";
const roleGroup = r => ["RN", "LPN", "DON", "ADON"].includes(r) ? "Nurse" : r === "Med Tech" ? "Med Tech" : r === "CNA" ? "STNA" : r;
const readMap = () => { try { return JSON.parse(localStorage.getItem("nos_read_" + (S.session && S.session.sid)) || "{}"); } catch { return {}; } };
const markRead = ch => { try { const m = readMap(); m[ch] = Date.now(); localStorage.setItem("nos_read_" + S.session.sid, JSON.stringify(m)); } catch {} };
const avatar = (name, size = 32) => { const n = (name || "?").replace(/,.*/, "").split(" "); const ini = ((n[0] || "?")[0] + (n[1] || "")[0] || "").toUpperCase(); const hue = hashN(name || "") % 360; return `<span class="av" style="--h:${hue};width:${size}px;height:${size}px">${esc(ini)}</span>`; };

// ---------- channels ----------
const CHANNELS = () => [["all-staff", "All staff", "Facility-wide updates and chatter"], ["nursing", "Nursing", "Licensed nurses and med techs"], ...halls().map(h => ["hall-" + h.id, h.name, `${h.unit} team`])];
const chMsgs = ch => (S.msgs || []).filter(m => m.ch === ch).sort((a, b) => a.ts - b.ts);
const unread = ch => { const t = readMap()[ch] || 0; return chMsgs(ch).filter(m => m.ts > t && m.sid !== S.session.sid).length; };
const postsSorted = () => Object.entries(S.posts || {}).map(([id, p]) => ({ id, ...p })).sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || b.ts - a.ts);
const needsAck = () => postsSorted().filter(p => p.ack && !(p.acks || {})[S.session.sid]);
const msgUnreadTotal = () => CHANNELS().reduce((s, [c]) => s + unread(c), 0) + needsAck().length + (() => { try { return myDms().reduce((s, c) => s + unread(c), 0); } catch { return 0; } })();

function messagesView() {
  const ch = S.msgCh || "announce"; if (ch !== "announce") markRead(ch);
  const chans = CHANNELS();
  const side = `<nav class="chlist"><a href="#messages" data-act="msgch" data-ch="announce" ${ch === "announce" ? 'aria-current="page"' : ""}>📣 Announcements${needsAck().length ? `<span class="ct">${needsAck().length}</span>` : ""}</a>${chans.map(([id, n]) => `<a href="#messages" data-act="msgch" data-ch="${id}" ${ch === id ? 'aria-current="page"' : ""}># ${esc(n)}${unread(id) ? `<span class="ct">${unread(id)}</span>` : ""}</a>`).join("")}<a href="#desk">🩺 DON &amp; ADON Desk</a>${dmList(ch)}</nav>`;
  let main;
  if (ch === "announce") {
    const total = staffList().length;
    main = `<div class="ch-head"><div><h2>Announcements</h2><div class="faint small">From nursing leadership. Some need your acknowledgment.</div></div>${isLeader() ? `<button class="btn pri" data-act="postnew">${I.plus} New announcement</button>` : ""}${S.sample ? `<button class="btn" data-act="msgsummary">${I.spark} What did I miss?</button>` : ""}</div>
    ${S.msgSummary ? `<div class="tipbox small">${md(S.msgSummary)}</div>` : ""}
    <div class="posts">${postsSorted().map(p => { const acked = (p.acks || {})[S.session.sid]; const n = Object.keys(p.acks || {}).length; return `<article class="post ${p.pinned ? "pinned" : ""} ${p.ack && !acked ? "need" : ""}"><header>${avatar(p.by)}<div><b>${esc(p.by)}</b><div class="faint tiny">${esc(p.role || "")} · ${fmtDT(p.ts)}${p.pinned ? " · 📌 Pinned" : ""}</div></div>${p.pri === "urgent" ? sevChip(2, "Urgent") : ""}</header><h3>${esc(p.title)}</h3><div class="small">${md(p.body)}</div><footer>${p.ack ? (acked ? `<span class="chip ok">✓ You acknowledged ${fmtT(acked)}</span>` : `<button class="btn sm pri" data-act="postack" data-id="${p.id}">I've read and understood</button>`) : ""}${p.ack && isLeader() ? `<span class="faint tiny">${n} of ${total} staff acknowledged</span>` : ""}${isLeader() ? `<button class="btn sm" data-act="postpin" data-id="${p.id}">${p.pinned ? "Unpin" : "Pin"}</button>` : ""}</footer></article>`; }).join("") || `<div class="empty">No announcements yet.</div>`}</div>`;
  } else {
    const info = isDm(ch) ? [ch, staffName(dmOther(ch)), "Direct message. Only the two of you see this conversation."] : chans.find(c => c[0] === ch) || [ch, ch, ""]; const ms = chMsgs(ch);
    main = `<div class="ch-head"><div><h2>${isDm(ch) ? "" : "# "}${esc(info[1])}</h2><div class="faint small">${esc(info[2])}</div></div></div>
      ${chSide(ch)}<div class="thread" id="thread">${ms.map(m => `<div class="tmsg ${m.sid === S.session.sid ? "me" : ""} ${m.urgent ? "urgent" : ""}">${avatar(m.by, 30)}<div class="bub"><div class="tiny"><b>${esc(m.by)}</b> <span class="faint">${fmtDT(m.ts)}</span>${m.urgent ? " " + sevChip(2, "Urgent") : ""}</div><div>${esc(m.text)}${m.task ? ` <a class="tag info" href="#tasks">Open tasks</a>` : m.esc ? ` <a class="tag warn" href="#desk">Open the Desk</a>` : ""}${m.pinned ? ` <span class="tag">Pinned</span>` : ""}</div>${msgActions(m, ch)}</div></div>`).join("") || `<div class="empty">No messages yet. Say hello.</div>`}</div>
      <form class="composer" data-form="msgsend"><input id="msg-text" placeholder="Message # ${esc(info[1])}" autocomplete="off" maxlength="800">${isLeader() || ["RN", "LPN"].includes(S.session.role) ? `<label class="tiny urgent-t"><input type="checkbox" id="msg-urgent"> Urgent</label>` : ""}<button class="btn pri" type="submit">Send</button></form>
      <div class="faint tiny">Don't post resident names or health details in group channels. Use the chart for clinical information.</div>
      <div class="slash-chips">${can("tasks") ? `<button type="button" class="chip" data-act="slashfill" data-t="/task @">/task <span class="faint">turn it into a task with an owner</span></button>` : ""}${isDm(ch) ? "" : `<button type="button" class="chip" data-act="slashfill" data-t="/escalate ">/escalate <span class="faint">send it to the DON &amp; ADON Desk</span></button>`}<span class="faint tiny">Example: /task @Grace check the supply cart by 14:00</span></div>`;
  }
  return `<div class="page"><div class="page-head"><div><h1>Messages</h1><div class="sub">Facility communication in one place</div></div></div><div class="msgs">${side}<section class="panel ch-main">${main}</section></div></div>`;
}
function postModal() {
  openModal("New announcement", `<div class="stack"><label class="field"><span>Title</span><input id="po-t" maxlength="120"></label><label class="field"><span>Message</span><textarea id="po-b" rows="6" maxlength="3000" placeholder="What staff need to know, and what to do."></textarea></label>
    <div class="row-wrap"><label class="chk"><input type="checkbox" id="po-ack" checked> Require acknowledgment</label><label class="chk"><input type="checkbox" id="po-pin"> Pin to top</label><label class="chk"><input type="checkbox" id="po-urg"> Mark urgent</label></div></div>`,
    `<button class="btn" data-act="close">Cancel</button><button class="btn pri" data-act="postsave">Post announcement</button>`);
}

// ---------- DON & ADON desk ----------
const DESK_CATS = ["Clinical question", "Staffing", "Supplies or equipment", "Safety concern", "Schedule or time off", "Idea or suggestion", "Other"];
const deskItems = () => Object.entries(S.desk || {}).map(([id, d]) => ({ id, ...d })).filter(d => isLeader() || d.sid === S.session.sid).sort((a, b) => (a.status === "Resolved") - (b.status === "Resolved") || b.ts - a.ts);
function deskView() {
  const items = deskItems(), open = items.filter(d => d.status !== "Resolved");
  const card = d => `<article class="desk ${d.status === "Resolved" ? "res" : ""}"><header><span class="tag">${esc(d.cat)}</span>${d.pri === "High" ? sevChip(2, "High priority") : ""}<span class="chip ${d.status === "Resolved" ? "ok" : d.status === "In progress" ? "" : "attn"}">${esc(d.status)}</span><span class="faint tiny" style="margin-left:auto">${fmtDT(d.ts)}</span></header>
    <div class="small"><b>${d.anon && !isLeader() ? "You (sent anonymously)" : d.anon ? "Anonymous staff member" : esc(d.by)}</b></div><p class="small">${esc(d.text)}</p>
    ${(d.replies || []).map(r => `<div class="reply">${avatar(r.by, 26)}<div><div class="tiny"><b>${esc(r.by)}</b> <span class="faint">${fmtDT(r.ts)}</span></div><div class="small">${esc(r.text)}</div></div></div>`).join("")}
    <form class="composer sm" data-form="deskreply" data-id="${d.id}"><input id="dr-${d.id}" placeholder="${isLeader() ? "Reply to this request" : "Add a follow-up"}" maxlength="1500"><button class="btn sm pri" type="submit">Reply</button>${isLeader() ? `<select class="btn sm" data-act="deskstatus" data-id="${d.id}" aria-label="Status">${["Open", "In progress", "Resolved"].map(s => `<option ${d.status === s ? "selected" : ""}>${s}</option>`).join("")}</select>` : ""}</form></article>`;
  return `<div class="page"><div class="page-head"><div><h1>DON &amp; ADON Desk</h1><div class="sub">${isLeader() ? `${open.length} open request${open.length === 1 ? "" : "s"} from staff` : "A direct line to nursing leadership. Ask a question, raise a concern or share an idea."}</div></div></div>
    <div class="grid g2" style="align-items:start">
      <section class="panel"><div class="panel-h"><h2>${isLeader() ? "Request queue" : "My requests"}</h2></div><div class="panel-b stack">${items.map(card).join("") || `<div class="empty">No requests yet.</div>`}</div></section>
      ${isLeader() ? `<section class="panel"><div class="panel-h"><h2>At a glance</h2></div><div class="panel-b stack">${DESK_CATS.map(c => { const n = open.filter(d => d.cat === c).length; return n ? `<div class="row-between small"><span>${esc(c)}</span><b>${n}</b></div>` : ""; }).join("") || `<div class="muted small">Nothing open. Nice.</div>`}<div class="faint tiny">Safety concerns are reviewed the same day. Concerns about abuse or neglect follow the facility's reporting policy immediately.</div></div></section>` :
      `<section class="panel"><div class="panel-h"><h2>Send a request</h2></div><form class="panel-b stack" data-form="desknew">
        <label class="field"><span>Topic</span><select id="dk-cat">${DESK_CATS.map(c => `<option>${c}</option>`).join("")}</select></label>
        <label class="field"><span>Priority</span><select id="dk-pri"><option>Normal</option><option>High</option></select></label>
        <label class="field"><span>Your message</span><textarea id="dk-text" rows="5" maxlength="2000" placeholder="e.g. We're out of 4x4 gauze on Ruby Hall, and the supply room is locked."></textarea></label>
        <label class="chk"><input type="checkbox" id="dk-anon"> Send anonymously (leadership won't see your name)</label>
        <button class="btn pri" type="submit">Send to DON &amp; ADON</button>
        <div class="faint tiny">For emergencies, call the supervisor or follow the emergency process. Don't wait for a reply here.</div></form></section>`}
    </div></div>`;
}

// ---------- open shifts ----------
const SHIFT_T = { Day: "7a–3p", Evening: "3p–11p", Night: "11p–7a" };
const shiftsAll = () => Object.entries(S.shifts || {}).map(([id, s]) => ({ id, ...s })).filter(s => s.date >= todayKey()).sort((a, b) => a.date.localeCompare(b.date) || ["Day", "Evening", "Night"].indexOf(a.shift) - ["Day", "Evening", "Night"].indexOf(b.shift));
const canWork = s => isLeader() || roleGroup(S.session.role) === s.role || (s.role === "Nurse" && ["RN", "LPN"].includes(S.session.role));
function shiftsView() {
  const all = shiftsAll(), mine = all.filter(s => s.filledBy === S.session.sid), openS = all.filter(s => s.status !== "Filled");
  const tab = S.shTab || "open";
  const days = [...new Set(all.map(s => s.date))].slice(0, 14);
  const card = s => { const req = (s.requests || {})[S.session.sid]; const nreq = Object.keys(s.requests || {}).length;
    return `<article class="shift-c ${s.status === "Filled" ? "filled" : ""}"><div class="sc-date"><b>${new Date(s.date + "T12:00").toLocaleDateString([], { weekday: "short" })}</b><span>${new Date(s.date + "T12:00").toLocaleDateString([], { month: "short", day: "numeric" })}</span></div>
      <div class="grow"><div><b>${esc(s.shift)} · ${SHIFT_T[s.shift]}</b> · ${esc(s.role)} ${gemDot(halls().find(h => h.id === s.hall))}${esc(hallName(s.hall))}</div><div class="faint small">${s.bonus ? `<span class="chip ok">${esc(s.bonus)}</span> ` : ""}${s.note ? esc(s.note) : ""}${s.swapFrom ? ` · Swap offered by ${esc(staffName(s.swapFrom))}` : ""}</div>
      ${isLeader() && nreq && s.status !== "Filled" ? `<div class="reqs">${Object.entries(s.requests).map(([sid, r]) => `<span class="req-p">${avatar(staffName(sid), 22)} ${esc(staffName(sid))} <button class="btn sm pri" data-act="shapprove" data-id="${s.id}" data-sid="${sid}">Approve</button></span>`).join("")}</div>` : ""}</div>
      <div class="sc-act">${s.status === "Filled" ? `<span class="chip ok">Filled · ${esc(staffName(s.filledBy))}</span>` : req ? `<span class="chip">Requested</span><button class="btn sm" data-act="shwithdraw" data-id="${s.id}">Withdraw</button>` : canWork(s) && !isLeader() ? `<button class="btn sm pri" data-act="shrequest" data-id="${s.id}">Request shift</button>` : isLeader() ? `<span class="faint tiny">${nreq} request${nreq === 1 ? "" : "s"}</span>` : `<span class="faint tiny">For ${esc(s.role)}</span>`}</div></article>`; };
  const list = tab === "mine" ? mine : tab === "all" ? all : openS;
  return `<div class="page"><div class="page-head"><div><h1>Open Shifts</h1><div class="sub">Pick up extra shifts, offer a swap, and see coverage for the next two weeks</div></div><div class="actions">${isLeader() ? `<button class="btn pri" data-act="shnew">${I.plus} Post open shift</button>` : `<button class="btn" data-act="shswap">Offer one of my shifts</button>`}</div></div>
    <section class="panel"><div class="panel-h"><h2>Coverage, next 14 days</h2><div class="r faint tiny">Each cell is one shift. Filled cells are covered, amber cells are still open.</div></div><div class="panel-b cov">${days.map(d => { const ss = all.filter(s => s.date === d); return `<div class="cov-d"><span class="tiny">${new Date(d + "T12:00").toLocaleDateString([], { weekday: "narrow", day: "numeric" })}</span><div>${ss.map(s => `<i class="${s.status === "Filled" ? "f" : "o"}" title="${esc(s.shift + " " + s.role + " " + hallName(s.hall))}"></i>`).join("")}</div></div>`; }).join("") || `<span class="muted small">No posted shifts.</span>`}</div></section>
    <div class="seg" role="group">${[["open", `Open (${openS.length})`], ["mine", `My picked-up shifts (${mine.length})`], ["all", "All"]].map(([k, l]) => `<button aria-pressed="${tab === k}" data-act="shtab" data-k="${k}">${l}</button>`).join("")}</div>
    <section class="panel"><div class="stack panel-b" style="padding-top:12px">${list.map(card).join("") || `<div class="empty">${tab === "mine" ? "You haven't picked up any shifts yet." : "No open shifts right now."}</div>`}</div></section></div>`;
}
function shiftModal(swap) {
  const d0 = todayKey(Date.now() + DAY);
  openModal(swap ? "Offer one of my shifts" : "Post an open shift", `<div class="stack"><div class="fields2"><label class="field"><span>Date</span><input type="date" id="sh-date" value="${d0}" min="${todayKey()}"></label><label class="field"><span>Shift</span><select id="sh-shift">${Object.keys(SHIFT_T).map(s => `<option>${s}</option>`).join("")}</select></label>
    <label class="field"><span>Role</span><select id="sh-role">${swap ? `<option>${esc(roleGroup(S.session.role))}</option>` : ["Nurse", "Med Tech", "STNA"].map(r => `<option>${r}</option>`).join("")}</select></label><label class="field"><span>Hall</span><select id="sh-hall">${halls().map(h => `<option value="${h.id}" ${h.id === (S.session.hall || "") ? "selected" : ""}>${esc(h.name)}</option>`).join("")}</select></label></div>
    ${swap ? "" : `<label class="field"><span>Incentive <i class="faint">(optional)</i></span><input id="sh-bonus" placeholder="e.g. Shift bonus" maxlength="40"></label>`}<label class="field"><span>Note <i class="faint">(optional)</i></span><input id="sh-note" maxlength="140" placeholder="${swap ? "e.g. Family event, happy to swap for a weekend" : "e.g. Call-off coverage"}"></label>
    ${swap ? `<div class="faint small">Your DON or ADON approves whoever picks it up. You stay responsible for the shift until it's approved.</div>` : ""}</div>`,
    `<button class="btn" data-act="close">Cancel</button><button class="btn pri" data-act="shsave" data-swap="${swap ? 1 : ""}">${swap ? "Offer shift" : "Post shift"}</button>`);
}

// ---------- recognition ----------
const VALUES = [["Compassion", "💛"], ["Teamwork", "🤝"], ["Safety catch", "🛡️"], ["Above and beyond", "⭐"], ["Great teaching", "🎓"], ["Calm in a crisis", "🌊"]];
const kudosAll = () => Object.entries(S.kudos || {}).map(([id, k]) => ({ id, ...k })).sort((a, b) => b.ts - a.ts);
function kudosView() {
  const all = kudosAll(), month = all.filter(k => Date.now() - k.ts < 31 * DAY);
  const counts = {}; month.forEach(k => counts[k.to] = (counts[k.to] || 0) + 1 + Object.keys(k.cheers || {}).length * 0.25);
  const board = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const top = board[0];
  const mineN = all.filter(k => k.to === S.session.sid).length;
  return `<div class="page"><div class="page-head"><div><h1>Recognition</h1><div class="sub">Notice great work. Say it out loud.</div></div><div class="actions"><button class="btn pri" data-act="kudonew">${I.plus} Give kudos</button></div></div>
    <div class="grid kud-top">
      ${top ? `<section class="panel spot"><div class="panel-b"><div class="label">Spotlight this month</div><div class="spot-p">${avatar(staffName(top[0]), 56)}<div><h2>${esc(staffName(top[0]))}</h2><div class="muted small">${month.filter(k => k.to === top[0]).length} kudos from teammates</div></div></div><blockquote>${esc((month.find(k => k.to === top[0]) || {}).text || "")}</blockquote></div></section>` : ""}
      <section class="panel"><div class="panel-h"><h2>Most recognized, last 30 days</h2></div><ol class="board">${board.map(([sid, n], i) => `<li><span class="rank">${i + 1}</span>${avatar(staffName(sid), 28)}<span class="grow">${esc(staffName(sid))}</span><span class="faint small">${month.filter(k => k.to === sid).length} kudos</span></li>`).join("") || "<li class='muted small'>No kudos yet this month.</li>"}</ol><div class="panel-b faint tiny">You've received ${mineN} kudos in total.</div></section>
    </div>
    <div class="kudos">${all.map(k => { const v = VALUES.find(x => x[0] === k.value) || ["", "✨"]; const cheered = (k.cheers || {})[S.session.sid]; return `<article class="kudo"><div class="kv">${v[1]} ${esc(k.value)}</div><p>${esc(k.text)}</p><footer>${avatar(staffName(k.to), 26)}<div class="grow small"><b>${esc(staffName(k.to))}</b><div class="faint tiny">from ${esc(k.from)} · ${ago(k.ts)}</div></div><button class="btn sm ${cheered ? "on" : ""}" data-act="kudocheer" data-id="${k.id}" aria-pressed="${!!cheered}">👏 ${Object.keys(k.cheers || {}).length}</button></footer></article>`; }).join("") || `<div class="empty">Be the first to recognize a teammate.</div>`}</div></div>`;
}
function kudoModal() {
  openModal("Give kudos", `<div class="stack"><label class="field"><span>Who are you recognizing?</span><select id="ku-to">${staffList().filter(s => s.id !== S.session.sid).map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join("")}</select></label>
    <div class="field"><span>For</span><div class="vals">${VALUES.map(([v, e], i) => `<label><input type="radio" name="ku-v" value="${v}" ${i === 0 ? "checked" : ""}> ${e} ${v}</label>`).join("")}</div></div>
    <label class="field"><span>What did they do?</span><textarea id="ku-text" rows="4" maxlength="600" placeholder="Be specific: what happened and why it mattered."></textarea></label>
    ${S.sample ? `<button class="btn sm" data-act="kudoai" type="button">${I.spark} Help me say it</button>` : ""}<div class="faint tiny">Kudos are visible to all staff. Don't include resident names or health details.</div></div>`,
    `<button class="btn" data-act="close">Cancel</button><button class="btn pri" data-act="kudosave">Send kudos</button>`);
}

// ---------- training ----------
const COURSES = [
  ["c-infx", "Infection prevention and hand hygiene", 1, ["All"], ["Clean hands before and after every resident contact, and after removing gloves.", "Use enhanced barrier precautions for residents with wounds, devices or MDRO colonization.", "Clean shared equipment between residents with an approved disinfectant and its full contact time."], [["When should you perform hand hygiene?", ["Only when hands look dirty", "Before and after every resident contact", "Once per hour"], 1], ["Removing gloves means…", ["You can skip hand hygiene", "You still perform hand hygiene", "You should reuse them"], 1], ["Shared glucometers must be…", ["Disinfected between residents", "Wiped at end of shift", "Used only on one hall"], 0]]],
  ["c-abuse", "Abuse, neglect and exploitation: recognize and report", 1, ["All"], ["Every staff member is a mandated reporter.", "Report suspected abuse to the administrator immediately; serious bodily injury must reach the state agency within 2 hours.", "Protect the resident first, then report. Never investigate on your own."], [["Who must report suspected abuse?", ["Only nurses", "Every staff member", "Only the administrator"], 1], ["First priority when abuse is suspected?", ["Protect the resident", "Finish your tasks", "Call the family"], 0], ["Serious bodily injury must be reported to the state within…", ["2 hours", "24 hours", "5 days"], 0]]],
  ["c-dem", "Dementia care and responding to behaviors", 1, ["All"], ["Behavior is communication. Look for pain, hunger, toileting, noise or fear.", "Approach from the front, speak calmly, offer simple choices.", "If care is refused, re-approach later or try a different staff member."], [["A resident with dementia resists care. Best first step?", ["Insist and finish quickly", "Stop, look for a cause, re-approach later", "Restrain gently"], 1], ["Behavior in dementia is often…", ["Communication of an unmet need", "Deliberate defiance", "Always a medication side effect"], 0], ["Best way to approach?", ["From behind, quickly", "From the front, calmly, at eye level", "Without speaking"], 1]]],
  ["c-falls", "Falls prevention and post-fall huddles", 0.5, ["All"], ["Keep beds low, call lights and personal items in reach, and paths clear.", "After a fall: don't move the resident until a nurse assesses.", "Every fall gets a huddle to find the root cause and update the care plan."], [["After a fall, what happens first?", ["Get the resident up quickly", "Nurse assesses before moving", "Call the family"], 1], ["A post-fall huddle aims to…", ["Assign blame", "Find the cause and prevent the next fall", "Close the incident fast"], 1], ["Call light should be…", ["Within the resident's reach", "Clipped to the wall", "At the nurse station"], 0]]],
  ["c-skin", "Pressure injury prevention", 0.5, ["Nurse", "STNA"], ["Reposition at least every 2 hours, or as care-planned.", "Keep skin clean and dry; float heels.", "Report any new redness that doesn't fade when pressed."], [["Typical repositioning interval?", ["Every 2 hours or as care-planned", "Every 8 hours", "Only when asked"], 0], ["Redness that doesn't blanch should be…", ["Ignored", "Reported to the nurse", "Massaged"], 1], ["Heels should be…", ["Floated off the bed", "Tucked under a sheet", "Wrapped tightly"], 0]]],
  ["c-meds", "Medication safety and high-alert drugs", 1, ["Nurse", "Med Tech"], ["Check the five rights every time, and scan before you give.", "Insulin, anticoagulants and opioids need extra checks.", "Report every medication error, even without harm."], [["Insulin, anticoagulants and opioids are…", ["High-alert medications", "Over-the-counter", "Never used in LTC"], 0], ["A med error with no harm should be…", ["Reported", "Ignored", "Fixed quietly"], 0], ["When do you check the rights?", ["Every administration", "Once per shift", "Only for new orders"], 0]]],
  ["c-rights", "Resident rights and dignity", 0.5, ["All"], ["Knock, wait and introduce yourself.", "Residents may refuse care or medication. Respect it, document it, and notify the nurse.", "Protect privacy: close curtains and keep charts and screens covered."], [["A resident refuses a shower. You should…", ["Insist", "Respect it, document and tell the nurse", "Skip without telling anyone"], 1], ["Before entering a room…", ["Knock and wait", "Walk in quietly", "Call out from the hall"], 0], ["Privacy during care means…", ["Closing curtains and doors", "Leaving the door open", "Talking loudly"], 0]]],
  ["c-fire", "Emergency preparedness and fire safety", 0.5, ["All"], ["Remember RACE: Rescue, Alarm, Contain, Extinguish or evacuate.", "PASS for extinguishers: Pull, Aim, Squeeze, Sweep.", "Know your hall's evacuation route and where the emergency kit is."], [["RACE begins with…", ["Rescue", "Run", "Report"], 0], ["PASS stands for…", ["Pull, Aim, Squeeze, Sweep", "Push, Alarm, Stop, Spray", "Point, Act, Shout, Save"], 0], ["During a fire, close doors to…", ["Contain smoke and fire", "Lock residents in", "Keep noise down"], 0]]],
];
const myCourses = () => COURSES.filter(c => c[3].includes("All") || c[3].includes(roleGroup(S.session.role)) || isLeader());
const trainRec = (sid, cid) => (S.training || {})[`${sid}_${cid}`];
const trainValid = r => r && Date.now() - r.ts < 365 * DAY;
function trainingView() {
  const tab = S.trTab || "mine";
  const cs = myCourses(), done = cs.filter(c => trainValid(trainRec(S.session.sid, c[0]))).length, hrs = cs.filter(c => trainValid(trainRec(S.session.sid, c[0]))).reduce((s, c) => s + c[2], 0);
  const mine = `<section class="panel"><div class="panel-h" style="padding-block:16px"><div class="ring" style="--p:${cs.length ? Math.round(done / cs.length * 100) : 0}"><span>${done}/${cs.length}</span></div><div><h2>Annual in-services</h2><div class="muted small">${hrs} contact hour${hrs === 1 ? "" : "s"} earned this year. Each course takes about 5 minutes with a 3-question check.</div></div></div></section>
    <div class="courses">${cs.map(c => { const r = trainRec(S.session.sid, c[0]), ok = trainValid(r); return `<article class="course ${ok ? "done" : ""}"><div class="label">${c[2]} hr · ${esc(c[3].join(", "))}</div><h3>${esc(c[1])}</h3><div class="faint small">${ok ? `Completed ${fmtD(todayKey(r.ts))} · score ${r.score}/3` : r ? "Expired: retake this year" : "Not started"}</div><button class="btn sm ${ok ? "" : "pri"}" data-act="course" data-id="${c[0]}">${ok ? "Review" : "Start"}</button></article>`; }).join("")}</div>`;
  const team = isLeader() ? (() => { const st = staffList().filter(s => s.role !== "Administrator"); return `<section class="panel"><div class="panel-h"><h2>Team compliance</h2><div class="r faint tiny">Required courses completed in the last 12 months</div></div><div style="overflow-x:auto"><table class="tbl"><thead><tr><th>Staff</th><th>Role</th>${COURSES.map(c => `<th title="${esc(c[1])}">${esc(c[1].split(/[ ,:]/)[0])}</th>`).join("")}<th>Done</th></tr></thead><tbody>${st.map(s => { const req = COURSES.filter(c => c[3].includes("All") || c[3].includes(roleGroup(s.role))); const ok = req.filter(c => trainValid(trainRec(s.id, c[0]))).length; return `<tr><td>${esc(s.name)}</td><td class="faint">${esc(s.role)}</td>${COURSES.map(c => { const need = req.includes(c); const v = trainValid(trainRec(s.id, c[0])); return `<td class="cell ${!need ? "na" : v ? "y" : "n"}">${!need ? "—" : v ? "✓" : "•"}</td>`; }).join("")}<td><b>${Math.round(ok / req.length * 100)}%</b></td></tr>`; }).join("")}</tbody></table></div></section>`; })() : "";
  const learn = `<section class="panel"><div class="panel-h"><h2>Keep learning</h2></div><div class="panel-b links-grid"><a class="lk" href="#orientation">${I.grad}<b>New nurse orientation</b><span class="faint small">Checklist with sign-offs</span></a><a class="lk" href="#duties-nurse">${I.book}<b>RN / LPN duties</b><span class="faint small">Shift by shift</span></a><a class="lk" href="#duties-stna">${I.book}<b>STNA duties</b><span class="faint small">Care and reporting</span></a><a class="lk" href="#processes">${I.route}<b>Processes</b><span class="faint small">Admissions, falls, incidents</span></a><a class="lk" href="#hub">${I.bulb}<b>Policies and references</b><span class="faint small">Searchable hub</span></a></div></section>`;
  return `<div class="page"><div class="page-head"><div><h1>Training &amp; Development</h1><div class="sub">In-services, orientation and references in one place</div></div>${isLeader() ? `<div class="actions"><div class="seg">${[["mine", "My training"], ["team", "Team compliance"]].map(([k, l]) => `<button aria-pressed="${tab === k}" data-act="trtab" data-k="${k}">${l}</button>`).join("")}</div></div>` : ""}</div>${tab === "team" && isLeader() ? team : mine}${learn}</div>`;
}
function courseModal(cid) {
  const c = COURSES.find(x => x[0] === cid);
  openModal(c[1], `<div class="stack"><div class="note-box"><b>Key points</b><ul class="small" style="margin:6px 0 0;padding-left:18px">${c[4].map(t => `<li>${esc(t)}</li>`).join("")}</ul></div>
    <form id="q-f" class="stack">${c[5].map(([q, opts], i) => `<fieldset class="uda-q"><legend>${i + 1}. ${esc(q)}</legend><div class="uda-opts">${opts.map((o, j) => `<label><input type="radio" name="q${i}" value="${j}"> ${esc(o)}</label>`).join("")}</div></fieldset>`).join("")}</form><div id="q-res" class="small"></div>
    <div class="faint tiny">Demonstration course content. Your facility's approved education materials and policies take priority.</div></div>`,
    `<button class="btn" data-act="close">Close</button><button class="btn pri" data-act="coursesubmit" data-id="${cid}">Submit answers</button>`, true);
}

// ---------- quality (QAPI) ----------
function qMetrics() {
  const falls = S.events.filter(e => e.type === "incident" && e.data && e.data.kind === "Fall" && Date.now() - e.ts < 30 * DAY).length;
  const doses = Object.values(S.mar).filter(r => !r.prn), onTime = doses.filter(r => r.ts <= slotTs(r.slot, r.ts) + 60 * MIN).length;
  const skin = residents().filter(r => (r.treatments || []).some(t => /pressure|wound|ulcer/i.test(JSON.stringify(t)))).length;
  const prn = prnPending().length;
  let survey = 0; try { survey = complianceFindings().length; } catch {}
  const trainingPct = (() => { const st = staffList().filter(s => s.role !== "Administrator"); let n = 0, d = 0; st.forEach(s => COURSES.forEach(c => { if (c[3].includes("All") || c[3].includes(roleGroup(s.role))) { d++; if (trainValid(trainRec(s.id, c[0]))) n++; } })); return d ? Math.round(n / d * 100) : 0; })();
  return { falls, timely: doses.length ? Math.round(onTime / doses.length * 100) : null, skin, prn, survey, trainingPct };
}
const qapiAll = () => Object.entries(S.qapi || {}).map(([id, q]) => ({ id, ...q })).sort((a, b) => a.ts - b.ts);
function qualityView() {
  const M = qMetrics(), live = { falls: M.falls, timely: M.timely, skin: M.skin, training: M.trainingPct };
  const tile = (l, v, s, t = 0, href = "") => `<${href ? `a href="${href}"` : "div"} class="stat ${t ? "s" + t : ""}"><span class="label">${l}</span><span class="v">${v ?? "—"}${s ? ` <small>${s}</small>` : ""}</span></${href ? "a" : "div"}>`;
  return `<div class="page"><div class="page-head"><div><h1>Quality Improvement</h1><div class="sub">QAPI projects tracked against live numbers from the chart</div></div><div class="actions"><a class="btn" href="#survey">${I.clip} Survey Ready</a>${isLeader() ? `<button class="btn pri" data-act="qnew">${I.plus} New project</button>` : ""}</div></div>
    <div class="stats">${tile("Falls, 30 days", M.falls, "incidents", M.falls > 3 ? 2 : M.falls ? 1 : 0, "#incidents")}${tile("Doses on time today", M.timely == null ? "—" : M.timely + "%", "within window", M.timely != null && M.timely < 90 ? 1 : 0, "#analytics")}${tile("PRN follow-ups open", M.prn, "", M.prn ? 1 : 0, "#medpass")}${tile("Survey findings", M.survey, "open", M.survey ? 1 : 0, "#survey")}${tile("Training compliance", M.trainingPct + "%", "all staff", M.trainingPct < 80 ? 1 : 0, "#training")}</div>
    <div class="qapi">${qapiAll().map(q => { const cur = live[q.metric] ?? q.current; const span = q.baseline - q.goal; const prog = span ? Math.max(0, Math.min(100, Math.round((q.baseline - cur) / span * 100))) : 0;
      return `<article class="panel qp"><div class="panel-h"><h2>${esc(q.title)}</h2><div class="r"><span class="chip ${q.status === "On track" ? "ok" : "attn"}">${esc(q.status)}</span></div></div><div class="panel-b stack">
        <div class="small muted">${esc(q.aim)}</div>
        <div class="qbar"><div class="row-between tiny"><span>Baseline ${q.baseline}${q.unit}</span><b>Now ${cur}${q.unit}</b><span>Goal ${q.goal}${q.unit}</span></div><div class="bar"><i style="width:${prog}%"></i></div></div>
        <div class="small"><b>Owner:</b> ${esc(q.owner)} · <b>Review:</b> ${fmtD(q.review)}</div>
        <div><b class="small">Actions</b><ul class="checks">${(q.actions || []).map((a, i) => `<li class="${a.done ? "done" : ""}"><button class="checkbtn ${a.done ? "on" : ""}" data-act="qact" data-id="${q.id}" data-i="${i}" ${isLeader() ? "" : "disabled"} aria-pressed="${!!a.done}">${a.done ? I.tick : ""}</button><div class="grow small">${esc(a.text)}</div></li>`).join("")}</ul></div>
        ${(q.updates || []).slice(-2).map(u => `<div class="reply">${avatar(u.by, 24)}<div class="small"><b>${esc(u.by)}</b> <span class="faint tiny">${fmtD(todayKey(u.ts))}</span><div>${esc(u.text)}</div></div></div>`).join("")}
        ${isLeader() ? `<form class="composer sm" data-form="qupdate" data-id="${q.id}"><input id="qu-${q.id}" placeholder="Add a progress update" maxlength="500"><button class="btn sm" type="submit">Add</button></form>` : ""}</div></article>`; }).join("") || `<div class="empty">No QAPI projects yet.</div>`}</div></div>`;
}

// ---------- assessments workspace ----------
function udasView() {
  const hall = S.udaHall || myHall(), f = S.udaF || "due"; const all = udaList(hall);
  const rows = all.filter(x => f === "all" || (f === "due" ? ["overdue", "today", "soon"].includes(x.st) : x.st === f));
  return `<div class="page"><div class="page-head"><div><h1>Assessments (UDAs)</h1><div class="sub">Due dates, what each one is for, and what the chart already says</div></div><div class="actions"><div class="seg">${halls().map(h => `<button aria-pressed="${h.id === hall}" data-act="udahall" data-hall="${h.id}">${esc(h.name.replace(" Hall", ""))}</button>`).join("")}</div></div></div>
    <div class="seg">${[["due", "Due soon"], ["overdue", "Overdue"], ["done", "Done today"], ["all", "All"]].map(([k, l]) => `<button aria-pressed="${f === k}" data-act="udaf" data-k="${k}">${l} (${k === "all" ? all.length : k === "due" ? all.filter(x => ["overdue", "today", "soon"].includes(x.st)).length : all.filter(x => x.st === k).length})</button>`).join("")}</div>
    <section class="panel"><ul class="list">${rows.map(x => `<li><span class="sevdot t${x.st === "overdue" ? 2 : x.st === "today" ? 1 : 0}"></span><div class="grow"><div><b>${esc(x.u.name)}</b> · ${esc(rname(x.r))} ${esc(rloc(x.r))}</div><div class="faint small">${esc(x.u.why)}</div><div class="tiny ${x.st === "overdue" ? "t-urg" : "faint"}">${x.st === "done" ? `Completed today · ${esc(x.rec.band)} (${x.rec.score})` : x.st === "overdue" ? "Overdue since " + fmtD(todayKey(x.due)) : x.st === "today" ? "Due today" : "Due " + fmtD(todayKey(x.due))}${x.rec && x.st !== "done" ? ` · last: ${esc(x.rec.band)}` : ""}</div></div><button class="btn sm ${x.st === "overdue" || x.st === "today" ? "pri" : ""}" data-act="udaopen" data-rid="${x.r.id}" data-type="${x.type}">${x.st === "done" ? "Redo" : "Open"}</button></li>`).join("") || `<li class="muted small">Nothing in this view.</li>`}</ul></section></div>`;
}

// ---------- my performance ----------
function performanceView() {
  if (!S.styleNotes) { try { S.styleNotes = JSON.parse(localStorage.getItem("nos_style") || "{}"); } catch { S.styleNotes = {}; } }
  const rv = myReviews(), m = shiftModel(), cur = shiftReview(m);
  const pts = rv.slice(0, 10).reverse(); const W = 520, Hh = 140, max = 100;
  const x = i => 30 + i * ((W - 50) / Math.max(1, pts.length - 1)), y = v => Hh - 20 - v / max * (Hh - 40);
  const spark = pts.length >= 2 ? `<svg viewBox="0 0 ${W} ${Hh}" class="perf-chart" role="img" aria-label="Organization score by shift"><g class="grid">${[50, 75, 100].map(v => `<line x1="30" x2="${W - 20}" y1="${y(v)}" y2="${y(v)}"/><text x="4" y="${y(v) + 4}">${v}</text>`).join("")}</g><polyline points="${pts.map((p, i) => `${x(i)},${y(p.score)}`).join(" ")}" class="ln"/>${pts.map((p, i) => `<circle cx="${x(i)}" cy="${y(p.score)}" r="${i === pts.length - 1 ? 5 : 3.5}" class="pt"><title>${fmtD(todayKey(p.ts))}: ${p.score}</title></circle><text x="${x(i)}" y="${Hh - 4}" text-anchor="middle" class="xl">${new Date(p.ts).toLocaleDateString([], { month: "numeric", day: "numeric" })}</text>`).join("")}</svg>` : `<div class="muted small">Save a few shift reviews to see your trend.</div>`;
  const notes = (S.styleNotes || {})[S.session.sid] || [];
  const ins = workingStyle(rv);
  return `<div class="page"><div class="page-head"><div><h1>My Performance</h1><div class="sub">Coaching from your own shift history. Private to you.</div></div><div class="actions"><a class="btn pri" href="#myshift">Today's live review</a></div></div>
    <div class="grid g2" style="align-items:start">
      ${panel("Organization score by shift", `<div class="panel-b">${spark}<div class="faint tiny">Includes credit for urgent resident care. Today so far: ${cur.score}.</div></div>`)}
      ${panel("Your working style", `<ul class="list">${ins.map((t, i) => `<li><span class="sevdot t0"></span><div class="grow small">${esc(t)}</div><button class="btn sm" data-act="stylefix" data-i="${i}">Not right?</button></li>`).join("")}${notes.map(n => `<li><span class="sevdot"></span><div class="grow small"><b>Your correction:</b> ${esc(n)}</div></li>`).join("")}</ul><div class="panel-b faint tiny">Based only on shifts you saved. Tell me when something's wrong and I'll take it into account.</div>`)}
    </div>
    ${growthPanels()}
    ${panel("Today by area", shiftDimBars(cur.dims), `<span class="faint tiny">${esc(shiftNow().name)} shift so far · ${esc(hallName(myHall()))}</span>`)}
    ${panel("Saved shift reviews", `<ul class="list">${rv.map(r => `<li><div class="ring" style="--p:${r.score};width:46px;height:46px"><span style="width:34px;height:34px;font-size:.75rem">${r.score}</span></div><div class="grow small"><b>${new Date(r.ts).toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" })} · ${esc(r.shift)} shift · ${esc(hallName(r.hall))}</b><div class="faint">${(r.dims || []).map(d => `${d[0]} ${d[1]}%`).join(" · ")}</div>${r.tip ? `<div class="muted">Next-shift tip: ${esc(r.tip)}</div>` : ""}</div></li>`).join("") || `<li class="muted small">No saved reviews yet. Save one from the Command Center at the end of your shift.</li>`}</ul>`)}
  </div>`;
}
function workingStyle(rv) {
  if (rv.length < 3) return [`Save ${3 - rv.length} more shift review${3 - rv.length === 1 ? "" : "s"} and I'll start pointing out patterns.`];
  const avg = k => { const v = rv.slice(0, 8).map(r => ((r.dims || []).find(d => d[0] === k) || [])[1]).filter(v => v != null); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null; };
  const out = [], dims = ["Medications documented", "Given within the window", "Tasks and treatments", "Assessments", "Check-off", "Handoff"].map(k => [k, avg(k)]).filter(d => d[1] != null).sort((a, b) => a[1] - b[1]);
  out.push(`Your strongest area is ${dims[dims.length - 1][0].toLowerCase()} (${dims[dims.length - 1][1]}% on average).`);
  out.push(`${dims[0][0]} slips most often (${dims[0][1]}%). I'll remind you about it earlier in the shift.`);
  const trend = rv[0].score - rv[Math.min(rv.length - 1, 3)].score; out.push(trend > 2 ? `Your score is up ${trend} points over your last few shifts.` : trend < -2 ? `Your score dipped ${-trend} points recently. Busy assignments count. Check whether acuity was higher.` : "Your scores are steady shift to shift.");
  const busy = rv.filter(r => (r.busiest || "").length).map(r => r.busiest); if (busy.length) out.push(`Your busiest stretch is usually ${busy[0]}. Review high-priority residents before it starts.`);
  return out;
}

// ---------- facility pulse on the Command Center ----------
function demoOutdated() { try { const sd = seedData(); const want = sd.config.facility.halls.map(h => h.name).join(), have = halls().map(h => h.name).join(); return want !== have || !Object.keys(S.posts || {}).length && false || staleDays() >= 2 || !Object.values(S.staff).some(x => x.demo === false); } catch { return false; } }
function demoBanner() {
  return demoOutdated() ? `<div class="banner-up"><div><b>New demo data is ready.</b> <span class="muted small">${S.session.role === "DON" ? "Reload the fictional facility so the halls, staff and dates match this version." : "Only the Director of Nursing account can reload the fictional facility. Switch to it, then choose Update demo data."}</span></div>${S.session.role === "DON" ? `<button class="btn pri sm" data-act="refreshdemo">Update demo data</button>` : S.staff.don && S.staff.don.demo ? `<button class="btn pri sm" data-act="switchrole" data-sid="don">Switch to the DON account</button>` : ""}</div>` : "";
}
function nosPulse(m) {
  const upd = demoBanner();
  const hs = halls().map(h => { const rs = residents(h.id), al = new Set(allAlerts(h.id).filter(a => a.tier >= 2).map(a => a.rid)).size; const onShift = staffList().filter(s => s.hall === h.id && s.role !== "Administrator").length; return `<a class="pulse-h" href="#hall-${h.id}" style="--c:${esc(h.color)}"><span class="tiny faint">${esc(h.name)}</span><b>${rs.length}</b><span class="tiny ${al ? "t-urg" : "faint"}">${al ? al + " need attention" : "Stable"} · ${onShift} staff</span></a>`; }).join("");
  const ann = needsAck(), latest = postsSorted()[0], openS = shiftsAll().filter(s => s.status !== "Filled" && canWork(s)), desk = isLeader() ? deskItems().filter(d => d.status !== "Resolved").length : deskItems().filter(d => (d.replies || []).length && d.status !== "Resolved").length;
  const kud = kudosAll().filter(k => k.to === S.session.sid && Date.now() - k.ts < 7 * DAY);
  return `${upd}<section class="pulse"><div class="pulse-halls">${hs}</div><div class="pulse-cards">
    <a class="pc ${ann.length ? "hot" : ""}" href="#messages" data-act="msgch" data-ch="announce"><span class="tiny faint">📣 Announcements</span><b>${ann.length ? `${ann.length} need your acknowledgment` : "All caught up"}</b><span class="tiny faint">${latest ? esc(latest.title) : "No announcements"}</span></a>
    <a class="pc" href="#messages"><span class="tiny faint">💬 Messages</span><b>${msgUnreadTotal() - ann.length} unread</b><span class="tiny faint">Across your channels</span></a>
    <a class="pc" href="#shifts"><span class="tiny faint">📅 Open shifts</span><b>${openS.length} you can pick up</b><span class="tiny faint">${openS[0] ? `Next: ${new Date(openS[0].date + "T12:00").toLocaleDateString([], { weekday: "short" })} ${openS[0].shift}${openS[0].bonus ? " · " + esc(openS[0].bonus) : ""}` : "Nothing open"}</span></a>
    <a class="pc" href="#desk"><span class="tiny faint">🩺 DON &amp; ADON Desk</span><b>${isLeader() ? `${desk} open request${desk === 1 ? "" : "s"}` : desk ? `${desk} repl${desk === 1 ? "y" : "ies"} for you` : "Ask leadership"}</b><span class="tiny faint">${isLeader() ? "From your staff" : "Questions, concerns, ideas"}</span></a>
    ${kud.length ? `<a class="pc kud" href="#kudos"><span class="tiny faint">👏 Recognition</span><b>${kud.length} new kudos for you</b><span class="tiny faint">“${esc(kud[0].text.slice(0, 60))}…”</span></a>` : ""}
  </div></section>`;
}

// ---------- demo data for the facility modules ----------
function nosDemoDocs(SM = S.staff) {
  const now = Date.now(), D = DAY, st = Object.entries(SM).map(([id, s]) => ({ id, ...s })), nm = id => (SM[id] || {}).name || id;
  const out = { posts: {}, msgs: {}, desk: {}, shifts: {}, kudos: {}, training: {}, qapi: {}, shiftreviews: {}, timeoff: {}, calendar: {} };
  const P = (id, t, b, by, role, ago, o = {}) => out.posts[id] = { title: t, body: b, by: nm(by), role, ts: now - ago, acks: {}, ...o };
  P("p1", "New hypoglycemia protocol starts Monday", "The updated low blood sugar protocol is in the Knowledge Hub under **Rule of 15**.\n- Recheck BG 15 minutes after treatment, every time\n- Notify the provider for any BG under 54\n- Document the recheck in the same note", "don", "Director of Nursing", 2 * H, { ack: true, pinned: true, pri: "urgent" });
  P("p2", "State survey window is open", "We're in our annual survey window. Keep the Survey Ready page green:\n- Sign every note before you leave\n- Care plans updated within 7 days of any change\n- Med pass on time and observed", "admin", "Administrator", 26 * H, { ack: true });
  P("p3", "Thank you, night shift", "Huge thanks to the night team for the calm response to Tuesday's power flicker. Generator checks went perfectly.", "adon", "ADON", 3 * D, {});
  P("p4", "Flu and COVID vaccine clinic Thursday", "Staff vaccine clinic in the training room, 10 a.m. to 2 p.m. Bring your badge.", "adon", "ADON", 4 * D, {});
  out.posts.p3.acks = {}; ["rn", "lpn", "s-aisha", "s-marcus", "s-paul"].forEach(s => out.posts.p2.acks[s] = now - 20 * H);
  const msg = (ch, by, text, ago, o = {}) => out.msgs[uid("m")] = { ch, sid: by, by: nm(by), text, ts: now - ago, ...o };
  msg("all-staff", "admin", "Parking lot B is being repaved Friday. Please use lot A.", 30 * H);
  msg("all-staff", "s-ruth", "Potluck in the break room at 2. Everyone welcome!", 5 * H);
  msg("all-staff", "s-paul", "Lost and found: blue stethoscope left at the Sapphire station.", 3 * H);
  msg("nursing", "don", "Reminder: narcotic counts must be done with both nurses present. No pre-signing.", 20 * H, { urgent: true });
  msg("nursing", "lpn", "Pharmacy delivery is running late today. ETA 2 p.m.", 4 * H);
  msg("nursing", "s-devon", "Thanks. I'll hold the 2 p.m. antibiotic until it arrives and let the provider know.", 3.8 * H);
  msg("hall-100", "rn", "Room 102 call light is sticking. Maintenance ticket is in.", 6 * H);
  msg("hall-100", "s-marcus", "Got it, I'll check that room every 30 minutes until it's fixed.", 5.7 * H);
  msg("hall-400", "s-aisha", "Therapy is taking 407 to the gym at 1. Lunch tray can wait.", 2 * H);
  msg("hall-200", "s-lena", "Music group at 3 helped a lot with afternoon exit-seeking yesterday.", 22 * H);
  msg("hall-400", "medtech", "Sapphire cart is restocked and counted.", 1.5 * H);
  out.desk.d1 = { cat: "Supplies or equipment", pri: "Normal", text: "We keep running out of 4x4 gauze on Ruby Hall by mid-shift. Could we raise the par level?", sid: "rn", by: nm("rn"), ts: now - 26 * H, status: "In progress", replies: [{ by: nm("adon"), text: "Good catch. I've asked central supply to raise the par from 2 boxes to 4. Should start tomorrow.", ts: now - 22 * H }] };
  out.desk.d2 = { cat: "Clinical question", pri: "Normal", text: "Can we get a refresher on the new wound vac? Two of us haven't used this model.", sid: "lpn", by: nm("lpn"), ts: now - 5 * H, status: "Open", replies: [] };
  out.desk.d3 = { cat: "Staffing", pri: "High", text: "Evening shift on Diamond is down one STNA tonight after a call-off.", sid: "s-aisha", by: nm("s-aisha"), ts: now - 2 * H, status: "Open", replies: [] };
  out.desk.d4 = { cat: "Idea or suggestion", pri: "Normal", text: "Could we post the shower schedule at each nurse station? It would save a lot of searching.", sid: "medtech", by: nm("medtech"), ts: now - 3 * D, status: "Resolved", replies: [{ by: nm("don"), text: "Love it. Posted on all four halls as of today. Thank you!", ts: now - 2 * D }] };
  const day = n => todayKey(now + n * D);
  const sh = (n, shift, role, hall, o = {}) => out.shifts[uid("s")] = { date: day(n), shift, role, hall, status: "Open", requests: {}, postedBy: nm("adon"), ts: now - D, ...o };
  sh(0, "Evening", "STNA", "200", { bonus: "Shift bonus", note: "Call-off coverage" }); sh(1, "Night", "Nurse", "100", { bonus: "Shift bonus" }); sh(1, "Day", "Med Tech", "400", { status: "Filled", filledBy: "s-keisha" });
  sh(2, "Evening", "Nurse", "300", { requests: { "s-omar": { ts: now - 3 * H } } }); sh(3, "Day", "STNA", "300", {}); sh(4, "Night", "STNA", "100", { status: "Filled", filledBy: "s-ruth" });
  sh(5, "Day", "Nurse", "200", { note: "Weekend", requests: { "lpn2": { ts: now - 6 * H } } }); sh(6, "Evening", "Med Tech", "100", { swapFrom: "medtech", note: "Family event, will swap for a weekend" }); sh(8, "Night", "Nurse", "400", { bonus: "Shift bonus" }); sh(10, "Day", "STNA", "200", {}); sh(12, "Evening", "Nurse", "100", { status: "Filled", filledBy: "s-paul" });
  const K = (to, from, value, text, ago, cheers = []) => out.kudos[uid("k")] = { to, from: nm(from), value, text, ts: now - ago, cheers: Object.fromEntries(cheers.map(c => [c, now - ago / 2])) };
  K("rn", "don", "Safety catch", "Grace caught an allergy conflict on a new antibiotic order before the first dose. Textbook.", 20 * H, ["adon", "lpn", "s-paul"]);
  K("s-marcus", "rn", "Teamwork", "Marcus covered two extra rooms during the 8 a.m. pass without being asked so we stayed on time.", 2 * D, ["lpn", "s-ruth"]);
  K("s-lena", "lpn2", "Compassion", "Lena sat with a resident who was scared after a bad dream until she fell back asleep.", 3 * D, ["don", "s-omar", "s-hannah"]);
  K("lpn", "s-aisha", "Great teaching", "Tasha walked me through the new wound vac step by step. I feel confident now.", 4 * D, ["rn"]);
  K("medtech", "adon", "Above and beyond", "Corinne reorganized the Sapphire med cart and cut our pass time by 10 minutes.", 6 * D, ["don", "s-devon"]);
  K("rn", "s-marcus", "Calm in a crisis", "Grace stayed calm and clear during the rapid response on Ruby. Everyone knew their role.", 9 * D, ["s-paul"]);
  st.forEach(s => COURSES.forEach((c, i) => { const req = c[3].includes("All") || c[3].includes(roleGroup(s.role)); if (!req || s.role === "Administrator") return; const h = hashN(s.id + c[0]); if (h % 10 < 7) out.training[`${s.id}_${c[0]}`] = { score: 2 + (h % 2), ts: now - (h % 300) * D, by: s.name }; }));
  ["c-infx", "c-abuse", "c-meds"].forEach(c => out.training[`rn_${c}`] = { score: 3, ts: now - 40 * D, by: nm("rn") });
  out.qapi.q1 = { title: "Reduce falls with injury", aim: "Cut falls in half on Ruby and Emerald by adding post-fall huddles and hourly rounding at peak times.", metric: "falls", unit: "", baseline: 8, goal: 4, current: 5, owner: nm("adon"), status: "On track", review: day(21), ts: now - 60 * D, actions: [{ text: "Post-fall huddle within 1 hour of every fall", done: true }, { text: "Hourly rounding 2–6 p.m. on Emerald Hall", done: true }, { text: "Low beds and floor mats for all high-risk residents", done: false }], updates: [{ by: nm("adon"), text: "Two fewer falls this month. Huddles are happening within the hour.", ts: now - 7 * D }] };
  out.qapi.q2 = { title: "On-time medication administration", aim: "Give 95% of scheduled doses within their window using the Pass Planner and barcode scanning.", metric: "timely", unit: "%", baseline: 78, goal: 95, current: 88, owner: nm("don"), status: "Needs attention", review: day(14), ts: now - 45 * D, actions: [{ text: "Pass Planner training for every nurse and med tech", done: true }, { text: "Start the 8 a.m. pass at 7:45 on Ruby and Diamond", done: false }, { text: "Weekly timeliness report at stand-up", done: false }], updates: [] };
  out.qapi.q3 = { title: "Annual training compliance", aim: "Every staff member completes required in-services before the survey window.", metric: "training", unit: "%", baseline: 52, goal: 100, current: 70, owner: nm("admin"), status: "On track", review: day(30), ts: now - 30 * D, actions: [{ text: "Add courses to Facet Care for phone access", done: true }, { text: "Protected 20 minutes per shift for training", done: false }], updates: [] };
  [[1, 74, "8–10 a.m."], [2, 79, "8–10 a.m."], [4, 83, "8–10 a.m."], [5, 81, "12–2 p.m."], [7, 88, "8–10 a.m."]].forEach(([n, sc, busy]) => { out.shiftreviews[`rn_${todayKey(now - n * D)}_Day`] = { sid: "rn", ts: now - n * D, hall: "100", shift: "Day", score: sc, busiest: busy, dims: [["Medications documented", Math.min(100, sc + 12)], ["Given within the window", sc + 4], ["Tasks and treatments", sc - 2], ["Assessments", sc - 18], ["Check-off", Math.min(100, sc + 10)], ["Handoff", 100]].map(([k, v]) => [k, Math.max(0, Math.min(100, v)), ""]), tip: sc < 80 ? "Open the Assessments card in your first 30 minutes." : "Keep checking the Command Center after each pass." }; });
  const TO = (id, sid, a, b, kind, shift, status, o = {}) => { if (SM[sid]) out.timeoff[id] = { sid, by: nm(sid), role: SM[sid].role, hall: SM[sid].hall || null, from: todayKey(now + a * D), to: todayKey(now + b * D), kind, shift, note: "", status, ts: now - D, ...o }; };
  TO("to1", "cna", 3, 4, "Paid time off", "Day", "Requested"); TO("to2", "lpn", 6, 6, "Training or class", "Day", "Requested", { note: "Wound care class" }); TO("to3", "medtech", 1, 2, "Paid time off", "Evening", "Approved", { decidedBy: nm("adon"), decidedAt: now - 6 * H });
  const ws = weekStart(0), cd = n => todayKey(ws + n * D); let ci = 0;
  const CE = (sid, n, a, b, kind, title, o = {}) => { if (SM[sid]) out.calendar["c" + (++ci)] = { sid, by: nm(sid), date: cd(n), start: a, end: b, kind, title, ts: now, ...o }; };
  [0, 1, 2, 3, 4].forEach(n => CE("don", n, "07:00", "07:30", "huddle", "Morning huddle", { with: ["adon"], where: "Nurses' station" }));
  CE("don", 0, "10:00", "11:00", "meet", "Falls review", { with: ["adon"] }); CE("don", 1, "14:00", "16:00", "focus", "Care plan audits"); CE("don", 2, "09:00", "10:30", "floor", "Rounds on two halls"); CE("don", 3, "12:30", "14:00", "meet", "QAPI committee", { with: ["adon", "admin"] });
  CE("adon", 1, "09:00", "11:00", "floor", "Wound rounds"); CE("adon", 2, "10:00", "12:00", "focus", "Schedule build"); CE("admin", 0, "09:00", "10:00", "meet", "Census and referrals"); CE("admin", 2, "14:00", "15:00", "floor", "Fire-safety walk"); CE("admin", 4, "10:00", "11:30", "ext", "Board meeting");
  // floor staff keep their own events on My Schedule
  CE("lpn", 1, "07:15", "07:30", "huddle", "Team huddle", { where: "Nurses' station" }); CE("lpn", 2, "13:00", "13:45", "meet", "Care plan review", { where: "Conference room" }); CE("lpn", 4, "11:00", "11:30", "ext", "Provider visit · rounds");
  CE("rn", 1, "07:15", "07:30", "huddle", "Team huddle", { where: "Nurses' station" }); CE("rn", 3, "13:30", "14:30", "meet", "Skills fair · wound care", { where: "Training room" });
  CE("cna", 2, "14:00", "14:30", "meet", "Safe transfers refresher", { where: "Training room" }); CE("lpn2", 3, "10:00", "10:30", "meet", "Memory care team meeting"); CE("medtech", 2, "07:15", "07:30", "huddle", "Team huddle");
  return out;
}
async function nosSeed(force, SM) {
  if (!S.db) return;
  const docs = nosDemoDocs(SM || S.staff);
  for (const [col, items] of Object.entries(docs)) {
    if (!force) { const snap = await S.db.collection(col).limit(1).get(); if (snap.docs.length) continue; }
    else { const snap = await S.db.collection(col).get(); for (const d of snap.docs) await S.db.doc(col + "/" + d.id).delete(); }
    for (const [id, d] of Object.entries(items)) await S.db.doc(col + "/" + id).set(d);
  }
}
async function loadDemoFacility(btn) {
  const seed = seedData(); if (!seed || !S.db) return toast("Demo data isn't available in this view.", true);
  if (btn) { btn.disabled = true; btn.innerHTML = '<span class="spin"></span> Loading the demo facility…'; }
  try { const data = rebaseSeed(seed); for (const c of ["config", "staff", "residents", "tasks", "events", "mar"]) for (const [id, doc] of Object.entries(data[c] || {})) await S.db.doc(c + "/" + id).set(doc);
    await S.db.doc("config/facility").update({ seededAt: Date.now() }); await nosSeed(false, data.staff); toast("Demo facility loaded"); }
  catch (e) { console.warn(e); toast("Loading didn't finish. Try again.", true); if (btn) { btn.disabled = false; btn.textContent = "Load the demo facility"; } }
}

// ======================================================================
// Role-based experience: each job sees the work that belongs to it.
// DON/ADON → facility leadership · Administrator → operations
// RN → charge nurse (assess, plan, supervise) · LPN → hall nurse
// Med Tech → med cart · STNA → direct care · Therapy → rehab caseload
// ======================================================================
const roleKind = () => { const r = S.session && S.session.role; return r === "DON" || r === "ADON" ? "leader" : r === "Administrator" ? "admin" : r === "RN" ? "rn" : r === "LPN" ? "lpn" : r === "Med Tech" ? "medtech" : r === "CNA" ? "stna" : "therapy"; };
const ROLE_INFO = {
  leader: ["Nursing leadership", "Facility-wide clinical risk, staffing, survey readiness and your team."],
  admin: ["Administrator", "Census, staffing, compliance and operations. No resident charting."],
  rn: ["Charge nurse · RN", "Assess, plan and supervise: changes in condition, admissions, care plans and your hall team."],
  lpn: ["Hall nurse · LPN", "Your residents, med pass, treatments, assessments and notes. Escalate to the RN for assessment and care-plan changes."],
  medtech: ["Medication technician", "Your med cart: passes, vitals before meds, PRN follow-up. Report changes to your nurse."],
  stna: ["STNA · direct care", "ADLs, turning, showers, vitals and safety rounds. Report anything new to your nurse right away."],
  therapy: ["Therapy", "Your rehab caseload, therapy notes and communication with nursing."],
};
// Menu each role sees (route ids). Leaders and RNs see everything their permissions allow.
const ROLE_NAV = {
  admin: ["safeguards", "scenarios", "dashboard", "floorplan", "brief", "availability", "calendar", "standup", "messages", "desk", "shifts", "kudos", "quality", "survey", "analytics", "training", "hub", "processes", "orientation", "admin", "myshift"],
  lpn: null,
  medtech: ["copilot", "safeguards", "scenarios", "myshift", "myday", "schedule", "floorplan", "availability", "planner", "medpass", "checkoff", "tasks", "monitor", "docs", "templates", "ask", "messages", "desk", "shifts", "kudos", "training", "performance", "hub", "processes", "duties-nurse", "orientation"],
  stna: ["copilot", "safeguards", "scenarios", "myshift", "myday", "schedule", "floorplan", "availability", "checkoff", "tasks", "monitor", "ask", "messages", "desk", "shifts", "kudos", "training", "performance", "hub", "processes", "duties-stna", "orientation"],
  therapy: ["copilot", "safeguards", "scenarios", "myshift", "myday", "schedule", "floorplan", "availability", "docs", "templates", "tasks", "ask", "messages", "desk", "shifts", "kudos", "training", "hub", "processes", "orientation"],
};
const navAllowed = id => { const k = roleKind(), list = ROLE_NAV[k]; if (id.startsWith("hall-")) return k !== "admin" || true; if (!list) return id !== "quality" || k !== "lpn" ? true : true; return list.includes(id); };

// Role-specific check-off lists
function coStart() { const k = roleKind();
  if (k === "stna") return [["aide-report", "Got report from the off-going aide"], ["aide-assign", "Checked my assignment sheet and care cards"], ["aide-supplies", "Linens, briefs and gloves stocked"], ["aide-lift", "Lift batteries charged and slings checked"]];
  if (k === "medtech") return [["narc-in", "Narcotic count with the off-going med tech or nurse"], ["cart", "Med cart stocked, clean and locked"], ["gluco", "Glucometer control check"], ["mt-changes", "Reviewed medication changes with my nurse"]];
  if (k === "therapy") return [["th-caseload", "Reviewed today's caseload and precautions"], ["th-nursing", "Checked in with nursing about changes overnight"]];
  if (k === "rn") return [...CO_START, ["rn-team", "Huddled with my LPNs, med techs and STNAs on assignments"]];
  return CO_START; }
function coEnd() { const k = roleKind();
  if (k === "stna") return [["aide-adl", "ADL, meals and intake charted"], ["aide-rooms", "Beds low, call lights in reach, rooms tidy"], ["aide-handoff", "Gave report to the oncoming aide"]];
  if (k === "medtech") return [["narc-out", "Narcotic count with the oncoming shift"], ["prn", "PRN effectiveness documented", "auto"], ["mt-report", "Reported held or refused meds to my nurse"]];
  if (k === "therapy") return [["th-notes", "Treatment notes signed"], ["th-handoff", "Updated nursing on transfers and precautions"]];
  if (k === "rn") return [...CO_END, ["rn-review", "Reviewed my team's charting and open items"]];
  return CO_END; }

// ---------- shared hero for role views ----------
function roleHero(title, sub, rightHtml) {
  return `<section class="ms-hero"><div class="ms-greet"><div class="faint small">${new Date().toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" })} · ${esc(shiftNow().name)} shift</div><h1>${greetWord()}, ${esc(firstName())}</h1><div class="role-chip">${esc(title)} <span>· ${esc(sub)}</span></div></div>${rightHtml || ""}</section>`;
}
function roleStrip() { const [t, d] = ROLE_INFO[roleKind()]; return `<div class="role-strip"><b>Your view: ${esc(t)}</b><span class="muted small">${esc(d)}</span></div>`; }

// ---------- DON / ADON ----------
function leaderModel() {
  const hs = halls().map(h => { const rs = residents(h.id), al = allAlerts(h.id); const T = passTimes().filter(T => slotTs(T) <= Date.now()); let due = 0, doc = 0, late = 0; T.forEach(t => passItems(h.id, t).forEach(i => { due++; if (i.rec) doc++; else if (i.st === "Overdue") late++; }));
    const tasksOver = tasksList(h.id).filter(t => taskState(t) === "overdue").length; const nurse = staffList().filter(s => s.hall === h.id && ["RN", "LPN"].includes(s.role)).map(s => s.name.replace(/,.*/, ""));
    return { h, census: rs.length, crit: new Set(al.filter(a => a.tier >= 3).map(a => a.rid)).size, urg: new Set(al.filter(a => a.tier === 2).map(a => a.rid)).size, due, doc, late, tasksOver, nurse }; });
  const alerts = allAlerts().filter(a => a.tier >= 2);
  const desk = deskItems().filter(d => d.status !== "Resolved"), deskHigh = desk.filter(d => d.pri === "High" || d.cat === "Safety concern");
  const soon = shiftsAll().filter(s => s.date <= todayKey(Date.now() + 2 * DAY)), unfilled = soon.filter(s => s.status !== "Filled"), toApprove = shiftsAll().filter(s => s.status !== "Filled" && Object.keys(s.requests || {}).length);
  let findings = []; try { findings = complianceFindings(); } catch {}
  const hoUnack = S.events.filter(e => e.type === "handoff" && !e.data.ack && Date.now() - e.ts < 16 * H);
  const inc24 = S.events.filter(e => e.type === "incident" && Date.now() - e.ts < DAY);
  const posts = postsSorted().filter(p => p.ack), staffN = staffList().length;
  const ackRate = posts.length ? Math.round(posts.reduce((s, p) => s + Object.keys(p.acks || {}).length, 0) / (posts.length * staffN) * 100) : 100;
  return { hs, alerts, desk, deskHigh, unfilled, toApprove, findings, hoUnack, inc24, ackRate, qm: qMetrics() };
}
function leaderBriefing(L) {
  const crit = L.hs.reduce((s, h) => s + h.crit, 0), late = L.hs.reduce((s, h) => s + h.late, 0);
  return `${greetWord()}, ${firstName()}. Across ${halls().length} halls you have ${L.hs.reduce((s, h) => s + h.census, 0)} residents. ${crit ? `${crit} resident${crit > 1 ? "s are" : " is"} in an emergency range and ${L.alerts.length - crit > 0 ? (new Set(L.alerts.map(a => a.rid)).size - crit) + " more need urgent review" : "no others need urgent review"}.` : "No emergency-range alerts right now."} ${late ? `${late} doses are past their window facility-wide.` : "Med passes are on time."} ${L.unfilled.length ? `${L.unfilled.length} shift${L.unfilled.length > 1 ? "s" : ""} in the next 48 hours still need coverage` : "Staffing is covered for the next 48 hours"}${L.toApprove.length ? `, and ${L.toApprove.length} pickup request${L.toApprove.length > 1 ? "s are" : " is"} waiting for your approval` : ""}. ${L.deskHigh.length ? `${L.deskHigh.length} high-priority desk request${L.deskHigh.length > 1 ? "s" : ""} need you.` : ""}`;
}
function leaderView() {
  queueSnapshot();
  const L = leaderModel(), now = Date.now(), since = now - DAY, today = todayKey();
  const crit = L.hs.reduce((s, h) => s + h.crit, 0), census = L.hs.reduce((s, h) => s + h.census, 0), cap = halls().reduce((s, h) => s + (h.capacity || 0), 0);
  const all = residents();
  // 1. facility at a glance
  const admitsToday = all.filter(r => r.admit === today), admits7 = all.filter(r => r.admit && dayN(r.admit) >= 0 && dayN(r.admit) <= 7);
  const dcPlanned = all.filter(r => r.therapy && r.therapy.target && r.therapy.target >= today && r.therapy.target <= todayKey(now + 14 * DAY)).sort((a, b) => a.therapy.target.localeCompare(b.therapy.target));
  const returns = all.filter(r => r.hospital && now - r.hospital.returned < 3 * DAY).sort((a, b) => b.hospital.returned - a.hospital.returned);
  const shiftsToday = shiftsAll().filter(s => s.date === today && s.status !== "Filled"), callOffs = shiftsToday.filter(s => /call.?off/i.test((s.note || "") + " " + (s.reason || "")));
  // 2. clinical exceptions
  const coc = [...new Set(L.alerts.map(a => a.rid))].map(id => ({ r: S.res[id], a: alertsFor(S.res[id])[0] })).filter(x => x.r && x.a);
  const unanswered = L.alerts.filter(a => a.tier >= 3 && !S.events.some(e => e.rid === a.rid && (e.type === "notify" || e.type === "note") && e.ts >= a.ts));
  const falls = L.inc24.filter(e => e.data && e.data.kind === "Fall");
  let wl = []; try { wl = woundList(); } catch {} const woundsBad = wl.filter(w => w.status === "Worsening" || w.status === "New");
  let inf = { list: [], clusters: [] }; try { inf = infectionLine(); } catch {}
  const transfers = L.inc24.filter(e => /hospital|emergency department|\bER\b|911|EMS/i.test(JSON.stringify(e.data || {})));
  // 3. follow-through by hall
  const tAll = tasksList(), mar24 = Object.values(S.mar).filter(x => x.ts > since && ["Refused", "Held", "Not available", "Omitted"].includes(x.status));
  const unverified = all.flatMap(r => (r.orders || []).filter(o => !o.verified).map(o => ({ r, o }))); let prn = []; try { prn = prnPending(); } catch {}
  const ft = L.hs.map(x => ({ ...x, review: tAll.filter(t => t.hall === x.h.id && taskNeedsReview(t)).length, notGiven: mar24.filter(m => (S.res[m.rid] || {}).hall === x.h.id).length, orders: unverified.filter(u => u.r.hall === x.h.id).length, prn: prn.filter(m => (S.res[m.rid] || {}).hall === x.h.id).length }));
  const sum = k => ft.reduce((n, x) => n + x[k], 0);
  // 4. compliance due
  let udas = []; try { udas = halls().flatMap(h => udaList(h.id)); } catch {} const udaOver = udas.filter(x => x.st === "overdue"), udaToday = udas.filter(x => x.st === "today");
  const mds = all.flatMap(r => mdsSchedule(r).slice(0, 1).map(m => ({ r, m }))).filter(x => x.m.ard <= now + 14 * DAY).sort((a, b) => a.m.ard - b.m.ard), mdsLate = mds.filter(x => x.m.ard < now);
  const highRisk = L.findings.filter(f => f.sev === 3), qa = qapiAll(), qaAttn = qa.filter(q => q.status !== "On track" || (q.review && q.review <= todayKey(now + 7 * DAY)));
  // 5. people
  const deskOpen = L.desk, unreadN = (() => { try { return msgUnreadTotal(); } catch { return 0; } })();
  const tr = (() => { const exp = [], soon = []; staffList().filter(x => x.role !== "Administrator").forEach(st => COURSES.forEach(c => { if (!(c[3].includes("All") || c[3].includes(roleGroup(st.role)))) return; const rec = trainRec(st.id, c[0]); if (!trainValid(rec)) exp.push({ st, c }); else if (now - rec.ts > 335 * DAY) soon.push({ st, c }); })); return { exp, soon, people: new Set(exp.map(x => x.st.id)).size }; })();
  // 6. morning meeting
  let su = null; try { su = standupData(); } catch {}

  const n = (v, tone) => `<b class="${v && tone ? tone : ""}">${v}</b>`;
  const who = (rs, max = 3) => rs.slice(0, max).map(r => `<a href="#r-${r.id}">${esc(rname(r))}</a> <span class="faint">${esc(rloc(r))}</span>`).join(", ") + (rs.length > max ? ` <span class="faint">+${rs.length - max} more</span>` : "");
  const kpi = (l, v, sub, t = 0, href = "") => `<a class="stat ${t ? "s" + t : ""}" href="${href || "#dashboard"}"><span class="label">${l}</span><span class="v">${v}</span>${sub ? `<span class="faint tiny">${sub}</span>` : ""}</a>`;
  const row = (count, tone, title, detail, href, btn) => `<li><span class="lead-n ${count ? tone : "zero"}">${count}</span><div class="grow"><div><b>${title}</b></div><div class="small muted">${detail}</div></div>${href ? `<a class="btn sm" href="${href}">${btn || "Open"}</a>` : ""}</li>`;
  const cnt = (v, tone, hall, st) => v ? `<button class="lead-link ${tone}" data-act="tasklist" data-hall="${hall}" data-st="${st}" title="Open this hall's list">${v}</button>` : `<span class="faint">0</span>`;
  const go = (href, icon, label, badge, tone) => `<a class="lead-go" href="${href}">${icon}<span>${label}</span>${badge ? `<i class="${tone || ""}">${badge}</i>` : ""}</a>`;
  const goBtn = (icon, label, badge, tone) => `<button class="lead-go" data-act="tasklist" data-hall="all" data-st="review">${icon}<span>${label}</span>${badge ? `<i class="${tone || ""}">${badge}</i>` : ""}</button>`;
  const status = crit ? "attn" : unanswered.length || deskOpen.length || shiftsToday.length ? "slight" : "ok";

  return `<div class="page myshift leader">${roleHero(S.session.role === "DON" ? "Director of Nursing" : "Assistant Director of Nursing", "facility view", `<div class="ms-status s-${status}"><div><div class="ms-pill">${crit ? `${crit} resident${crit > 1 ? "s" : ""} in an emergency range` : status === "slight" ? "Items need a leadership decision" : "Building is steady"}</div><div class="small faint" style="margin-top:6px">${census} residents · ${halls().length} halls · ${esc(shiftNow().name)} shift</div></div></div>`)}
    ${demoBanner()}
    ${S.session.role === "DON" ? donPanel(L) : S.session.role === "ADON" ? adonPanel(L, ft, udas, shiftsToday, unverified, prn, unanswered) : ""}
    ${arrivalStrip()}
    <nav class="lead-gos" aria-label="Leadership shortcuts">${go("#standup", I.list, "Morning Meeting", "", "")}${goBtn(I.check, "Nurse review", sum("review"), "warn")}${go("#incidents", I.alert, "Incidents", L.inc24.length, "warn")}${go("#shifts", I.grid, "Staffing", L.unfilled.length, "warn")}${go("#survey", I.clip, "Survey Ready", highRisk.length, "bad")}</nav>

    ${decisionsPanel()}

    <section class="panel"><div class="panel-h"><h2>1 · Facility at a glance</h2><div class="r faint tiny">Today, ${new Date().toLocaleDateString([], { weekday: "long", month: "short", day: "numeric" })}</div></div>
      <div class="panel-b"><div class="stats">${kpi("Census", census, cap ? `of ${cap} beds · ${cap - census} open` : "", 0, "#dashboard")}${kpi("Admissions today", admitsToday.length, `${admits7.length} in the last 7 days`, 0, "#admit")}${kpi("Planned discharges", dcPlanned.length, "next 14 days, from therapy targets", 0, "#insights")}${kpi("Back from hospital", returns.length, "last 72 hours", returns.length ? 1 : 0, returns[0] ? "#r-" + returns[0].id : "")}${kpi("Open shifts today", shiftsToday.length, `${callOffs.length} call-off${callOffs.length === 1 ? "" : "s"} · ${L.unfilled.length} open in 48 h`, shiftsToday.length ? 2 : L.unfilled.length ? 1 : 0, "#shifts")}${kpi("Pickup requests", L.toApprove.length, "waiting for approval", L.toApprove.length ? 1 : 0, "#shifts")}</div>
      <div class="lead-halls">${L.hs.map(x => `<a class="lead-hall" href="#hall-${x.h.id}" style="--c:${esc(x.h.color || "#42658c")}"><span class="faint tiny">${esc(x.h.unit || "")}</span><b>${esc(x.h.name)}</b><span class="v">${x.census}<small> / ${x.h.capacity || x.census}</small></span><span class="small ${x.crit ? "t-emerg" : x.urg ? "t-urg" : "faint"}">${x.crit ? x.crit + " emergency" : x.urg ? x.urg + " need review" : "No urgent alerts"}</span><span class="tiny faint">${esc(x.nurse.join(", ") || "No nurse assigned")}</span></a>`).join("")}</div>
      ${returns.length || dcPlanned.length ? `<div class="small muted" style="margin-top:10px">${returns.length ? `<b>Back from hospital:</b> ${returns.map(r => `<a href="#r-${r.id}">${esc(rname(r))}</a> (${esc(r.hospital.reason)})`).join(", ")}. ` : ""}${dcPlanned.length ? `<b>Next planned discharges:</b> ${dcPlanned.slice(0, 4).map(r => `<a href="#r-${r.id}">${esc(rname(r))}</a> ${esc(r.therapy.target.slice(5))}`).join(", ")}${dcPlanned.length > 4 ? ` +${dcPlanned.length - 4} more` : ""}.` : ""}</div>` : ""}</div></section>

    ${liveWorkload(ft)}

    ${floorFeed()}

    <section class="panel"><div class="panel-h"><h2>2 · Clinical exceptions</h2><div class="r faint tiny">Last 24 hours and live alerts</div></div>
      <ul class="list lead-list">
        ${row(unanswered.length, "bad", "Emergency alerts with no response recorded", unanswered.length ? who([...new Set(unanswered.map(a => a.rid))].map(id => S.res[id])) + " · no provider notification or note since the alert" : "Every emergency alert has a notification or note after it.", "#monitor", "Alerts")}
        ${row(coc.length, crit ? "bad" : "warn", "Changes in condition", coc.length ? coc.slice(0, 3).map(x => `<a href="#r-${x.r.id}">${esc(rname(x.r))}</a> <span class="faint">${esc(x.a.label)}</span>`).join(", ") + (coc.length > 3 ? ` <span class="faint">+${coc.length - 3} more</span>` : "") : "No residents outside their alert ranges.", "#monitor", "Review")}
        ${row(L.inc24.length, "warn", "Falls and incidents", L.inc24.length ? `${falls.length} fall${falls.length === 1 ? "" : "s"} · ` + L.inc24.slice(0, 3).map(e => `${esc((e.data && e.data.kind) || "Incident")}: <a href="#r-${e.rid}">${esc(rname(S.res[e.rid]))}</a>`).join(", ") : "No incident reports in the last 24 hours.", "#incidents", "Incidents")}
        ${row(woundsBad.length, "warn", "New or worsening wounds", woundsBad.length ? woundsBad.slice(0, 3).map(w => `<a href="#r-${w.r.id}">${esc(rname(w.r))}</a> <span class="faint">${esc(w.site.toLowerCase())}${w.status === "Worsening" ? `, ${w.chg > 0 ? "+" : ""}${w.chg}% area` : ", no measurement yet"}</span>`).join(", ") + (woundsBad.length > 3 ? ` <span class="faint">+${woundsBad.length - 3} more</span>` : "") : `${wl.length} wound${wl.length === 1 ? "" : "s"} tracked; none new or worsening.`, "#wounds", "Wound care")}
        ${row(inf.list.length, inf.clusters.length ? "bad" : "warn", "Infection watch", inf.list.length ? `${inf.clusters.length ? inf.clusters.map(c => `<b class="t-urg">Possible cluster on ${esc(hallName(c.hall))}: ${c.n} residents, ${esc(c.site.toLowerCase())}</b>`).join(" · ") + " · " : ""}${who(inf.list.map(x => x.r))}` : "No residents on the infection line list.", "#insights", "Line list")}
        ${row(transfers.length + returns.length, "warn", "Hospital transfers and returns", transfers.length || returns.length ? `${transfers.length} sent out in the last 24 hours · ${returns.length} back in the last 72 hours${returns.length ? ": " + who(returns) : ""}` : "No transfers out or returns.", returns[0] ? "#r-" + returns[0].id : "#incidents", "Open")}
      </ul></section>

    <section class="panel"><div class="panel-h"><h2>3 · Follow-through by hall</h2><div class="r faint tiny">Select a number to open that hall's list</div></div>
      <div style="overflow-x:auto"><table class="tbl lead-tbl"><thead><tr><th>Hall</th><th>Overdue tasks</th><th>Waiting for nurse review</th><th>Late doses</th><th>Not given, 24 h</th><th>Orders to verify</th><th>PRN follow-up due</th><th></th></tr></thead><tbody>
        ${ft.map(x => `<tr><td>${gemDot(x.h)}<b>${esc(x.h.name)}</b></td><td>${cnt(x.tasksOver, "warn", x.h.id, "overdue")}</td><td>${cnt(x.review, "warn", x.h.id, "review")}</td><td>${x.late ? `<a class="lead-link bad" href="#hall-${x.h.id}">${x.late}</a>` : `<span class="faint">0</span>`}</td><td>${x.notGiven ? `<a class="lead-link" href="#hall-${x.h.id}">${x.notGiven}</a>` : `<span class="faint">0</span>`}</td><td>${x.orders ? `<a class="lead-link" href="#hall-${x.h.id}">${x.orders}</a>` : `<span class="faint">0</span>`}</td><td>${x.prn ? `<a class="lead-link" href="#hall-${x.h.id}">${x.prn}</a>` : `<span class="faint">0</span>`}</td><td><a class="btn sm" href="#hall-${x.h.id}">Open hall</a></td></tr>`).join("")}
        <tr class="lead-total"><td><b>All halls</b></td><td>${cnt(sum("tasksOver"), "warn", "all", "overdue")}</td><td>${cnt(sum("review"), "warn", "all", "review")}</td><td>${n(sum("late"), "t-urg")}</td><td>${n(sum("notGiven"))}</td><td>${n(sum("orders"))}</td><td>${n(sum("prn"))}</td><td></td></tr>
      </tbody></table></div>
      <div class="panel-b faint tiny">Late doses are past their window and not documented. "Not given" counts doses documented as refused, held, not available or omitted. Notes are signed when they are saved, so unsigned notes are not tracked here.</div></section>

    <div class="grid g2">
      <section class="panel"><div class="panel-h"><h2>4 · Compliance due</h2></div><ul class="list lead-list">
        ${row(udaOver.length, "bad", "Assessments overdue", `${udaToday.length} more due today${udaOver.length ? " · " + who([...new Set(udaOver.map(x => x.r.id))].map(id => S.res[id]), 2) : ""}`, "#udas", "Assessments")}
        ${row(mds.length, mdsLate.length ? "bad" : "warn", "MDS assessments due in 14 days", mds.length ? `${mdsLate.length} past the reference date · next: ${mds.slice(0, 2).map(x => `<a href="#r-${x.r.id}">${esc(rname(x.r))}</a> <span class="faint">${esc(x.m.type)}, ${esc(new Date(x.m.ard).toLocaleDateString([], { month: "short", day: "numeric" }))}</span>`).join(", ")}. Review the care plan with each.` : "Nothing due in the next 14 days.", "#mds", "MDS")}
        ${row(highRisk.length, "bad", "Survey-readiness risks", `${L.findings.length} open finding${L.findings.length === 1 ? "" : "s"} in total${highRisk[0] ? " · " + esc((highRisk[0].title || highRisk[0].text || highRisk[0].tag || "").slice(0, 70)) : ""}`, "#survey", "Survey Ready")}
        ${row(qaAttn.length, "warn", "Quality projects needing attention", qa.length ? qa.slice(0, 3).map(q => `${esc(q.title)} <span class="faint">(${esc(q.status)}${q.review ? ", review " + esc(q.review.slice(5)) : ""})</span>`).join(" · ") : "No quality projects yet.", "#quality", "QAPI")}
      </ul></section>
      <section class="panel"><div class="panel-h"><h2>5 · People</h2></div><ul class="list lead-list">
        ${row(deskOpen.length, L.deskHigh.length ? "bad" : "warn", "Questions on the DON & ADON Desk", deskOpen.length ? `${L.deskHigh.length} high priority · “${esc((deskOpen[0].text || "").slice(0, 70))}${(deskOpen[0].text || "").length > 70 ? "…" : ""}”` : "No open questions from staff.", "#desk", "Respond")}
        ${row(unreadN, "warn", "Unread messages and announcements", `Staff have acknowledged ${L.ackRate}% of announcements that need it.`, "#messages", "Messages")}
        ${row(tr.people, "bad", "Staff with required training expired", `${tr.exp.length} course${tr.exp.length === 1 ? "" : "s"} expired or never completed · ${tr.soon.length} more expire within 30 days · ${L.qm.trainingPct}% compliant overall`, "#training", "Training")}
        ${row(L.toApprove.length, "warn", "Shift pickup requests to approve", `${L.unfilled.length} shift${L.unfilled.length === 1 ? "" : "s"} still open in the next 48 hours`, "#shifts", "Staffing")}
      </ul></section>
    </div>

    <div class="grid g2">
      <section class="panel"><div class="panel-h"><h2>6 · Morning meeting</h2><div class="r"><a class="btn sm" href="#brief">Morning brief</a> <a class="btn sm pri" href="#standup">Open the stand-up report</a></div></div>
        <div class="panel-b"><p class="small muted" style="margin:0 0 10px">The report is built from the chart and is ready to open, print or read out.</p>${su ? `<div class="chips-row">${[[su.inc.length, "incidents, 24 h"], [su.coc.length, "changes in condition"], [su.admits.length, "new admissions"], [su.newOrders.length, "orders to verify"], [su.refused.length, "doses refused or held"], [su.wounds.length, "worsening wounds"]].map(([v, l]) => `<span class="chip">${v} ${l}</span>`).join("")}</div>` : ""}</div></section>
      <section class="panel copilot"><div class="panel-h"><h2 class="cp-h">${I.spark} Leadership co-pilot</h2><div class="r"><button class="btn sm ${vprefs().on ? "on" : ""}" data-act="voicetoggle">${vprefs().on ? "🔊 Voice on" : "🔇 Voice off"}</button></div></div><div class="convo">${MS.convo.some(c => c.who !== "ai") ? MS.convo.slice(-4).map(c => `<div class="msg ${c.who}"><div>${esc(c.text)}</div><time>${fmtT(c.ts)}</time></div>`).join("") : `<div class="msg ai"><div>${esc(leaderBriefing(L))}</div><time>${fmtT(now)}</time></div>`}</div>
        <form class="ask-row" data-form="copilot"><button type="button" class="mic ${MS.listening ? "rec" : ""}" data-act="copilotmic" aria-label="Talk to your co-pilot">${I.mic}</button><input id="cp-q" placeholder="Ask: which hall needs me most?" autocomplete="off"><button class="btn pri" type="submit">Ask</button></form>
        <div class="chips-row">${["Brief me on the building", "Which hall needs me most?", "Where are we short staffed?", "What's our survey risk?"].map(q => `<button class="chip" data-act="cpchip" data-q="${esc(q)}">${esc(q)}</button>`).join("")}</div></section>
    </div></div>`;
}

// ---------- Administrator ----------
function adminCommandView() {
  const rs = residents(), cap = halls().reduce((s, h) => s + (h.capacity || 0), 0);
  const payer = {}; rs.forEach(r => { const p = (r.payer || "Other").replace(/\s*\(.*\)/, ""); payer[p] = (payer[p] || 0) + 1; });
  const recent = rs.filter(r => r.admit && Date.now() - new Date(r.admit + "T12:00").getTime() < 14 * DAY);
  const L = leaderModel();
  const kpi = (l, v, s, t = 0, href = "#") => `<a class="stat ${t ? "s" + t : ""}" href="${href}"><span class="label">${l}</span><span class="v">${v}${s ? ` <small>${s}</small>` : ""}</span></a>`;
  return `<div class="page myshift">${roleHero("Administrator", "operations view", `<div class="ms-status s-ok"><div><div class="ms-pill">Occupancy ${cap ? Math.round(rs.length / cap * 100) : "—"}%</div><div class="small faint" style="margin-top:6px">${rs.length} of ${cap} licensed beds</div></div></div>`)}
    ${roleStrip()}${nosPulse({})}
    <div class="stats">${kpi("Census", rs.length, `/ ${cap} beds`, 0, "#dashboard")}${kpi("Admissions, 14 days", recent.length, "", 0)}${kpi("Open shifts, 48 h", L.unfilled.length, "", L.unfilled.length ? 1 : 0, "#shifts")}${kpi("Survey findings", L.findings.length, `${L.findings.filter(f => f.sev === 3).length} high risk`, L.findings.some(f => f.sev === 3) ? 2 : 0, "#survey")}${kpi("Training compliance", L.qm.trainingPct + "%", "", L.qm.trainingPct < 80 ? 1 : 0, "#training")}${kpi("Open desk requests", L.desk.length, "", L.desk.length ? 1 : 0, "#desk")}</div>
    <div class="grid g2">
      ${panel("Census by hall", `<div class="panel-b stack">${halls().map(h => { const n = residents(h.id).length; return `<div><div class="row-between small"><span>${gemDot(h)}${esc(h.name)} · ${esc(h.unit || "")}</span><b>${n} / ${h.capacity || "—"}</b></div><div class="bar"><i style="width:${h.capacity ? Math.round(n / h.capacity * 100) : 0}%"></i></div></div>`; }).join("")}</div>`)}
      ${panel("Payer mix", `<div class="panel-b stack">${Object.entries(payer).sort((a, b) => b[1] - a[1]).map(([p, n]) => `<div><div class="row-between small"><span>${esc(p)}</span><b>${n}</b></div><div class="bar"><i style="width:${Math.round(n / rs.length * 100)}%"></i></div></div>`).join("")}<div class="faint tiny">From face sheets. Fictional demonstration data.</div></div>`)}
      ${panel("Recent admissions", `<ul class="list">${recent.slice(0, 8).map(r => `<li><div class="grow small"><b>${esc(rname(r))}</b> · ${esc(rloc(r))}<div class="faint">Admitted ${fmtD(r.admit)} · ${esc(r.payer || "")}</div></div></li>`).join("") || `<li class="muted small">No admissions in the last 14 days.</li>`}</ul>`)}
      ${panel("Quality projects", `<ul class="list">${qapiAll().map(q => `<li><div class="grow small"><b>${esc(q.title)}</b><div class="faint">${esc(q.owner)}</div></div><span class="chip ${q.status === "On track" ? "ok" : "attn"}">${esc(q.status)}</span></li>`).join("")}</ul>`, `<a class="btn sm" href="#quality">Open QAPI</a>`)}
    </div><p class="faint small">Administrators see operations and compliance. Resident charting, medications and assessments stay with licensed nursing staff.</p></div>`;
}

// ---------- STNA ----------
const STNA_REPORTS = [["Fall or found on floor", 3], ["New skin redness or open area", 2], ["Pain or grimacing", 2], ["Not acting like themselves", 2], ["Short of breath", 3], ["Refused meal or ate under 50%", 1], ["Refused care", 1], ["Behavior change", 1]];
function stnaCare(hall) {
  const sh = shiftNow(), dow = new Date().getDay(), co = checkoffModel(hall);
  return residents(hall).map(r => { const h = hashN(r.id); const shower = h % 3 === dow % 3 && sh.name !== "Night"; const turn = /bedfast|bed rest|bedbound|immobile|total assist|dependent|hoyer|mechanical lift/i.test((r.mobility || "") + " " + ((r.adl || {}).transfers || "")) || (r.carePlan || []).some(c => /pressure injury|skin integrity/i.test(c.problem || ""));
    const slots = turn ? [0, 2, 4, 6].map(x => sh.start + x * H) : []; const tasks = tasksList(hall).filter(t => t.rid === r.id && canTask(t));
    return { r, shower, showerDone: !!co.items["shower-" + r.id], adlDone: !!co.items["adl-" + r.id], turn, slots: slots.map(ts => ({ ts, k: `turn-${r.id}-${hhmm(ts).replace(":", "")}`, done: !!co.items[`turn-${r.id}-${hhmm(ts).replace(":", "")}`] })), tasks, alert: topTier(r) >= 2 }; });
}
function stnaView() {
  const hall = myHall(), care = stnaCare(hall), now = Date.now();
  const turnsDue = care.flatMap(c => { const d = c.slots.filter(s => s.ts <= now + 30 * MIN); const last = d[d.length - 1]; return last && !last.done ? [{ c, s: last }] : []; }), showers = care.filter(c => c.shower), tasks = care.flatMap(c => c.tasks.filter(t => !taskDoneRec(t)));
  const done = care.filter(c => c.adlDone).length;
  const hallSel = halls().map(h => `<button aria-pressed="${h.id === hall}" data-act="myhall" data-hall="${h.id}">${gemDot(h)}${esc(h.name.replace(" Hall", ""))}</button>`).join("");
  const convo = MS.convo.slice(-4).map(c => `<div class="msg ${c.who}"><div>${esc(c.text)}</div><time>${fmtT(c.ts)}</time></div>`).join("") || `<div class="msg ai"><div>${esc(`${greetWord()}, ${firstName()}. You have ${care.length} residents on ${hallName(hall)}. ${turnsDue.length} turn${turnsDue.length === 1 ? "" : "s"} due now, ${showers.length} shower${showers.length === 1 ? "" : "s"} today, and ${tasks.length} care task${tasks.length === 1 ? "" : "s"}. If anything looks different with a resident, tap Report to nurse.`)}</div><time>${fmtT(now)}</time></div>`;
  return `<div class="page myshift">${shiftStartCard()}${concernBar()}${roleHero("STNA", "direct care", `<div class="ms-status s-ok"><div class="ring big" style="--p:${care.length ? Math.round(done / care.length * 100) : 0}"><span>${done}/${care.length}</span></div><div><div class="ms-pill">Care done</div><div class="small faint" style="margin-top:6px">Residents with morning care complete</div></div></div>`)}
    ${roleStrip()}<div class="seg">${hallSel}</div>
    <div class="stats"><div class="stat ${turnsDue.length ? "s1" : ""}"><span class="label">Turns due now</span><span class="v">${turnsDue.length}</span></div><div class="stat"><span class="label">Showers today</span><span class="v">${showers.filter(c => c.showerDone).length}/${showers.length}</span></div><div class="stat ${tasks.some(t => taskState(t) === "overdue") ? "s1" : ""}"><span class="label">Care tasks</span><span class="v">${tasks.length} <small>open</small></span></div><div class="stat ${care.some(c => c.alert) ? "s2" : ""}"><span class="label">Watch closely</span><span class="v">${care.filter(c => c.alert).length} <small>residents</small></span></div></div>
    <div class="grid g2 ms-grid">
      <section class="panel"><div class="panel-h"><h2>Report to your nurse</h2><div class="r faint tiny">Goes straight to the nurse's task list</div></div><div class="panel-b stack"><label class="field"><span>Resident</span><select id="rp-rid">${care.map(c => `<option value="${c.r.id}">${esc(rname(c.r))} · ${esc(rloc(c.r))}</option>`).join("")}</select></label><div class="rep-grid">${STNA_REPORTS.map(([l, t]) => `<button class="rep t${t}" data-act="stnareport" data-what="${esc(l)}" data-t="${t}">${esc(l)}</button>`).join("")}</div><div class="faint tiny">For a fall, trouble breathing or anyone who is unresponsive, stay with the resident and call for the nurse now. Don't wait for the app.</div></div></section>
      <section class="panel copilot"><div class="panel-h"><h2 class="cp-h">${I.spark} Your co-pilot</h2><div class="r"><button class="btn sm ${vprefs().on ? "on" : ""}" data-act="voicetoggle">${vprefs().on ? "🔊 Voice on" : "🔇 Voice off"}</button></div></div><div class="convo">${convo}</div>
        <form class="ask-row" data-form="copilot"><button type="button" class="mic ${MS.listening ? "rec" : ""}" data-act="copilotmic" aria-label="Talk to your co-pilot">${I.mic}</button><input id="cp-q" placeholder="Ask: who needs turning?" autocomplete="off"><button class="btn pri" type="submit">Ask</button></form>
        <div class="chips-row">${["Who needs turning?", "Who gets a shower today?", "What's left on my list?", "Remind me to check 104 in 30 minutes"].map(s => `<button class="chip" data-act="cpchip" data-q="${esc(s)}">${esc(s)}</button>`).join("")}</div></section>
    </div>
    <section class="panel"><div class="panel-h"><h2>My residents</h2><div class="r faint tiny">From each care card. Tap a box when it's done.</div></div><ul class="list care">${care.map(c => `<li class="${c.alert ? "watch" : ""}"><div class="grow"><div><b>${esc(rname(c.r))}</b> · ${esc(rloc(c.r))}${c.alert ? ` <span class="chip attn">Nurse is watching closely</span>` : ""}${(c.r.fallRisk || "") === "High" ? ` <span class="chip">High fall risk</span>` : ""}</div><div class="faint small">${esc(c.r.mobility || "")} · Diet: ${esc(c.r.diet || "—")}${c.r.adl ? ` · Toileting: ${esc(c.r.adl.toileting || "—")} · Eating: ${esc(c.r.adl.eating || "—")}` : ""}</div>
      <div class="care-row"><button class="checkbtn ${c.adlDone ? "on" : ""}" data-act="cotoggle" data-hall="${hall}" data-k="adl-${c.r.id}" aria-label="Morning care done">${c.adlDone ? I.tick : ""}</button><span class="small">AM care</span>${c.shower ? `<button class="checkbtn ${c.showerDone ? "on" : ""}" data-act="cotoggle" data-hall="${hall}" data-k="shower-${c.r.id}" aria-label="Shower done">${c.showerDone ? I.tick : ""}</button><span class="small">Shower</span>` : ""}${c.slots.map(s => `<button class="checkbtn ${s.done ? "on" : ""} ${!s.done && s.ts <= now ? "late" : ""}" data-act="cotoggle" data-hall="${hall}" data-k="${s.k}" aria-label="Turn at ${fmtT(s.ts)}">${s.done ? I.tick : ""}</button><span class="small ${!s.done && s.ts <= now ? "t-urg" : "faint"}">Turn ${fmtT(s.ts)}</span>`).join("")}</div>
      ${c.tasks.length ? `<div class="small">${c.tasks.map(t => `<span class="chip ${taskDoneRec(t) ? "ok" : taskState(t) === "overdue" ? "attn" : ""}">${esc(t.title)} · ${esc(t.due || "")}</span>`).join(" ")}</div>` : ""}</div></li>`).join("")}</ul></section>
  </div>`;
}

// ---------- RN / LPN / Med Tech / Therapy extras on the shift view ----------
function rolePanel(m) {
  const k = roleKind();
  if (k === "rn" || k === "leader") { if (k === "leader") return cpPanel(null);
    const admits = m.rs.filter(r => r.admit && Date.now() - new Date(r.admit + "T12:00").getTime() < 3 * DAY);
    const coc = [...new Set(m.alerts.filter(a => a.tier >= 2).map(a => a.rid))];
    const cpReview = m.rs.filter(r => r.admit && Date.now() - new Date(r.admit + "T12:00").getTime() < 14 * DAY);
    const team = staffList().filter(s => s.hall === m.hall && ["LPN", "Med Tech", "CNA"].includes(s.role));
    return `<section class="panel role-panel"><div class="panel-h"><h2>RN responsibilities</h2><div class="r faint tiny">Work only an RN can do or sign off</div></div><div class="grid g3 panel-b">
      <div><b class="small">Change-in-condition assessments</b><ul class="small">${coc.map(id => `<li><a href="#r-${id}">${esc(rname(S.res[id]))} ${esc(rloc(S.res[id]))}</a></li>`).join("") || "<li class='muted'>None right now</li>"}</ul></div>
      <div><b class="small">Admissions in the last 72 h</b> <a class="btn sm" href="#admit">${I.plus} New admission</a><ul class="small">${admits.map(r => `<li><a href="#r-${r.id}">${esc(rname(r))}</a> · admission assessment and baseline care plan</li>`).join("") || "<li class='muted'>None</li>"}</ul><b class="small">Care plans due for review</b><ul class="small">${cpReview.slice(0, 4).map(r => `<li><a href="#r-${r.id}">${esc(rname(r))}</a> · 14-day review</li>`).join("") || "<li class='muted'>None this week</li>"}</ul></div>
      <div><b class="small">Your hall team</b><ul class="small">${team.map(s => `<li>${esc(s.name)}</li>`).join("") || "<li class='muted'>No team listed</li>"}</ul><a class="btn sm" href="#messages" data-act="msgch" data-ch="hall-${m.hall}">Message the team</a></div></div></section>${cpPanel(m.hall)}`;
  }
  if (k === "lpn") return `<section class="panel role-panel"><div class="panel-h"><h2>Escalate to your RN</h2></div><div class="panel-b small muted">Changes in condition need an RN assessment, and care-plan changes need RN sign-off. Tap below and the RN on your hall gets a task and a message.<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap">${[...new Set(m.alerts.filter(a => a.tier >= 2).map(a => a.rid))].slice(0, 4).map(id => `<button class="btn sm" data-act="escalate" data-rid="${id}">Escalate ${esc(rname(S.res[id]))}</button>`).join("") || "<span class='faint'>No residents need escalation right now.</span>"}</div></div></section>`;
  if (k === "medtech") return `<section class="panel role-panel"><div class="panel-h"><h2>Med cart focus</h2></div><div class="panel-b small muted">You give meds and check vitals before them. If a hold parameter is met, a dose is refused, or a resident looks different, report it to your nurse. Assessments, care plans and clinical notes belong to the nurse.<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap"><a class="btn sm pri" href="#planner">Open Pass Planner</a><a class="btn sm" href="#medpass">Go to eMAR</a></div></div></section>`;
  if (k === "therapy") { const rehab = residents().filter(r => /rehab|skilled|medicare a/i.test((r.profile || "") + " " + (r.payer || ""))); return `<section class="panel role-panel"><div class="panel-h"><h2>Rehab caseload</h2><div class="r faint tiny">${rehab.length} residents on skilled services</div></div><ul class="list">${rehab.slice(0, 12).map(r => `<li><div class="grow small"><b>${esc(rname(r))}</b> · ${esc(rloc(r))}<div class="faint">${esc(r.mobility || "")} · ${esc((r.dx || [])[0] || "")}</div></div><a class="btn sm" href="#r-${r.id}">Chart</a></li>`).join("")}</ul></section>`; }
  return "";
}

// ---------- role-aware co-pilot ----------
function roleGreeting() {
  const k = roleKind();
  if (k === "leader" || k === "admin") return leaderBriefing(leaderModel());
  if (k === "stna") { const care = stnaCare(myHall()), now = Date.now(); const turns = care.filter(c => { const d = c.slots.filter(s => s.ts <= now + 30 * MIN); return d.length && !d[d.length - 1].done; }).length; return `${greetWord()}, ${firstName()}. You have ${care.length} residents on ${hallName(myHall())}. ${turns} turn${turns === 1 ? "" : "s"} due now and ${care.filter(c => c.shower).length} showers today. ${care.filter(c => c.alert).length ? `Your nurse is watching ${care.filter(c => c.alert).length} residents closely; tell them right away if anything changes.` : ""}`; }
  return null;
}
function roleAnswer(l) {
  const k = roleKind();
  if (k === "leader" || k === "admin") {
    const L = leaderModel();
    if (/brief|building|overview|summary/.test(l)) return leaderBriefing(L);
    if (/which hall|hall needs|worst|busiest/.test(l)) { const w = L.hs.slice().sort((a, b) => (b.crit * 5 + b.urg * 2 + b.late + b.tasksOver) - (a.crit * 5 + a.urg * 2 + a.late + a.tasksOver))[0]; return `${w.h.name} needs you most: ${w.crit} emergency and ${w.urg} urgent resident${w.urg === 1 ? "" : "s"}, ${w.late} late doses and ${w.tasksOver} overdue tasks. Nurses on duty: ${w.nurse.join(", ") || "none listed"}.`; }
    if (/staff|short|coverage|shift/.test(l)) return L.unfilled.length ? `${L.unfilled.length} shift${L.unfilled.length > 1 ? "s" : ""} in the next 48 hours still need coverage: ${L.unfilled.slice(0, 4).map(s => `${s.shift} ${s.role} on ${hallName(s.hall)}, ${new Date(s.date + "T12:00").toLocaleDateString([], { weekday: "long" })}`).join("; ")}. ${L.toApprove.length ? `${L.toApprove.length} have pickup requests waiting for your approval.` : ""}` : "Every shift in the next 48 hours is covered.";
    if (/survey|f-?tag|compliance/.test(l)) return L.findings.length ? `${L.findings.length} open survey findings, ${L.findings.filter(f => f.sev === 3).length} high risk. Open Survey Ready to work through them; each one has a fix button.` : "No open survey findings right now.";
  }
  if (k === "stna") {
    const care = stnaCare(myHall()), now = Date.now();
    if (/turn/.test(l)) { const t = care.flatMap(c => { const d = c.slots.filter(s => s.ts <= now + 30 * MIN); const last = d[d.length - 1]; return last && !last.done ? [`${rloc(c.r)} (due ${fmtT(last.ts)})`] : []; }); return t.length ? `Turns due: ${t.slice(0, 6).join(", ")}.` : "No turns due in the next 30 minutes."; }
    if (/shower|bath/.test(l)) { const s = care.filter(c => c.shower && !c.showerDone).map(c => rloc(c.r)); return s.length ? `Showers still to do today: ${s.join(", ")}.` : "All showers for today are done."; }
    if (/left|list|haven|remaining|what should i do/.test(l)) { const adl = care.filter(c => !c.adlDone).length; const t = care.flatMap(c => c.tasks.filter(x => !taskDoneRec(x))).length; return `${adl} residents still need morning care, and ${t} care task${t === 1 ? "" : "s"} are open. Turns and showers are on your resident list.`; }
    if (/med|dose|pill/.test(l)) return "Medications are given by your nurse or med tech. If a resident asks for medicine or seems in pain, tell the nurse right away.";
  }
  return null;
}

// ======================================================================
// Facet Care upgrades aimed at common PCC pain points:
// tasks generated from orders (no double entry), clinical insights
// (predictive risk, infection surveillance, weight watch), wound care,
// MDS/PDPM readiness and a one-click morning meeting report.
// All decisions stay with licensed staff. Fictional data only.
// ======================================================================
const ABX = /antibiotic|penicillin|cephalosporin|amoxicillin|cipro|levofloxacin|doxycycline|nitrofurantoin|sulfamethoxazole|bactrim|keflex|cephalexin|azithromycin|clindamycin|vancomycin/i;
const PSYCHO = /benzodiazepine|antipsychotic|opioid|ssri|anticonvulsant|sedative|hypnotic/i;
const WOUNDRX = /pressure injury|ulcer|wound|incision|skin tear|laceration/i;
const activeMeds = r => (r.meds || []).filter(m => m.status !== "discontinued");
const dayN = d => Math.floor((Date.now() - new Date(d + "T12:00").getTime()) / DAY);

// ---------- 1. Orders create their own tasks ----------
function orderTasksToday() {
  const out = [], d = todayKey();
  for (const r of residents()) {
    const ins = new Set(); activeMeds(r).filter(m => /insulin/i.test(m.cls + " " + m.name) && !m.prn).forEach(m => (m.times || []).forEach(t => ins.add(t)));
    for (const t of ins) { const [h, mi] = t.split(":").map(Number); const due = `${String(Math.max(0, h - (mi < 30 ? 1 : 0))).padStart(2, "0")}:${mi < 30 ? String(mi + 30).padStart(2, "0") : String(mi - 30).padStart(2, "0")}`;
      out.push({ id: `auto-${d}-${r.id}-bg-${t.replace(":", "")}`, rid: r.id, hall: r.hall, title: `Fingerstick BG before ${t} insulin`, type: "Blood glucose", due, priority: "Routine", assignee: "Hall nurse", fromOrder: "Insulin order" }); }
    for (const tr of (r.treatments || []).filter(x => x.active !== false)) {
      const wt = /daily weight/i.test(tr.text);
      out.push({ id: `auto-${d}-${r.id}-tx-${tr.id}`, rid: r.id, hall: r.hall, title: tr.text.length > 90 ? tr.text.slice(0, 88) + "…" : tr.text, type: wt ? "Vital signs" : WOUNDRX.test(tr.text) ? "Wound care" : "Treatment", due: tr.time || "09:00", priority: "Routine", assignee: wt ? "STNA" : "Hall nurse", fromOrder: "Treatment order" });
    }
    if (/heart failure|chf/i.test((r.dx || []).join(" ")) && !(r.treatments || []).some(x => /daily weight/i.test(x.text)))
      out.push({ id: `auto-${d}-${r.id}-wt`, rid: r.id, hall: r.hall, title: "Daily weight before breakfast (heart failure)", type: "Vital signs", due: "06:30", priority: "Routine", assignee: "STNA", fromOrder: "Heart failure protocol" });
    for (const o of (r.orders || []).filter(o => !o.verified))
      out.push({ id: `auto-${d}-${r.id}-ord-${o.id}`, rid: r.id, hall: r.hall, title: `Verify and transcribe new order: ${o.text.slice(0, 70)}${o.text.length > 70 ? "…" : ""}`, type: "Documentation", due: hhmm(Date.now() + 30 * MIN), priority: "Urgent", assignee: "Hall nurse", fromOrder: `Order from ${o.by}` });
    if (activeMeds(r).some(m => ABX.test(m.cls + " " + m.name)))
      out.push({ id: `auto-${d}-${r.id}-abx`, rid: r.id, hall: r.hall, title: "Antibiotic monitoring: temp, side effects, C. diff signs", type: "Assessment", due: "14:00", priority: "Routine", assignee: "Hall nurse", fromOrder: "Antibiotic order" });
  }
  return out;
}
async function syncOrderTasks() {
  if (!S.db || !S.session || !["rn", "lpn", "leader", "medtech"].includes(roleKind())) return 0;
  const dueTs = t => { const [h, m] = t.due.split(":").map(Number); const d = new Date(); d.setHours(h, m, 0, 0); return d.getTime(); };
  const want = orderTasksToday().filter(t => !S.tasks[t.id] && (t.priority === "Urgent" || dueTs(t) > Date.now() - 30 * MIN)); let n = 0;
  for (const t of want) { try { await S.db.doc("tasks/" + t.id).set({ recurring: false, date: todayKey(), done: {}, createdBy: "From orders (automatic)", createdAt: Date.now(), ...t }); n++; } catch (e) { console.warn(e); break; } }
  if (n) audit("Order sync created tasks", todayKey(), `${n} tasks`); return n;
}

// ---------- 2. Clinical insights ----------
function fallRisk(r) {
  const f = [], falls = incidentsFor(r.id, 90 * DAY).filter(e => e.data.kind === "Fall").length; let s = 0;
  const morse = (S.udas || {})[`${r.id}_morse`]; if (morse && morse.score >= 45) { s += 3; f.push(`Morse ${morse.score} (high)`); } else if ((r.fallRisk || "") === "High") { s += 3; f.push("High fall risk on care plan"); } else if ((r.fallRisk || "") === "Moderate") { s += 1; f.push("Moderate fall risk"); }
  if (falls) { s += falls * 2; f.push(`${falls} fall${falls > 1 ? "s" : ""} in 90 days`); }
  const ps = activeMeds(r).filter(m => PSYCHO.test(m.cls)); if (ps.length) { s += ps.length; f.push(`${ps.length} fall-risk med${ps.length > 1 ? "s" : ""}: ${ps.map(m => m.name.split(" ")[0]).join(", ")}`); }
  if (/impair|dementia|confus|forget/i.test(r.cognition || "")) { s += 1; f.push("Cognitive impairment"); }
  const L = latestV(r); if (L.sbp && +L.sbp.v < 100) { s += 1; f.push(`Low BP ${L.sbp.v}`); }
  const newMed = activeMeds(r).filter(m => m.start && dayN(m.start) <= 7); if (newMed.length) { s += 1; f.push(`New med in last 7 days: ${newMed[0].name.split(" ")[0]}`); }
  return { s, f, tier: s >= 8 ? 3 : s >= 6 ? 2 : s >= 4 ? 1 : 0 };
}
function wtChange(r, days) { const v = vitalsSorted(r).filter(x => x.wt); if (v.length < 2) return null; const last = v[v.length - 1]; const ref = v.filter(x => x.ts <= last.ts - days * DAY).pop() || (r.baseline && r.baseline.wt ? { wt: r.baseline.wt, ts: 0 } : null); if (!ref) return null; return { d: +(last.wt - ref.wt).toFixed(1), pct: +((last.wt - ref.wt) / ref.wt * 100).toFixed(1), last: last.wt }; }
function rehospRisk(r) {
  const f = []; let s = 0; const n = news2(r);
  if (n && n.score >= 7) { s += 4; f.push(`NEWS2 ${n.score}`); } else if (n && n.score >= 5) { s += 2; f.push(`NEWS2 ${n.score}`); }
  const chf = /heart failure|chf/i.test((r.dx || []).join(" ")), w2 = wtChange(r, 2), w7 = wtChange(r, 7);
  if (chf && ((w2 && w2.d >= 3) || (w7 && w7.d >= 5))) { s += 4; f.push(`Heart failure with weight up ${w2 && w2.d >= 3 ? w2.d + " lb in 2 days" : w7.d + " lb in a week"}`); }
  const L = latestV(r); if (L.bg && (+L.bg.v < 70 || +L.bg.v > 300)) { s += 2; f.push(`BG ${L.bg.v}`); }
  if (L.pain && +L.pain.v >= 7) { s += 1; f.push(`Pain ${L.pain.v}/10`); }
  if (L.temp && +L.temp.v >= 100.4) { s += 2; f.push(`Temp ${L.temp.v}°F`); }
  const ref = Object.values(S.mar).filter(x => x.rid === r.id && ["Refused", "Held"].includes(x.status) && Date.now() - x.ts < 2 * DAY).length; if (ref >= 2) { s += 1; f.push(`${ref} doses refused or held in 48 h`); }
  if (activeMeds(r).some(m => ABX.test(m.cls + " " + m.name)) || (r.orders || []).some(o => ABX.test(o.text))) { s += 1; f.push("On or starting an antibiotic"); }
  if (r.admit && dayN(r.admit) <= 30) { s += 1; f.push(`Admitted ${dayN(r.admit)} days ago`); }
  return { s, f, tier: s >= 6 ? 3 : s >= 4 ? 2 : s >= 2 ? 1 : 0 };
}
function infectionLine() {
  const out = [];
  for (const r of residents()) {
    const f = [], vt = vitalsSorted(r).filter(x => x.temp && x.ts > Date.now() - 3 * DAY), hot = vt.filter(x => +x.temp >= 100.4);
    if (hot.length) f.push(`Temp ${Math.max(...hot.map(x => +x.temp))}°F in 72 h`);
    const abx = activeMeds(r).filter(m => ABX.test(m.cls + " " + m.name)).map(m => m.name); const abxO = (r.orders || []).filter(o => ABX.test(o.text));
    if (abx.length) f.push("On " + abx.join(", ")); if (abxO.length) f.push("New antibiotic order pending");
    const sx = S.events.filter(e => e.rid === r.id && e.type === "note" && Date.now() - e.ts < 3 * DAY && /cough|diarrh|vomit|dysuria|urine|uti|wound drainage|purulent|sputum/i.test(e.data.text || "")).length; if (sx) f.push(`${sx} note${sx > 1 ? "s" : ""} mention infection symptoms`);
    const site = abxO.concat(abx).join(" ").match(/UA|urin|uti/i) || /uti|urin/i.test(JSON.stringify(r.orders || [])) ? "Urinary" : /cough|resp|pneum/i.test(JSON.stringify(r.orders || []) + f.join(" ")) ? "Respiratory" : "Unspecified";
    if (f.length) out.push({ r, f, site });
  }
  const byHall = {}; out.filter(x => x.f.some(t => /Temp|symptoms/.test(t))).forEach(x => { (byHall[x.r.hall + x.site] = byHall[x.r.hall + x.site] || []).push(x); });
  const clusters = Object.values(byHall).filter(a => a.length >= 2).map(a => ({ hall: a[0].r.hall, site: a[0].site, n: a.length }));
  return { list: out, clusters };
}
function insightsView() {
  const hall = S.insHall || "all", rs = residents(hall === "all" ? null : hall);
  const fr = rs.map(r => ({ r, ...fallRisk(r) })).filter(x => x.tier >= 1).sort((a, b) => b.s - a.s);
  const rh = rs.map(r => ({ r, ...rehospRisk(r) })).filter(x => x.tier >= 1).sort((a, b) => b.s - a.s);
  const inf = infectionLine(), infL = inf.list.filter(x => hall === "all" || x.r.hall === hall);
  const ww = rs.map(r => ({ r, c30: wtChange(r, 30) })).filter(x => x.c30 && Math.abs(x.c30.pct) >= 5);
  const row = (x, acts) => `<li><span class="sevdot t${x.tier}"></span><div class="grow small"><b>${esc(rname(x.r))}</b> · ${esc(rloc(x.r))} <span class="faint">· ${esc(hallName(x.r.hall))}</span><div class="why">${x.f.map(t => `<span class="chip">${esc(t)}</span>`).join(" ")}</div>${acts ? `<div class="faint tiny">Consider: ${esc(acts)}</div>` : ""}</div><a class="btn sm" href="#r-${x.r.id}">Open</a></li>`;
  return `<div class="page"><div class="page-head"><div><h1>Clinical Insights</h1><div class="sub">Predicted risk from the whole chart, so you can act before something happens</div></div><div class="actions"><div class="seg"><button aria-pressed="${hall === "all"}" data-act="inshall" data-hall="all">All halls</button>${halls().map(h => `<button aria-pressed="${h.id === hall}" data-act="inshall" data-hall="${h.id}">${esc(h.name.replace(" Hall", ""))}</button>`).join("")}</div></div></div>
    <div class="stats"><div class="stat ${rh.some(x => x.tier >= 3) ? "s3" : rh.length ? "s2" : ""}"><span class="label">Rehospitalization risk</span><span class="v">${rh.filter(x => x.tier >= 2).length} <small>high · ${rh.length} total</small></span></div><div class="stat ${fr.some(x => x.tier >= 3) ? "s2" : ""}"><span class="label">Rising fall risk</span><span class="v">${fr.filter(x => x.tier >= 2).length} <small>high · ${fr.length} total</small></span></div><div class="stat ${inf.clusters.length ? "s3" : infL.length ? "s1" : ""}"><span class="label">Infection watch</span><span class="v">${infL.length} <small>${inf.clusters.length ? inf.clusters.length + " possible cluster" : "no clusters"}</small></span></div><div class="stat ${ww.length ? "s1" : ""}"><span class="label">Weight change ≥5% / 30 d</span><span class="v">${ww.length}</span></div></div>
    ${inf.clusters.map(c => `<div class="banner-up" style="background:var(--emerg-soft);border-color:var(--emerg)"><div><b>Possible ${esc(c.site.toLowerCase())} infection cluster on ${esc(hallName(c.hall))}:</b> <span class="small">${c.n} residents with fever or symptoms in 72 hours. Notify your infection preventionist and review the line list.</span></div></div>`).join("")}
    <div class="grid g2" style="align-items:start">
      ${panel("Rehospitalization risk", `<ul class="list">${rh.slice(0, 10).map(x => row(x, x.tier >= 3 ? "assess now, SBAR to provider, notify family per policy" : "increase monitoring, recheck vitals this shift")).join("") || `<li class="muted small">No residents flagged.</li>`}</ul>`, `<span class="faint tiny">Early-warning score, weights, glucose, pain, refusals, antibiotics, recent admission</span>`)}
      ${panel("Rising fall risk", `<ul class="list">${fr.slice(0, 10).map(x => row(x, x.f.some(t => /med/.test(t)) ? "ask the pharmacist or provider to review fall-risk meds; low bed and toileting schedule" : "low bed, call light in reach, toileting schedule")).join("") || `<li class="muted small">No residents flagged.</li>`}</ul>`, `<span class="faint tiny">Morse, falls, psychotropic meds, cognition, low BP, new meds</span>`)}
      ${panel("Infection surveillance line list", `<div style="overflow-x:auto"><table class="tbl" style="min-width:520px"><thead><tr><th>Resident</th><th>Hall</th><th>Likely site</th><th>Signals</th></tr></thead><tbody>${infL.map(x => `<tr><td><a href="#r-${x.r.id}">${esc(rname(x.r))}</a></td><td>${esc(hallName(x.r.hall))}</td><td>${esc(x.site)}</td><td class="small" style="white-space:normal">${esc(x.f.join("; "))}</td></tr>`).join("") || `<tr><td colspan="4" class="muted small">No residents on infection watch.</td></tr>`}</tbody></table></div><div class="panel-b faint tiny">Screen positives against McGeer or Loeb criteria before calling it an infection. Included in every plan, not a paid add-on.</div>`)}
      ${panel("Weight watch", `<ul class="list">${ww.map(x => `<li><span class="sevdot t${Math.abs(x.c30.pct) >= 7.5 ? 2 : 1}"></span><div class="grow small"><b>${esc(rname(x.r))}</b> · ${esc(rloc(x.r))}<div class="faint">${x.c30.d > 0 ? "+" : ""}${x.c30.d} lb (${x.c30.pct > 0 ? "+" : ""}${x.c30.pct}%) in 30 days · now ${x.c30.last} lb</div><div class="faint tiny">Consider: reweigh to confirm, dietitian referral, notify provider${/heart failure|chf/i.test((x.r.dx || []).join(" ")) && x.c30.d > 0 ? ", fluid status check" : ""}</div></div><a class="btn sm" href="#r-${x.r.id}">Open</a></li>`).join("") || `<li class="muted small">No significant weight changes.</li>`}</ul>`)}
    </div><p class="faint small">Insights point to residents who may need attention. They don't diagnose, and they don't replace nursing assessment or provider orders.</p></div>`;
}

// ---------- 3. Wound care ----------
function woundList() {
  const out = [];
  for (const r of residents()) for (const t of (r.treatments || []).filter(x => x.active !== false && WOUNDRX.test(x.text))) {
    const site = (t.text.split(":")[0] || "Wound").trim(); const stage = (t.text.match(/stage \d|unstageable|DTI/i) || [""])[0];
    const recs = Object.values(S.wounds || {}).filter(w => w.rid === r.id && w.tid === t.id).sort((a, b) => a.ts - b.ts);
    const hist = recs.length ? recs : t.id === "t-adm" ? [] : woundDemoHist(r, t); const first = hist[0], last = hist[hist.length - 1];
    if (!last) { out.push({ r, t, site, stage, hist, last: null, chg: 0, status: "New", due: Date.now(), demo: false }); continue; }
    const area = w => +(w.l * w.w).toFixed(1); const chg = first && last && area(first) ? Math.round((area(last) - area(first)) / area(first) * 100) : 0;
    const due = last ? last.ts + 7 * DAY : Date.now();
    out.push({ r, t, site, stage, hist, last, chg, status: chg <= -30 ? "Healing" : chg > 10 ? "Worsening" : "Stalled", due, demo: !recs.length });
  }
  return out;
}
function woundDemoHist(r, t) { const h = hashN(t.text), base = 2 + (h % 30) / 10, trend = [0.8, 1.12, 0.92, 0.78, 1.0, 0.85][hashN(t.id + r.id) % 6], off = hashN(r.id) % 6; return [20 - off, 13 - off, 6 - off].map((d, i) => { const k = Math.pow(trend, i); return { l: +(base * k).toFixed(1), w: +(base * 0.7 * k).toFixed(1), d: +(0.2 + (h % 5) / 10).toFixed(1), ts: Date.now() - d * DAY, by: "Wound nurse (demo history)", tissue: "Granulation", exudate: "Scant" }; }); }
function woundsView() {
  const ws = woundList().filter(w => !S.woundHall || S.woundHall === "all" || w.r.hall === S.woundHall);
  return `<div class="page"><div class="page-head"><div><h1>Wound Care</h1><div class="sub">Every wound, its measurements and whether it's healing. Included, not an add-on.</div></div></div>
    <div class="stats"><div class="stat"><span class="label">Active wounds</span><span class="v">${ws.length}</span></div><div class="stat ${ws.some(w => w.status === "Worsening") ? "s2" : ""}"><span class="label">Worsening</span><span class="v">${ws.filter(w => w.status === "Worsening").length}</span></div><div class="stat ${ws.some(w => w.due < Date.now()) ? "s1" : ""}"><span class="label">Weekly measurement due</span><span class="v">${ws.filter(w => w.due < Date.now() + DAY).length}</span></div><div class="stat"><span class="label">Healing</span><span class="v">${ws.filter(w => w.status === "Healing").length}</span></div></div>
    <div class="wounds">${ws.map(w => { const area = x => +(x.l * x.w).toFixed(1); const max = Math.max(...w.hist.map(area), 0.1);
      return `<article class="panel wound"><div class="panel-h"><div><h2>${esc(w.site)}</h2><div class="faint small">${esc(rname(w.r))} · ${esc(rloc(w.r))}${w.stage ? " · " + esc(w.stage) : ""}</div></div><div class="r"><span class="chip ${w.status === "Healing" ? "ok" : w.status === "Worsening" ? "attn" : ""}">${w.status} ${w.chg > 0 ? "+" : ""}${w.chg}%</span></div></div>
        <div class="panel-b stack"><div class="wbars">${w.hist.map(x => `<div title="${fmtD(todayKey(x.ts))}: ${x.l}×${x.w}×${x.d} cm"><i style="height:${Math.max(6, Math.round(area(x) / max * 60))}px"></i><span class="tiny faint">${new Date(x.ts).toLocaleDateString([], { month: "numeric", day: "numeric" })}</span></div>`).join("")}</div>
        ${w.last ? `<div class="small">Last: <b>${w.last.l} × ${w.last.w} × ${w.last.d} cm</b> (area ${area(w.last)} cm²) · ${esc(w.last.tissue || "")} · exudate ${esc((w.last.exudate || "").toLowerCase())}</div>` : `<div class="small t-urg">New wound: take the first measurement.</div>`}
        <div class="faint tiny">${esc(w.t.text)}</div>
        <div class="row-between"><span class="tiny ${w.due < Date.now() ? "t-urg" : "faint"}">${w.due < Date.now() ? "Weekly measurement overdue" : "Next measurement " + fmtD(todayKey(w.due))}${w.demo ? " · demo history" : ""}</span>${can("notes") ? `<button class="btn sm pri" data-act="woundmeasure" data-rid="${w.r.id}" data-tid="${w.t.id}">Measure</button>` : ""}</div></div></article>`; }).join("") || `<div class="empty">No active wound treatments.</div>`}</div></div>`;
}
function woundModal(rid, tid) {
  const r = S.res[rid], t = r.treatments.find(x => x.id === tid);
  openModal("Wound measurement", `<div class="stack"><div class="note-box"><b>${esc(rname(r))} · ${esc(rloc(r))}</b><br><span class="small muted">${esc(t.text)}</span></div><div class="fields3"><label class="field"><span>Length (cm)</span><input id="wd-l" type="number" step="0.1" min="0"></label><label class="field"><span>Width (cm)</span><input id="wd-w" type="number" step="0.1" min="0"></label><label class="field"><span>Depth (cm)</span><input id="wd-d" type="number" step="0.1" min="0"></label></div>
    <div class="fields2"><label class="field"><span>Wound bed</span><select id="wd-tissue"><option>Granulation</option><option>Epithelial</option><option>Slough</option><option>Eschar</option><option>Mixed</option></select></label><label class="field"><span>Exudate</span><select id="wd-ex"><option>None</option><option>Scant</option><option>Moderate</option><option>Heavy</option></select></label></div>
    <div class="row-wrap"><label class="chk"><input type="checkbox" id="wd-odor"> Odor</label><label class="chk"><input type="checkbox" id="wd-inf"> Signs of infection (redness, warmth, purulence)</label></div></div>`,
    `<button class="btn" data-act="close">Cancel</button><button class="btn pri" data-act="woundsave" data-rid="${rid}" data-tid="${tid}">Sign and save</button>`);
}

// ---------- 4. MDS / PDPM readiness ----------
function mdsSchedule(r) {
  if (!r.admit) return [];
  const a = new Date(r.admit + "T12:00").getTime(), d = dayN(r.admit), out = [], medA = /medicare a|part a|skilled/i.test((r.payer || "") + " " + (r.profile || ""));
  if (medA && d <= 14) out.push({ type: "5-day PPS (Medicare A)", ard: a + 7 * DAY, win: "ARD days 1–8" });
  if (d <= 20) out.push({ type: "OBRA admission", ard: a + 13 * DAY, win: "Complete by day 14" });
  const q = Math.ceil((d + 1) / 92) * 92; out.push({ type: q % 366 < 92 && q >= 366 ? "Annual" : "Quarterly", ard: a + q * DAY, win: "Every 92 days from last" });
  return out.filter(x => x.ard > Date.now() - 3 * DAY).sort((x, y) => x.ard - y.ard);
}
function mdsEvidence(r) {
  const lb = 7 * DAY, v = vitalsSorted(r).filter(x => x.ts > Date.now() - lb), notes = S.events.filter(e => e.rid === r.id && e.type === "note" && Date.now() - e.ts < lb);
  const items = [
    ["Section C/D: cognition and mood", /intact|oriented|impair|dementia|confus/i.test(r.cognition || "") ? `Chart: ${r.cognition}` : null, "Complete BIMS and PHQ-9 interviews in the window"],
    ["Section GG: function", r.adl ? `Care card: transfers ${r.adl.transfers || "—"}, eating ${r.adl.eating || "—"}, toileting ${r.adl.toileting || "—"}` : null, "Document usual performance across 3 days from nursing and therapy"],
    ["Section J: pain", v.filter(x => x.pain != null).length ? `${v.filter(x => x.pain != null).length} pain ratings in 7 days` : null, "Pain interview and ratings needed"],
    ["Section J: falls", `${incidentsFor(r.id, 90 * DAY).filter(e => e.data.kind === "Fall").length} falls charted since prior assessment`, null],
    ["Section K: weight", v.filter(x => x.wt).length ? `Weight ${v.filter(x => x.wt).pop().wt} lb this week` : null, "No weight in the last 7 days"],
    ["Section M: skin", (r.treatments || []).some(t => WOUNDRX.test(t.text)) ? `${(r.treatments || []).filter(t => WOUNDRX.test(t.text)).length} wound treatment(s) with measurements` : "No active wounds charted", null],
    ["Section N: medications", `${activeMeds(r).filter(m => PSYCHO.test(m.cls) || /insulin|anticoag/i.test(m.cls)).length} high-risk medications active`, null],
    ["Section O: special treatments", (r.orders || []).length || (r.treatments || []).length ? "Orders and treatments on file" : "None", null],
    ["Nursing notes in window", notes.length ? `${notes.length} notes` : null, "Daily skilled nursing notes support the assessment"],
  ];
  return items.map(([s, ok, gap]) => ({ s, ok, gap: ok ? null : gap }));
}
function mdsView() {
  const rs = residents().map(r => ({ r, sch: mdsSchedule(r) })).filter(x => x.sch.length).sort((a, b) => a.sch[0].ard - b.sch[0].ard);
  const sel = S.mdsR && S.res[S.mdsR] ? S.res[S.mdsR] : (rs[0] || {}).r;
  const ev = sel ? mdsEvidence(sel) : [];
  return `<div class="page"><div class="page-head"><div><h1>MDS &amp; PDPM</h1><div class="sub">Upcoming assessment dates and whether the chart supports them</div></div></div>
    <div class="grid g2" style="align-items:start">
      ${panel("Assessment calendar", `<ul class="list">${rs.slice(0, 25).map(x => { const s = x.sch[0], dd = Math.round((s.ard - Date.now()) / DAY); return `<li class="${sel && sel.id === x.r.id ? "sel" : ""}"><span class="sevdot t${dd < 0 ? 2 : dd <= 3 ? 1 : 0}"></span><div class="grow small"><b>${esc(rname(x.r))}</b> · ${esc(rloc(x.r))}<div class="faint">${esc(s.type)} · ARD ${fmtD(todayKey(s.ard))} (${dd < 0 ? -dd + " days past" : dd === 0 ? "today" : "in " + dd + " days"}) · ${esc(x.r.payer || "")}</div></div><button class="btn sm" data-act="mdssel" data-rid="${x.r.id}">Review</button></li>`; }).join("")}</ul>`)}
      ${sel ? panel(`Documentation readiness · ${rname(sel)}`, `<ul class="list">${ev.map(e => `<li><span class="sevdot t${e.gap ? 1 : 0}"></span><div class="grow small"><b>${esc(e.s)}</b><div class="${e.gap ? "t-urg" : "faint"}">${esc(e.ok || e.gap)}</div></div></li>`).join("")}</ul><div class="panel-b faint tiny">Evidence is pulled from the chart to save the MDS coordinator lookback time. The coordinator completes and signs every item; Facet Care never codes the MDS.</div>`, `<a class="btn sm" href="#r-${sel.id}">Open chart</a>`) : ""}
    </div></div>`;
}

// ---------- 5. Morning meeting report ----------
function standupData() {
  const since = Date.now() - DAY;
  const inc = S.events.filter(e => e.type === "incident" && e.ts > since);
  const coc = [...new Set(allAlerts().filter(a => a.tier >= 2).map(a => a.rid))].map(id => ({ r: S.res[id], a: alertsFor(S.res[id])[0] }));
  const admits = residents().filter(r => r.admit && dayN(r.admit) <= 3);
  const newOrders = residents().flatMap(r => (r.orders || []).filter(o => !o.verified).map(o => ({ r, o })));
  const refused = Object.values(S.mar).filter(x => ["Refused", "Held"].includes(x.status) && x.ts > since).map(x => ({ r: S.res[x.rid], x })).filter(x => x.r);
  const inf = infectionLine(), wounds = woundList().filter(w => w.status === "Worsening"), wts = residents().map(r => ({ r, c: wtChange(r, 30) })).filter(x => x.c && Math.abs(x.c.pct) >= 5);
  const shifts = shiftsAll().filter(s => s.date === todayKey() && s.status !== "Filled"), desk = deskItems().filter(d => d.status !== "Resolved" && d.pri === "High");
  return { inc, coc, admits, newOrders, refused, inf, wounds, wts, shifts, desk };
}
function standupSections(D) {
  return [
    ["Falls and incidents (24 h)", D.inc.map(e => `${rname(S.res[e.rid] || {})} ${rloc(S.res[e.rid] || {})}: ${e.data.kind}${e.data.injury ? ", " + e.data.injury : ""}`)],
    ["Changes in condition", D.coc.map(x => `${rname(x.r)} ${rloc(x.r)}: ${x.a ? x.a.label + " — " + x.a.detail : ""}`)],
    ["Admissions (72 h)", D.admits.map(r => `${rname(r)} ${rloc(r)} · ${r.payer || ""} · ${(r.dx || [])[0] || ""}`)],
    ["New orders to verify", D.newOrders.map(x => `${rname(x.r)}: ${x.o.text}`)],
    ["Refused or held medications (24 h)", D.refused.map(x => `${rname(x.r)}: ${x.x.med} — ${x.x.status}${x.x.reason ? " (" + x.x.reason + ")" : ""}`)],
    ["Infection watch", D.inf.list.map(x => `${rname(x.r)} ${hallName(x.r.hall)}: ${x.f.join("; ")}`).concat(D.inf.clusters.map(c => `POSSIBLE CLUSTER: ${c.n} residents, ${c.site.toLowerCase()}, ${hallName(c.hall)}`))],
    ["Worsening wounds", D.wounds.map(w => `${rname(w.r)}: ${w.site} +${w.chg}%`)],
    ["Weight changes ≥5% (30 d)", D.wts.map(x => `${rname(x.r)}: ${x.c.d > 0 ? "+" : ""}${x.c.d} lb (${x.c.pct}%)`)],
    ["Staffing gaps today", D.shifts.map(s => `${s.shift} ${s.role} · ${hallName(s.hall)}`)],
    ["High-priority staff concerns", D.desk.map(d => `${d.cat}: ${d.text.slice(0, 100)}`)],
  ];
}
function standupView() {
  const D = standupData(), secs = standupSections(D);
  return `<div class="page"><div class="page-head"><div><h1>Morning Meeting</h1><div class="sub">The clinical stand-up report, built from the last 24 hours. No report to run.</div></div><div class="actions">${S.sample ? `<button class="btn" data-act="standupai">${I.spark} 60-second summary</button>` : ""}<button class="btn pri" data-act="standupdl">Download report</button></div></div>
    ${S.standupAi ? `<div class="tipbox small">${md(S.standupAi)}</div>` : ""}
    <div class="standup">${secs.map(([t, items]) => `<section class="panel"><div class="panel-h"><h2>${esc(t)}</h2><div class="r"><span class="chip ${items.length ? "attn" : "ok"}">${items.length}</span></div></div><ul class="list">${items.map(i => `<li class="small">${esc(i)}</li>`).join("") || `<li class="faint small">None</li>`}</ul></section>`).join("")}</div></div>`;
}
function standupHtml() {
  const secs = standupSections(standupData());
  return `<!doctype html><meta charset="utf-8"><title>Morning Meeting ${todayKey()}</title><style>body{font:14px/1.5 system-ui,sans-serif;max-width:820px;margin:24px auto;padding:0 16px;color:#172b49}h1{margin:0}h2{font-size:15px;margin:18px 0 6px;border-bottom:1px solid #ccd;padding-bottom:4px}li{margin:2px 0}.f{color:#667;font-size:12px}</style><h1>${esc(S.cfg.name)} · Morning Meeting</h1><div class="f">${new Date().toLocaleString()} · generated by Facet Care · fictional demonstration data</div>${secs.map(([t, it]) => `<h2>${esc(t)} (${it.length})</h2>${it.length ? `<ul>${it.map(i => `<li>${esc(i)}</li>`).join("")}</ul>` : `<div class="f">None</div>`}`).join("")}`;
}

// ---------- 6. Plain-language resident search ----------
function smartMatch(q) {
  const l = q.toLowerCase(); let m = null, label = "";
  const num = (l.match(/(?:over|above|>|greater than)\s*(\d+)/) || [])[1], under = (l.match(/(?:under|below|<|less than)\s*(\d+)/) || [])[1];
  if (/diabet|insulin/.test(l)) { m = r => activeMeds(r).some(m => /insulin|biguanide|antihypoglycemic/i.test(m.cls)); label = "on diabetes medications"; }
  else if (/\bbg\b|blood sugar|glucose/.test(l) && (num || under)) { m = r => { const v = latestV(r).bg; return v && (num ? +v.v > +num : +v.v < +under); }; label = `BG ${num ? "over " + num : "under " + under}`; }
  else if (/fall/.test(l)) { m = r => fallRisk(r).tier >= 2; label = "at high fall risk"; }
  else if (/wound|ulcer|pressure/.test(l)) { m = r => (r.treatments || []).some(t => WOUNDRX.test(t.text)); label = "with wounds"; }
  else if (/antibiotic|infect/.test(l)) { m = r => infectionLine().list.some(x => x.r.id === r.id); label = "on infection watch"; }
  else if (/heart failure|chf/.test(l)) { m = r => /heart failure|chf/i.test((r.dx || []).join(" ")); label = "with heart failure"; }
  else if (/dementia|alzheimer|memory/.test(l)) { m = r => /dementia|alzheimer/i.test((r.dx || []).join(" ")); label = "with dementia"; }
  else if (/\bdnr\b/.test(l)) { m = r => /dnr/i.test(r.code || ""); label = "DNR"; }
  else if (/full code/.test(l)) { m = r => /full/i.test(r.code || ""); label = "full code"; }
  else if (/anticoag|blood thinner|warfarin|apixaban/.test(l)) { m = r => activeMeds(r).some(m => /anticoag/i.test(m.cls)); label = "on blood thinners"; }
  else if (/new admi|admitted/.test(l)) { m = r => r.admit && dayN(r.admit) <= 14; label = "admitted in the last 14 days"; }
  if (!m) return null;
  const h = halls().find(h => l.includes(h.name.toLowerCase().replace(" hall", "")));
  return { label: label + (h ? " on " + h.name : ""), list: residents(h ? h.id : null).filter(m) };
}

// ======================================================================
// Admissions, auto care-plan suggestions, resident summary co-pilot and
// the documentation checker. Fictional data only; licensed staff decide.
// ======================================================================

// ---------- care plan library (suggestions only; RN accepts) ----------
const CP_LIB = [
  { k: "falls", test: (r, x) => /high|moderate/i.test(r.fallRisk || "") || (x.morse && x.morse >= 25) || incidentsFor(r.id, 90 * DAY).some(e => e.data.kind === "Fall"), problem: "Risk for falls", goal: "Free from fall with injury through next review", interventions: "Bed in low position, call light and personal items within reach, non-skid footwear, toileting schedule every 2 hours, review fall-risk medications with pharmacist" },
  { k: "skin", test: (r, x) => (x.braden && x.braden <= 18) || (r.treatments || []).some(t => WOUNDRX.test(t.text)) || /lift|total|bed/i.test(r.mobility || ""), problem: "Risk for impaired skin integrity", goal: "Skin remains intact; existing wounds show measurable healing", interventions: "Reposition at least every 2 hours, pressure-redistribution mattress, float heels, keep skin clean and dry, weekly skin check, dietitian referral if intake under 50%" },
  { k: "dm", test: r => /diabet/i.test((r.dx || []).join(" ")), problem: "Diabetes mellitus: risk for unstable blood glucose", goal: "Blood glucose within ordered range; no hypoglycemic episodes", interventions: "Fingerstick before meals and at bedtime per order, hypoglycemia protocol (Rule of 15), consistent-carbohydrate diet, foot checks daily" },
  { k: "chf", test: r => /heart failure|chf/i.test((r.dx || []).join(" ")), problem: "Heart failure: risk for fluid overload", goal: "No weight gain over 3 lb in 2 days or 5 lb in a week; breathing at baseline", interventions: "Daily weight before breakfast, fluid and sodium restriction per order, monitor for edema and shortness of breath, notify provider per weight parameters" },
  { k: "dementia", test: r => /dementia|alzheimer/i.test((r.dx || []).join(" ") + " " + (r.cognition || "")), problem: "Impaired cognition (dementia)", goal: "Maintains safety and participates in meaningful activity daily", interventions: "Consistent caregivers, simple one-step cues, structured routine, approach from the front, redirect rather than confront, monitor for pain and unmet needs" },
  { k: "elope", test: (r, x) => x.elope && x.elope >= 3, problem: "Risk for elopement", goal: "Remains safely within the facility", interventions: "Door alarm or wander bracelet per policy, photo on file at entrances, scheduled activities during peak exit-seeking times, every-30-minute checks while at risk" },
  { k: "pain", test: (r, x) => (latestV(r).pain && +latestV(r).pain.v >= 4) || (x.painad && x.painad >= 4) || activeMeds(r).some(m => /opioid/i.test(m.cls)), problem: "Chronic pain", goal: "Reports pain at an acceptable level and participates in daily activities", interventions: "Assess pain each shift with the right scale, give medications as ordered, reassess PRN effect within 1 hour, non-drug comfort measures" },
  { k: "anticoag", test: r => activeMeds(r).some(m => /anticoag/i.test(m.cls)), problem: "Risk for bleeding (anticoagulant therapy)", goal: "No signs of abnormal bleeding", interventions: "Monitor for bruising, bleeding gums, dark stools; fall precautions; labs per order; report bleeding to provider" },
  { k: "psych", test: r => activeMeds(r).some(m => /antipsychotic|benzodiazepine/i.test(m.cls)), problem: "Psychotropic medication use", goal: "Lowest effective dose; target behaviors decrease", interventions: "Document target behaviors each shift, monitor side effects, monthly pharmacist review, gradual dose reduction review per regulation" },
];
function udaScores(r) { const g = t => ((S.udas || {})[`${r.id}_${t}`] || {}).score; return { morse: g("morse"), braden: g("braden"), painad: g("painad"), elope: g("elope") }; }
function cpSuggest(r) { const x = udaScores(r), have = (r.carePlan || []).map(c => (c.problem || "").toLowerCase()); return CP_LIB.filter(c => { try { return c.test(r, x); } catch { return false; } }).filter(c => !have.some(h => h.includes(c.problem.toLowerCase().split(/[:(]/)[0].trim().slice(0, 18)))); }
function cpPanel(hall) {
  const list = residents(hall).map(r => ({ r, s: cpSuggest(r) })).filter(x => x.s.length);
  return `<section class="panel role-panel"><div class="panel-h"><h2>Care plan suggestions</h2><div class="r faint tiny">From UDAs, falls, wounds, diagnoses and meds · RN reviews and accepts</div></div><ul class="list">${list.slice(0, 6).map(x => `<li><div class="grow small"><b>${esc(rname(x.r))}</b> · ${esc(rloc(x.r))}<div class="why">${x.s.map(c => `<span class="chip">${esc(c.problem)}</span>`).join(" ")}</div></div><button class="btn sm pri" data-act="cpreview" data-rid="${x.r.id}">Review</button></li>`).join("") || `<li class="muted small">Every care plan matches the current risks.</li>`}</ul></section>`;
}
function cpModal(rid) {
  const r = S.res[rid], s = cpSuggest(r);
  openModal("Care plan suggestions", `<div class="stack"><div class="note-box"><b>${esc(rname(r))} · ${esc(rloc(r))}</b><br><span class="small muted">These problems match the chart but aren't on the care plan yet. Check the ones to add and edit the wording to fit this resident.</span></div>
    ${s.map((c, i) => `<fieldset class="uda-q"><legend><label class="chk"><input type="checkbox" id="cp-on-${i}" checked> ${esc(c.problem)}</label></legend><label class="field"><span class="tiny">Goal</span><input id="cp-g-${i}" value="${esc(c.goal)}"></label><label class="field"><span class="tiny">Interventions</span><textarea id="cp-i-${i}" rows="3">${esc(c.interventions)}</textarea></label></fieldset>`).join("") || `<p class="muted">No suggestions.</p>`}</div>`,
    `<button class="btn" data-act="close">Cancel</button>${s.length ? `<button class="btn pri" data-act="cpaccept" data-rid="${rid}">Add to care plan</button>` : ""}`, true);
}

// ---------- admissions ----------
function openBeds(hallId) {
  const h = halls().find(x => x.id === hallId); if (!h) return []; const taken = new Set(residents(hallId).map(r => r.room + r.bed)); const out = [];
  if (Array.isArray(h.rooms) && h.rooms.length) { for (const room of h.rooms) if (!taken.has(room + "A")) out.push(room + "-A"); for (const b of h.extraBeds || []) if (!taken.has(b.replace("-", ""))) out.push(b); return out.slice(0, 12); }
  const rooms = Math.ceil(Math.max(h.capacity || 20, residents(hallId).length) / 2) + 2;
  for (let i = 1; i <= rooms; i++) for (const b of ["A", "B"]) { const room = String(+hallId + i); if (!taken.has(room + b) && out.length < 12) out.push(room + "-" + b); }
  return out;
}
const ADM_STEPS = ["Resident", "Allergies & meds", "Risks & function", "Care plan", "Review"];
function admitView() {
  if (!["rn", "leader"].includes(roleKind()) && S.session.role !== "LPN") return `<div class="page"><h1>Admissions</h1><p class="muted">Admissions are completed by licensed nurses.</p></div>`;
  const A = S.adm = S.adm || { step: 0, d: { hall: myHall(), payer: "Medicare A", code: "Full Code", sex: "F", allergies: [], meds: [], dx: "", diet: "Regular", mobility: "Assist x1 with walker", cognition: "Alert, oriented x3", fallRisk: "Moderate", adl: { bathing: "Assist x1", dressing: "Assist x1", toileting: "Assist x1", eating: "Independent", transfers: "Assist x1" } } };
  const d = A.d, step = A.step;
  const head = `<div class="page-head"><div><h1>New admission</h1><div class="sub">One guided flow: face sheet, allergies, medication reconciliation, risks, baseline care plan and first assessments</div></div><div class="actions"><button class="btn" data-act="admreset">Start over</button></div></div>
    <ol class="steps">${ADM_STEPS.map((s, i) => `<li class="${i < step ? "done" : i === step ? "cur" : ""}"><span>${i + 1}</span>${esc(s)}</li>`).join("")}</ol>`;
  let body = "";
  if (step === 0) body = `<div class="fields2"><label class="field"><span>First name</span><input id="ad-first" value="${esc(d.first || "")}"></label><label class="field"><span>Last name</span><input id="ad-last" value="${esc(d.last || "")}"></label>
    <label class="field"><span>Date of birth</span><input id="ad-dob" type="date" value="${esc(d.dob || "1942-05-14")}"></label><label class="field"><span>Sex</span><select id="ad-sex">${["F", "M"].map(x => `<option ${d.sex === x ? "selected" : ""}>${x}</option>`).join("")}</select></label>
    <label class="field"><span>Hall</span><select id="ad-hall" data-act="admhall">${halls().map(h => `<option value="${h.id}" ${d.hall === h.id ? "selected" : ""}>${esc(h.name)} · ${residents(h.id).length}/${h.capacity}</option>`).join("")}</select></label><label class="field"><span>Room and bed</span><select id="ad-bed" data-fresh="1">${openBeds(d.hall).map((b, i) => `<option ${d.bed === b || (!d.bed && i === 0) ? "selected" : ""}>${b}</option>`).join("") || "<option>No open beds</option>"}</select></label>
    <label class="field"><span>Payer</span><select id="ad-payer">${["Medicare A", "Medicare Advantage", "Medicaid", "Private pay", "Hospice"].map(x => `<option ${d.payer === x ? "selected" : ""}>${x}</option>`).join("")}</select></label><label class="field"><span>Code status</span><select id="ad-code">${["Full Code", "DNR", "DNR/DNI", "Comfort care"].map(x => `<option ${d.code === x ? "selected" : ""}>${x}</option>`).join("")}</select></label>
    <label class="field"><span>Attending physician</span><input id="ad-doc" value="${esc(d.doc || "Dr. Sunita Rao, DO")}"></label><label class="field"><span>Coming from</span><input id="ad-from" value="${esc(d.from || "Riverbend General Hospital (fictional)")}"></label></div>
    <label class="field"><span>Admitting diagnoses <i class="faint">(one per line)</i></span><textarea id="ad-dx" rows="3" placeholder="e.g. Congestive heart failure&#10;Type 2 diabetes">${esc(d.dx)}</textarea></label>`;
  if (step === 1) { const flags = d.meds.map((m, i) => ({ i, f: medFlags({ ...d, id: "new", allergies: d.allergies, meds: d.meds.map((x, j) => ({ ...x, generic: x.name.toLowerCase(), id: "n" + j, status: "active" })) }, { ...m, generic: m.name.toLowerCase(), id: "n" + i }) })).filter(x => x.f.length);
    body = `<label class="field"><span>Allergies <i class="faint">(comma separated, or NKDA)</i></span><input id="ad-all" value="${esc(d.allergies.join(", "))}" placeholder="e.g. Penicillin, Sulfa drugs"></label>
    <div class="panel" style="margin:0"><div class="panel-h"><h2>Medication reconciliation</h2><div class="r faint tiny">From the hospital discharge list. Every med is checked against allergies and duplicates.</div></div><div class="panel-b stack">
      <div class="medrec-add"><input id="mr-name" data-fresh="1" placeholder="Medication (e.g. Furosemide)"><input id="mr-dose" data-fresh="1" placeholder="Dose (e.g. 40 mg)"><select id="mr-freq">${["Daily", "BID", "TID", "QHS", "PRN"].map(x => `<option>${x}</option>`).join("")}</select><select id="mr-cls" data-fresh="1"><option value="">Class (optional)</option>${["Loop diuretic", "Insulin", "Anticoagulant", "Opioid", "Benzodiazepine", "Antipsychotic", "SSRI", "Statin", "Beta blocker", "ACE inhibitor", "Analgesic (APAP)", "Laxative", "Penicillin antibiotic", "Cephalosporin"].map(x => `<option>${x}</option>`).join("")}</select><button class="btn" data-act="mradd">Add</button></div>
      <table class="tbl" style="min-width:0"><thead><tr><th>Medication</th><th>Dose</th><th>Frequency</th><th>Decision</th><th></th></tr></thead><tbody>${d.meds.map((m, i) => { const fl = (flags.find(x => x.i === i) || { f: [] }).f; return `<tr><td><b>${esc(m.name)}</b>${fl.map(f => `<div class="tiny ${f.lvl === "block" ? "t-emerg" : "t-urg"}">${esc(f.text)}</div>`).join("")}</td><td>${esc(m.dose)}</td><td>${esc(m.freq)}</td><td><select data-act="mrdec" data-i="${i}">${["Continue", "Hold — clarify", "Discontinue"].map(x => `<option ${m.dec === x ? "selected" : ""}>${x}</option>`).join("")}</select></td><td><button class="btn sm" data-act="mrdel" data-i="${i}">Remove</button></td></tr>`; }).join("") || `<tr><td colspan="5" class="muted small">No medications added yet.</td></tr>`}</tbody></table>
      <div class="faint tiny">Decisions are pending provider confirmation. Nothing reaches the eMAR until orders are verified.</div></div></div>`; }
  if (step === 2) body = `<div class="fields2"><label class="field"><span>Mobility</span><select id="ad-mob">${["Independent", "Independent with walker", "Assist x1 with walker", "Extensive assist x1, wheelchair", "Mechanical lift x2", "Bedfast"].map(x => `<option ${d.mobility === x ? "selected" : ""}>${x}</option>`).join("")}</select></label><label class="field"><span>Cognition</span><select id="ad-cog">${["Alert, oriented x3", "Mild cognitive impairment", "Moderate dementia", "Severe dementia"].map(x => `<option ${d.cognition === x ? "selected" : ""}>${x}</option>`).join("")}</select></label>
    <label class="field"><span>Fall risk (initial)</span><select id="ad-fall">${["Low", "Moderate", "High"].map(x => `<option ${d.fallRisk === x ? "selected" : ""}>${x}</option>`).join("")}</select></label><label class="field"><span>Diet</span><select id="ad-diet">${["Regular", "Consistent carbohydrate", "2 g sodium, 1.5 L fluid", "Mechanical soft", "Pureed, nectar-thick liquids"].map(x => `<option ${d.diet === x ? "selected" : ""}>${x}</option>`).join("")}</select></label></div>
    <div class="fields3">${Object.entries(d.adl).map(([k, v]) => `<label class="field"><span>${k[0].toUpperCase() + k.slice(1)}</span><select id="ad-adl-${k}">${["Independent", "Set-up", "Assist x1", "Extensive assist", "Total assist", "Mechanical lift x2"].map(x => `<option ${v === x ? "selected" : ""}>${x}</option>`).join("")}</select></label>`).join("")}</div>
    <label class="chk"><input type="checkbox" id="ad-skin" ${d.skin ? "checked" : ""}> Skin issue found on admission skin check (will create a wound record)</label><input id="ad-skintxt" placeholder="e.g. Stage 2 pressure injury, sacrum, 2.0 x 1.5 cm" value="${esc(d.skintxt || "")}">`;
  if (step === 3) { const r = admitDraftResident(); const s = CP_LIB.filter(c => { try { return c.test(r, {}); } catch { return false; } });
    d.cp = d.cp || s.map(c => ({ problem: c.problem, goal: c.goal, interventions: c.interventions, on: true }));
    body = `<p class="small muted">Baseline care plan, required within 48 hours of admission. Suggested from the diagnoses, medications and risks you entered. Edit anything, uncheck what doesn't apply.</p>${d.cp.map((c, i) => `<fieldset class="uda-q"><legend><label class="chk"><input type="checkbox" data-act="admcp" data-i="${i}" ${c.on ? "checked" : ""}> ${esc(c.problem)}</label></legend><label class="field"><span class="tiny">Goal</span><input id="adcp-g-${i}" value="${esc(c.goal)}"></label><label class="field"><span class="tiny">Interventions</span><textarea id="adcp-i-${i}" rows="2">${esc(c.interventions)}</textarea></label></fieldset>`).join("") || `<p class="muted">No suggestions. Add problems on the resident's care plan after admission.</p>`}`; }
  if (step === 4) { const r = admitDraftResident(); body = `<div class="grid g2" style="align-items:start"><div class="stack small"><div><b>${esc(r.first)} ${esc(r.last)}</b> · ${esc(r.room)}-${esc(r.bed)} · ${esc(hallName(r.hall))}</div><div>${esc(r.payer)} · ${esc(r.code)} · ${esc(r.physician.name)}</div><div>Allergies: ${esc(r.allergies.join(", ") || "NKDA")}</div><div>Diagnoses: ${esc(r.dx.join("; ") || "—")}</div><div>${esc(r.mobility)} · ${esc(r.cognition)} · fall risk ${esc(r.fallRisk)}</div><div>Medications: ${d.meds.length} reconciled (${d.meds.filter(m => m.dec !== "Continue").length} held or stopped)</div><div>Care plan problems: ${(d.cp || []).filter(c => c.on).length}</div></div>
    <div class="note-box small"><b>Admitting creates automatically</b><ul style="margin:6px 0 0;padding-left:18px"><li>The resident's face sheet and baseline care plan</li><li>Tasks: admission assessment, Morse and Braden today${/dementia/i.test(r.cognition) ? ", PAINAD and elopement screen" : ""}, provider to confirm med orders, family welcome call, 48-hour care plan sign-off</li>${d.skin ? "<li>A wound record from the admission skin check</li>" : ""}<li>An admission note and an entry in the Morning Meeting</li></ul></div></div>`; }
  return `<div class="page">${head}<section class="panel"><div class="panel-b stack" id="adm-body">${body}<div class="err" id="ad-err"></div></div><div class="panel-b" style="display:flex;gap:8px;justify-content:space-between;border-top:1px solid var(--line)"><button class="btn" data-act="admback" ${step === 0 ? "disabled" : ""}>Back</button>${step < 4 ? `<button class="btn pri" data-act="admnext">Continue</button>` : `<button class="btn pri" data-act="admsave">Admit resident</button>`}</div></section><p class="faint small">Demo only: enter fictional people. Real admissions require facility authorization and PCC or EHR integration.</p></div>`;
}
function admCollect() {
  const d = S.adm.d, g = id => { const e = $("#" + id); return e ? e.value.trim() : null; };
  if (S.adm.step === 0) { Object.assign(d, { first: g("ad-first"), last: g("ad-last"), dob: g("ad-dob"), sex: g("ad-sex"), hall: g("ad-hall"), bed: g("ad-bed"), payer: g("ad-payer"), code: g("ad-code"), doc: g("ad-doc"), from: g("ad-from"), dx: g("ad-dx") }); if (!d.first || !d.last) return "Enter the resident's first and last name."; if (!/\d+-[AB]/.test(d.bed || "")) return "Choose an open bed."; }
  if (S.adm.step === 1) { const a = g("ad-all"); d.allergies = !a || /nkda/i.test(a) ? [] : a.split(",").map(x => x.trim()).filter(Boolean); }
  if (S.adm.step === 2) { Object.assign(d, { mobility: g("ad-mob"), cognition: g("ad-cog"), fallRisk: g("ad-fall"), diet: g("ad-diet"), skin: $("#ad-skin").checked, skintxt: g("ad-skintxt") }); Object.keys(d.adl).forEach(k => d.adl[k] = g("ad-adl-" + k)); if (d.skin && !d.skintxt) return "Describe the skin issue, or uncheck it."; }
  if (S.adm.step === 3 && d.cp) d.cp.forEach((c, i) => { c.goal = g("adcp-g-" + i) || c.goal; c.interventions = g("adcp-i-" + i) || c.interventions; });
  return null;
}
function admitDraftResident() {
  const d = S.adm.d, [room, bed] = (d.bed || "-").split("-");
  const freqT = { Daily: ["09:00"], BID: ["09:00", "17:00"], TID: ["08:00", "12:00", "17:00"], QHS: ["21:00"], PRN: [] };
  return { first: d.first || "New", last: d.last || "Resident", sex: d.sex, dob: d.dob, hall: d.hall, room, bed, admit: todayKey(), payer: d.payer, code: d.code, allergies: d.allergies.length ? d.allergies : ["NKDA"], dx: (d.dx || "").split("\n").map(x => x.trim()).filter(Boolean), profile: d.payer === "Medicare A" ? "skilled rehab" : "long-term care", history: `Fictional demonstration admission from ${d.from || "hospital"}.`, physician: { name: d.doc || "Attending physician", phone: "(000) 555-0100" }, pharmacy: "Facility pharmacy (fictional)", diet: d.diet, mobility: d.mobility, fallRisk: d.fallRisk, cognition: d.cognition, behavior: "", adl: { ...d.adl }, contacts: [], carePlan: [], treatments: d.skin ? [{ id: "t-adm", text: d.skintxt + ": cleanse and dress per wound nurse; measure weekly", time: "09:00", active: true }] : [], orders: d.meds.length ? [{ id: "o-adm", text: `Admission medication reconciliation: ${d.meds.map(m => `${m.name} ${m.dose} ${m.freq} (${m.dec || "Continue"})`).join("; ")}`, by: d.doc || "Attending", ts: Date.now(), verified: false }] : [], labs: [], baseline: {}, params: { sbpLo: 90, sbpHi: 160, hrLo: 50, hrHi: 110, rrHi: 24, tempHi: 100.4, spo2Lo: 92, bgLo: 70, bgHi: 300, wtPct: 5 },
    meds: d.meds.filter(m => m.dec !== "Discontinue").map((m, i) => ({ id: "m" + (i + 1), key: "", name: m.name, generic: m.name.toLowerCase(), cls: m.cls || "", dose: m.dose, route: "PO", freq: m.freq, times: freqT[m.freq] || [], prn: m.freq === "PRN", indication: "", start: todayKey(), expires: todayKey(Date.now() + 90 * DAY), status: m.dec === "Hold — clarify" ? "on hold" : "pending verification" })), vitals: [], photo: null, fictional: true };
}

// ---------- resident summary co-pilot ----------
function findResident(q) {
  const l = q.toLowerCase(), room = (l.match(/\b(\d{3})-?\s?([ab])?\b/) || []);
  if (room[1]) { const hit = residents().filter(r => r.room === room[1] && (!room[2] || r.bed.toLowerCase() === room[2])); if (hit.length) return hit[0]; }
  let best = null; for (const r of residents()) { const ln = r.last.toLowerCase(), fn = r.first.toLowerCase(); if (new RegExp(`\\b${ln}\\b`).test(l) && (!best || new RegExp(`\\b${fn}\\b`).test(l))) best = r; }
  return best;
}
function residentSummary(r, days = 7) {
  const since = Date.now() - days * DAY, v = vitalsSorted(r).filter(x => x.ts > since), al = alertsFor(r), n2 = news2(r);
  const inc = S.events.filter(e => e.rid === r.id && e.type === "incident" && e.ts > since), notes = S.events.filter(e => e.rid === r.id && e.type === "note" && e.ts > since).sort((a, b) => b.ts - a.ts);
  const newM = activeMeds(r).filter(m => m.start && dayN(m.start) <= days), prn = Object.values(S.mar).filter(x => x.rid === r.id && x.prn && x.ts > since), ref = Object.values(S.mar).filter(x => x.rid === r.id && ["Refused", "Held"].includes(x.status) && x.ts > since);
  const w = wtChange(r, days), wd = woundList().filter(x => x.r.id === r.id), rh = rehospRisk(r), fr = fallRisk(r), open = tasksList(r.hall).filter(t => t.rid === r.id && !taskDoneRec(t));
  const lines = [];
  lines.push(`${rname(r)}, ${age(r.dob)}, ${rloc(r)} on ${hallName(r.hall)}. ${r.code}. ${(r.dx || []).slice(0, 3).join(", ")}.`);
  lines.push(al.length ? `Now: ${al.slice(0, 2).map(a => `${a.label} (${a.detail})`).join("; ")}${n2 ? `, NEWS2 ${n2.score}` : ""}.` : `Now: no active alerts${n2 ? `, NEWS2 ${n2.score}` : ""}.`);
  if (v.length) { const t = v.filter(x => x.temp).map(x => +x.temp), bp = v.filter(x => x.sbp).map(x => +x.sbp); lines.push(`Vitals (${v.length} sets): ${t.length ? `temp ${Math.min(...t)}–${Math.max(...t)}°F` : ""}${bp.length ? `, systolic ${Math.min(...bp)}–${Math.max(...bp)}` : ""}${w ? `, weight ${w.d > 0 ? "+" : ""}${w.d} lb` : ""}.`); }
  if (inc.length) lines.push(`Incidents: ${inc.map(e => `${e.data.kind} ${ago(e.ts)}`).join("; ")}.`);
  if (newM.length) lines.push(`New medications: ${newM.map(m => `${m.name} ${m.dose}`).join(", ")}.`);
  if (prn.length || ref.length) lines.push(`${prn.length ? `${prn.length} PRN doses` : ""}${prn.length && ref.length ? " and " : ""}${ref.length ? `${ref.length} doses refused or held` : ""} this week.`);
  if (wd.length) lines.push(`Wounds: ${wd.map(x => x.status === "New" ? `${x.site}, new, first measurement due` : `${x.site} ${x.status.toLowerCase()} (${x.chg > 0 ? "+" : ""}${x.chg}%)`).join("; ")}.`);
  if (rh.tier >= 2 || fr.tier >= 2) lines.push(`Risk: ${rh.tier >= 2 ? "rehospitalization (" + rh.f.slice(0, 2).join(", ") + ")" : ""}${rh.tier >= 2 && fr.tier >= 2 ? "; " : ""}${fr.tier >= 2 ? "falls (" + fr.f.slice(0, 2).join(", ") + ")" : ""}.`);
  if (notes[0]) lines.push(`Last note (${notes[0].data.kind}, ${ago(notes[0].ts)}): “${(notes[0].data.text || "").slice(0, 160)}${(notes[0].data.text || "").length > 160 ? "…" : ""}”`);
  if (open.length) lines.push(`Open tasks: ${open.slice(0, 4).map(t => t.title).join("; ")}.`);
  const cp = cpSuggest(r); if (cp.length) lines.push(`Care plan may be missing: ${cp.map(c => c.problem.split(":")[0]).join(", ")}.`);
  return lines;
}
function summaryModal(rid) {
  const r = S.res[rid], lines = residentSummary(r);
  openModal(`This week · ${rname(r)}`, `<div class="stack"><ul class="sum">${lines.map(l => `<li>${esc(l)}</li>`).join("")}</ul><div id="sum-ai"></div><div class="faint tiny">Built from the chart for the last 7 days. Verify anything you act on in the record.</div></div>`,
    `<button class="btn" data-act="sumspeak" data-rid="${rid}">🔊 Read aloud</button>${S.sample ? `<button class="btn" data-act="sumai" data-rid="${rid}">${I.spark} Narrative summary</button>` : ""}<button class="btn pri" data-act="close">Done</button>`, true);
}

// ---------- documentation checker ----------
const DOC_RULES = {
  "Fall documentation": [["Time found or time of fall", /\b\d{1,2}(:\d{2})?\s?(am|pm)?\b|at \d|time/i], ["Where and how the resident was found", /found|floor|position|lying|sitting|bathroom|bedside/i], ["Injury assessment", /injur|no injur|abrasion|skin tear|bruis|pain|range of motion|rom/i], ["Vital signs", /bp|blood pressure|pulse|hr\b|vital|\d{2,3}\/\d{2,3}|spo2|o2 sat/i], ["Neuro checks if unwitnessed or head strike", /neuro|pupil|perrl|loc|head strike|witnessed|hit (his|her|their) head|denies hitting/i], ["Provider notified", /provider|physician|dr\.|np\b|nurse practitioner|md\b|notified/i], ["Family or representative notified", /family|daughter|son|wife|husband|representative|poa|guardian/i], ["Immediate interventions", /low bed|mat|alarm|toilet|non-?skid|call light|intervention|assisted back/i]],
  "Change in condition": [["What changed and when it started", /onset|started|since|noted|change|new/i], ["Vital signs", /bp|blood pressure|pulse|hr\b|vital|\d{2,3}\/\d{2,3}|spo2|temp/i], ["Assessment findings", /assess|lung|breath|skin|alert|oriented|pain|abdomen/i], ["Provider notified and response", /provider|physician|dr\.|np\b|md\b|notified|order/i], ["Family or representative notified", /family|daughter|son|wife|husband|representative|poa/i], ["Follow-up plan", /monitor|recheck|follow|every|q\d|continue|will/i]],
  "Resident refusal": [["What was refused", /refus|declin/i], ["Reason given", /reason|states|said|because|reports/i], ["Education about risks", /educat|explain|inform|risk/i], ["Re-approach or alternatives", /re-?approach|later|offered|alternative|again/i], ["Provider or nurse notified", /provider|physician|nurse|notified|charge/i]],
  "PRN effectiveness": [["Medication and reason given", /given|administer|for\b/i], ["Effect reassessed", /effect|relief|pain (now|level)|\d\/10|improv|resolved|no change/i]],
  "Wound documentation": [["Measurements", /\d+(\.\d+)?\s?(x|by)\s?\d+(\.\d+)?|cm/i], ["Wound bed and drainage", /granul|slough|eschar|epitheli|exudate|drainage|serous/i], ["Treatment applied", /dress|cleans|applied|hydrocolloid|foam|treatment/i]],
  "Behavior documentation": [["Behavior observed", /behavior|agitat|yell|strik|wander|exit|resist/i], ["Possible trigger", /trigger|after|when|because|pain|toilet|noise/i], ["Interventions and response", /redirect|interven|offered|calm|response|effective/i]],
  "Pain assessment": [["Pain score and scale", /\d\/10|painad|score|scale/i], ["Location and quality", /location|back|knee|hip|ache|sharp|dull|burn/i], ["Intervention and reassessment", /given|reposition|reassess|effect|relief/i]],
};
function docCheck(kind, text) {
  const rules = DOC_RULES[kind] || [["Objective observation", /observ|noted|assess|vital|\d/i], ["Plan or follow-up", /monitor|continue|will|follow|plan|notify/i]];
  const t = text || ""; const missing = rules.filter(([, re]) => !re.test(t)).map(([l]) => l);
  if (/\b(seems|appears)\b.*\b(fine|ok)\b/i.test(t)) missing.push("Replace vague phrases like “seems fine” with what you observed");
  if (t.length < 60) missing.push("Note is very short for the record");
  return { missing, total: rules.length };
}

// ======================================================================
// Live workspace additions: Floor Plan, My Day, Morning Brief, Availability, live workload by hall,
// incident follow-through, and the /task and /escalate shortcuts in Messages.
// Everything here is calculated from the records in the app. Nothing is prescribed, signed or marked given.
// ======================================================================

// ---------- floor plan ----------
const FP_STATUS = { emerg: ["Emergency range", 3], urgent: ["Urgent review", 2], work: ["Work overdue", 1], steady: ["Steady", 0], occ: ["Occupied", 0], open: ["Open bed", 0] };
function floorModel() {
  const clinical = roleKind() !== "admin", over = {}, review = {}, late = {}, now = Date.now();
  if (clinical) {
    for (const t of tasksList()) { if (!t.rid) continue; if (taskState(t) === "overdue") over[t.rid] = (over[t.rid] || 0) + 1; if (taskNeedsReview(t)) review[t.rid] = (review[t.rid] || 0) + 1; }
    if (can("meds")) for (const T of passTimes().filter(T => slotTs(T) <= now)) for (const i of passItems("all", T)) if (i.st === "Overdue") late[i.r.id] = (late[i.r.id] || 0) + 1;
  }
  const hs = halls().map(h => {
    const rs = residents(h.id), tiles = rs.map(r => {
      if (!clinical) return { r, room: r.room, k: "occ", why: [] };
      const al = alertsFor(r), tier = al.reduce((m, a) => Math.max(m, a.tier), 0), why = [];
      if (tier >= 2 && al[0]) why.push(al[0].label);
      if (late[r.id]) why.push(`${late[r.id]} dose${late[r.id] > 1 ? "s" : ""} past the window`);
      if (over[r.id]) why.push(`${over[r.id]} task${over[r.id] > 1 ? "s" : ""} overdue`);
      if (review[r.id]) why.push(`${review[r.id]} waiting for nurse review`);
      const k = tier >= 3 ? "emerg" : tier === 2 ? "urgent" : (late[r.id] || over[r.id] || review[r.id]) ? "work" : "steady";
      const flags = []; if (r.hospital && now - r.hospital.returned < 3 * DAY) flags.push("Back from hospital"); if (r.admit && dayN(r.admit) >= 0 && dayN(r.admit) <= 3) flags.push("New admission");
      return { r, room: r.room, k, why, flags };
    });
    const openN = Math.max(0, (+h.capacity || rs.length) - rs.length);
    const nums = tiles.map(t => parseInt(t.room, 10)).filter(n => !isNaN(n)); const used = new Set(tiles.map(t => String(t.room))); let openRooms = [];
    if (nums.length) { for (let n = Math.min(...nums); n <= Math.max(...nums) && openRooms.length < openN; n++) if (!used.has(String(n))) openRooms.push(String(n)); }
    while (openRooms.length < openN) openRooms.push("");
    const all = [...tiles, ...openRooms.map(room => ({ r: null, room, k: "open", why: [] }))].sort((a, b) => (a.room === "") - (b.room === "") || String(a.room).localeCompare(String(b.room), undefined, { numeric: true }));
    return { h, tiles: all, census: rs.length, nurse: staffList().filter(s => s.hall === h.id && ["RN", "LPN"].includes(s.role)).map(s => s.name.replace(/,.*/, "")) };
  });
  const count = k => hs.reduce((s, x) => s + x.tiles.filter(t => t.k === k).length, 0);
  return { hs, clinical, count };
}
function floorplanView() {
  const M = floorModel(), f = S.fpFilter || "all", keys = M.clinical ? ["emerg", "urgent", "work", "steady", "open"] : ["occ", "open"];
  const show = t => f === "all" || t.k === f || (f === "attention" && ["emerg", "urgent", "work"].includes(t.k));
  const tile = t => t.r ? `<a class="fp-tile fp-${t.k} ${show(t) ? "" : "dim"}" href="#r-${t.r.id}" title="${esc(rname(t.r))} · ${esc(FP_STATUS[t.k][0])}${t.why.length ? ": " + esc(t.why.join("; ")) : ""}"><span class="fp-room">${esc(t.room)}</span><span class="fp-name">${esc(t.r.last || "")}${t.r.first ? ", " + esc(t.r.first[0]) : ""}</span>${t.why.length ? `<span class="fp-why">${esc(t.why[0])}</span>` : (t.flags || []).length ? `<span class="fp-why">${esc(t.flags[0])}</span>` : ""}</a>`
    : `<span class="fp-tile fp-open ${show(t) ? "" : "dim"}"><span class="fp-room">${esc(t.room || "—")}</span><span class="fp-name">Open bed</span></span>`;
  const attention = M.count("emerg") + M.count("urgent") + M.count("work");
  return `<div class="page floorplan"><div class="page-head"><div><h1>Floor Plan</h1><div class="sub">${M.clinical ? "Every room in the building, coloured by what needs attention right now. Select a room to open the resident." : "Occupancy by hall. Clinical status is shown to clinical roles only."}</div></div><div class="actions"><span class="tag info">Live · updates as staff chart</span></div></div>
    <div class="seg fp-legend" role="group" aria-label="Show">${[["all", "All rooms", null], ...(M.clinical ? [["attention", "Needs attention", attention]] : []), ...keys.map(k => [k, FP_STATUS[k][0], M.count(k)])].map(([k, l, n]) => `<button aria-pressed="${f === k}" data-act="fpfilter" data-k="${k}">${k !== "all" && k !== "attention" ? `<i class="fp-key fp-${k}"></i>` : ""}${esc(l)}${n != null ? ` <span class="ct">${n}</span>` : ""}</button>`).join("")}</div>
    <div class="fp-halls">${M.hs.map(x => `<section class="panel fp-hall" style="--c:${esc(x.h.color || "#42658c")}"><div class="panel-h"><h2>${gemDot(x.h)}${esc(x.h.name)}</h2><div class="r faint tiny">${esc(x.h.unit || "")} · ${x.census} of ${x.h.capacity || x.census} beds${x.nurse.length ? " · " + esc(x.nurse.join(", ")) : ""} <a class="btn sm ghost" href="#hall-${x.h.id}">Open hall</a></div></div><div class="panel-b"><div class="fp-grid">${x.tiles.map(tile).join("")}</div></div></section>`).join("")}</div>
    <div class="faint tiny">Fictional demonstration residents. Room numbers come from the resident records; the layout is a grid, not an architectural drawing.</div></div>`;
}

// ---------- my day ----------
function mydayView() {
  if (roleKind() === "admin") return `<div class="page"><h1>My Day</h1><p class="muted">My Day is built for floor roles. The Morning Brief has the facility view.</p><a class="btn" href="#brief">Open the Morning Brief</a></div>`;
  const hall = myHall(), m = shiftModel(hall), sh = shiftNow(), now = Date.now();
  const items = m.items || [], KIND = { start: "Start of shift", round: "Safety round", pass: "Med pass", task: "Task", carried: "Carried over", uda: "Assessment", prn: "PRN follow-up", ack: "Handoff", end: "End of shift" };
  const hours = []; for (let t = sh.start; t < sh.end; t += H) hours.push(t);
  const href = x => x.kind === "uda" ? "#udas" : x.kind === "ack" ? "#handoff" : x.href || (x.rid ? "#r-" + x.rid : "#myshift");
  const row = x => { const done = x.done >= 1, late = !done && x.due <= now, r = x.rid && S.res[x.rid];
    return `<li class="md-item ${done ? "done" : late ? "late" : ""}"><span class="md-tick" aria-hidden="true">${done ? "✓" : ""}</span><div class="grow"><div><span class="tag ${late ? "warn" : ""}">${esc(KIND[x.kind] || x.kind)}</span> <b>${esc(x.label)}</b></div><div class="faint tiny">${r && x.kind !== "uda" ? esc(rname(r)) + " · " + esc(rloc(r)) + " · " : ""}${x.kind === "pass" ? `${x.doneN} of ${x.total} documented${x.overdueN ? ` · ${x.overdueN} past the window` : ""}` : done ? "Done" : late ? `Was due ${fmtT(x.due)}` : `Due ${fmtT(x.due)}`}</div></div><a class="btn sm ${late ? "pri" : ""}" href="${href(x)}">${done ? "View" : "Open"}</a></li>`; };
  const doneN = items.filter(x => x.done >= 1).length, lateN = items.filter(x => x.done < 1 && x.due <= now).length, next = items.find(x => x.done < 1 && x.due > now);
  const blocks = hours.map(t => { const its = items.filter(x => x.due >= t && x.due < t + H), cur = now >= t && now < t + H;
    return `<section class="md-hour ${cur ? "now" : t + H <= now ? "past" : ""}"><div class="md-time"><b>${fmtT(t)}</b>${cur ? `<span class="tag info">Now</span>` : ""}</div><ul class="md-list">${its.map(row).join("") || `<li class="md-none faint small">Nothing scheduled</li>`}</ul></section>`; }).join("");
  const stray = items.filter(x => x.due < sh.start || x.due >= sh.end);
  return `<div class="page myday"><div class="page-head"><div><h1>My Day</h1><div class="sub">${esc(sh.name)} shift on ${esc(hallName(hall))}, ${fmtT(sh.start)} to ${fmtT(sh.end)}. Built from the med passes, tasks, assessments and check-off for your hall.</div></div><div class="actions"><a class="btn" href="#myshift">Command Center</a></div></div>
    <div class="stats"><div class="stat"><span class="label">Done</span><span class="v">${doneN} <small>of ${items.length}</small></span></div><div class="stat ${lateN ? "s2" : ""}"><span class="label">Past due</span><span class="v">${lateN}</span></div><div class="stat"><span class="label">Next up</span><span class="v md-next">${next ? esc(fmtT(next.due)) : "—"}</span><span class="faint tiny">${next ? esc(next.label.slice(0, 60)) : "Nothing else scheduled this shift"}</span></div><div class="stat"><span class="label">Residents needing review</span><span class="v">${new Set(allAlerts(hall).filter(a => a.tier >= 2).map(a => a.rid)).size}</span></div></div>
    <div class="md-line">${blocks}</div>
    ${stray.length ? panel("Outside this shift's hours", `<ul class="md-list" style="padding:0 16px 12px">${stray.map(row).join("")}</ul>`) : ""}
    <div class="faint tiny">Completing an item still happens where the work is charted (eMAR, Tasks, Assessments, Check-off). This page only puts your shift in order.</div></div>`;
}

// ---------- morning brief ----------
function briefData() {
  const L = leaderModel(), D = standupData(), sum = k => L.hs.reduce((s, h) => s + h[k], 0);
  const ex = [];
  D.coc.filter(x => x.r && x.a).forEach(x => ex.push({ rid: x.r.id, hall: x.r.hall, sev: x.a.tier, kind: "Change in condition", text: `${rname(x.r)} (${hallName(x.r.hall)} ${rloc(x.r)}): ${x.a.label} — ${x.a.detail}`, href: "#r-" + x.r.id }));
  D.inc.forEach(e => { const r = S.res[e.rid]; ex.push({ rid: r ? r.id : null, hall: r ? r.hall : null, sev: e.data.severity === "emergency" ? 3 : e.data.severity === "urgent" ? 2 : 1, kind: e.data.kind || "Incident", text: `${r ? rname(r) + " (" + hallName(r.hall) + "): " : ""}${e.data.title} · outcome: ${e.data.outcome || "pending"}`, href: "#incidents" }); });
  D.inf.clusters.forEach(c => ex.push({ hall: c.hall, sev: 2, kind: "Possible infection cluster", text: `${c.n} residents, ${String(c.site).toLowerCase()}, ${hallName(c.hall)}`, href: "#insights" }));
  D.wounds.forEach(w => ex.push({ rid: w.r.id, hall: w.r.hall, sev: 1, kind: "Worsening wound", text: `${rname(w.r)}: ${w.site} +${w.chg}%`, href: "#wounds" }));
  ex.sort((a, b) => b.sev - a.sev); ex.forEach(e => { e.key = briefKey(e); e.owner = briefOwner(e.key); });
  const review = tasksList().filter(taskNeedsReview).length; let highRisk = 0; try { highRisk = L.findings.filter(f => f.sev === 3).length; } catch {}
  const nums = { census: sum("census"), crit: sum("crit"), urgent: sum("urg"), late: sum("late"), over: sum("tasksOver"), review, incidents: D.inc.length, refused: D.refused.length, admits: D.admits.length, orders: D.newOrders.length, openShifts: D.shifts.length, approve: L.toApprove.length, desk: L.deskHigh.length, highRisk };
  return { L, D, ex, nums };
}
function briefText(B, names) {
  const n = B.nums, lines = [`${S.cfg.name} · Morning brief · ${new Date().toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" })}`, `Built ${fmtT(Date.now())} from the live chart. Fictional demonstration data.`, "",
    `Census ${n.census}. ${n.crit} in an emergency range, ${n.urgent} more need urgent review.`,
    `Follow-through: ${n.late} doses past the window, ${n.over} tasks overdue, ${n.review} waiting for nurse review.`,
    `Last 24 hours: ${n.incidents} incidents, ${n.refused} doses refused or held, ${n.admits} admissions in 72 hours, ${n.orders} orders to verify.`,
    `Staffing: ${n.openShifts} open shifts today, ${n.approve} pickup requests to approve. ${n.desk} high-priority staff concerns.`,
    `Survey readiness: ${n.highRisk} high-risk items open.`, ""];
  if (names) { lines.push("EXCEPTIONS FIRST"); (B.ex.length ? B.ex.slice(0, 12) : [{ kind: "None", text: "No exceptions right now." }]).forEach(e => lines.push(`- ${e.kind}: ${e.text}`)); lines.push(""); }
  lines.push("BY HALL"); B.L.hs.forEach(x => lines.push(`- ${x.h.name}: census ${x.census}, ${x.crit} emergency, ${x.urg} urgent, ${x.late} late doses, ${x.tasksOver} tasks overdue`));
  return lines.join("\n");
}
function briefView() {
  if (!isLeader()) return `<div class="page"><h1>Morning Brief</h1><p class="muted">The Morning Brief is for the Director of Nursing, the ADON and the Administrator.</p><a class="btn" href="#myshift">Back to my page</a></div>`;
  const B = briefData(), n = B.nums, nurse = roleKind() === "leader";
  const num = (l, v, sub, tone, href) => `<a class="stat ${v && tone ? "s" + tone : ""}" href="${href}"><span class="label">${l}</span><span class="v">${v}</span>${sub ? `<span class="faint tiny">${sub}</span>` : ""}</a>`;
  return `<div class="page brief"><div class="page-head"><div><h1>Morning Brief</h1><div class="sub">${new Date().toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" })} · built ${fmtT(Date.now())} from the live chart · exceptions first</div></div><div class="actions"><button class="btn" data-act="briefcopy">Copy as text</button><button class="btn" data-act="briefprint">Print</button>${nurse ? `<button class="btn pri" data-act="briefshare">Share the counts with staff</button>` : ""}</div></div>
    <section class="panel brief-lead"><div class="panel-b"><p>${esc(leaderBriefing(B.L))}</p>${(() => { const ev = evFor(S.session.sid, todayKey()); return ev.length ? `<div class="brief-day"><span class="label">Your day</span>${ev.map(e => `<a class="chip" href="#calendar"><b class="mono">${esc(e.start)}</b> ${esc(e.title)}</a>`).join("")}</div>` : ""; })()}</div></section>
    <div class="stats">${num("In an emergency range", n.crit, `${n.urgent} more need urgent review`, 3, "#monitor")}${num("Doses past the window", n.late, "facility-wide, today", 2, "#dashboard")}${num("Tasks overdue", n.over, `${n.review} waiting for nurse review`, 1, "#tasks")}${num("Incidents, 24 h", n.incidents, `${n.refused} doses refused or held`, 1, "#incidents")}${num("Open shifts today", n.openShifts, `${n.approve} pickup requests to approve`, 2, "#shifts")}${num("Survey high-risk items", n.highRisk, "open now", 3, "#survey")}</div>
    <div class="grid g2" style="align-items:start">
      ${panel("Exceptions first", listOr(B.ex.slice(0, 10).map(e => `<li class="stripe s${e.sev}"><div class="grow"><div><span class="tag ${e.sev >= 2 ? "bad" : "warn"}">${esc(e.kind)}</span></div><div class="small">${esc(e.text)}</div>${e.owner ? `<div class="faint tiny">Owned by ${esc(e.owner.assignee || e.owner.createdBy || "")}${taskDoneRec(e.owner) ? " · done" : " · follow-up task open"}</div>` : ""}</div>${!e.owner && can("tasks") ? `<button class="btn sm pri" data-act="briefown" data-k="${esc(e.key)}">Own it</button>` : ""}<a class="btn sm" href="${e.href}">Open</a></li>`), "No exceptions right now. The building is steady."), B.ex.length > 10 ? `<a class="btn sm ghost" href="#standup">${B.ex.length - 10} more in the Morning Meeting</a>` : "")}
      ${panel("By hall", `<div style="overflow-x:auto"><table class="tbl lead-tbl" style="min-width:0"><thead><tr><th>Hall</th><th>Census</th><th>Emergency</th><th>Urgent</th><th>Late doses</th><th>Overdue tasks</th></tr></thead><tbody>${B.L.hs.map(x => `<tr><td>${gemDot(x.h)}<a href="#hall-${x.h.id}"><b>${esc(x.h.name)}</b></a><div class="faint tiny">${esc(x.nurse.join(", ") || "No nurse assigned")}</div></td><td>${x.census}</td><td class="${x.crit ? "t-emerg" : "faint"}">${x.crit}</td><td class="${x.urg ? "t-urg" : "faint"}">${x.urg}</td><td class="${x.late ? "t-urg" : "faint"}">${x.late}</td><td class="${x.tasksOver ? "t-urg" : "faint"}">${x.tasksOver}</td></tr>`).join("")}</tbody></table></div>`, `<a class="btn sm ghost" href="#floorplan">Floor plan</a>`)}
    </div>
    <div class="grid g2" style="align-items:start">
      ${panel("Staffing and people", `<ul class="list">${[[n.openShifts, "open shifts today", "#shifts"], [n.approve, "shift pickup requests to approve", "#shifts"], [timeoffPending().length, "time-off requests to decide", "#availability"], [n.desk, "high-priority staff concerns on the Desk", "#desk"]].map(([v, l, h]) => `<li><span class="lead-n ${v ? "warn" : "zero"}">${v}</span><div class="grow small">${l}</div><a class="btn sm" href="${h}">Open</a></li>`).join("")}</ul>`)}
      ${panel("Before the meeting", `<ul class="list">${[[n.admits, "admissions in the last 72 hours", "#standup"], [n.orders, "new orders waiting to be verified", "#standup"], [n.refused, "doses refused or held in 24 hours", "#standup"], [n.highRisk, "high-risk survey items", "#survey"]].map(([v, l, h]) => `<li><span class="lead-n ${v ? "warn" : "zero"}">${v}</span><div class="grow small">${l}</div><a class="btn sm" href="${h}">Open</a></li>`).join("")}</ul>`, `<a class="btn sm pri" href="#standup">Open the Morning Meeting</a>`)}
    </div>
    ${panel("Handled in the last 24 hours", listOr(briefHandled().map(h => `<li><span class="md-tick" style="background:var(--accent);border-color:var(--accent);color:var(--accent-ink)">✓</span><div class="grow small"><b>${esc(h.t)}</b><div class="faint tiny">${esc(h.s)}</div></div><span class="faint tiny mono">${fmtT(h.ts)}</span></li>`), "Nothing was closed out in the last 24 hours."))}
    <div class="faint tiny">Delivery by e-mail or text message is not connected in this demonstration. Copy or print the brief, or share the counts (no resident names) as an announcement. Fictional demonstration data.</div></div>`;
}
function briefPrintHtml() { const B = briefData(); return `<!doctype html><meta charset="utf-8"><title>Morning brief ${todayKey()}</title><style>body{font:14px/1.55 Arial,sans-serif;max-width:780px;margin:24px auto;padding:0 16px;color:#172b49;white-space:pre-wrap}</style>${esc(briefText(B, true))}`; }

// ---------- availability and time off ----------
const TO_KINDS = ["Paid time off", "Unavailable", "Training or class"];
const timeoffAll = () => Object.entries(S.timeoff || {}).map(([id, d]) => ({ id, ...d })).filter(d => d.sid && (isLeader() || d.sid === S.session.sid)).sort((a, b) => String(a.from).localeCompare(String(b.from)));
const timeoffPending = () => isLeader() ? timeoffAll().filter(d => d.status === "Requested" && d.to >= todayKey()) : [];
const dayKeys = (from, to) => { const out = []; for (let t = new Date(from + "T12:00").getTime(), e = new Date(to + "T12:00").getTime(); t <= e && out.length < 31; t += DAY) out.push(todayKey(t)); return out; };
function weekStart(offset = 0) { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + offset * 7); return d.getTime(); }
function availabilityView() {
  const off = S.avWeek || 0, start = weekStart(off), days = Array.from({ length: 7 }, (_, i) => todayKey(start + i * DAY)), today = todayKey();
  const all = timeoffAll(), lead = isLeader(), people = lead ? staffList() : [S.staff[S.session.sid]].filter(Boolean);
  const sidOf = s => Object.keys(S.staff).find(id => S.staff[id] === s);
  const shifts = Object.entries(S.shifts || {}).map(([id, s]) => ({ id, ...s }));
  const cell = (sid, d) => { const to = all.find(x => x.sid === sid && x.from <= d && x.to >= d && ["Requested", "Approved"].includes(x.status)), pk = shifts.filter(s => s.filledBy === sid && s.date === d);
    return `<td class="${d === today ? "today" : ""}">${to ? `<span class="av-c ${to.status === "Approved" ? "off" : "req"}" title="${esc(to.kind)} · ${esc(to.status)}">${to.status === "Approved" ? "Off" : "Asked"}</span>` : ""}${pk.map(s => `<span class="av-c pick" title="Picked-up shift on ${esc(hallName(s.hall))}">${esc(s.shift)}</span>`).join("")}${!to && !pk.length ? `<span class="faint">·</span>` : ""}</td>`; };
  const open = d => shifts.filter(s => s.date === d && s.status !== "Filled").length;
  const mine = all.filter(x => x.sid === S.session.sid && x.to >= today), pend = timeoffPending();
  const reqRow = (x, decide, name) => `<li><div class="grow"><div><b>${decide || name ? esc(x.by) + " · " : ""}${esc(fmtD(x.from))}${x.to !== x.from ? " to " + esc(fmtD(x.to)) : ""}</b> <span class="tag ${x.status === "Approved" ? "info" : x.status === "Requested" ? "warn" : ""}">${esc(x.status)}</span></div><div class="faint tiny">${esc(x.kind)} · ${esc(x.shift || "Day")} shift${decide || name ? " · " + esc(x.role || "") + (x.hall ? " · " + esc(hallName(x.hall)) : "") : ""}${x.note ? " · " + esc(x.note) : ""}${x.decidedBy ? " · decided by " + esc(x.decidedBy) : ""}</div></div>${decide ? `<button class="btn sm pri" data-act="toapprove" data-id="${x.id}" data-cover="1">Approve and post cover</button><button class="btn sm" data-act="toapprove" data-id="${x.id}">Approve</button><button class="btn sm" data-act="todecline" data-id="${x.id}">Decline</button>` : x.status === "Requested" && x.sid === S.session.sid ? `<button class="btn sm" data-act="towithdraw" data-id="${x.id}">Withdraw</button>` : ""}</li>`;
  return `<div class="page avail"><div class="page-head"><div><h1>Availability</h1><div class="sub">${lead ? "Who has asked for time off, who is approved, and where cover is still open" : "Ask for time off, see the answer, and see the shifts you have picked up"}</div></div><div class="actions"><button class="btn" data-act="avweek" data-d="-1" ${off <= 0 ? "disabled" : ""}>Earlier</button><button class="btn" data-act="avweek" data-d="1" ${off >= 7 ? "disabled" : ""}>Later</button></div></div>
    <section class="panel"><div class="panel-h"><h2>Week of ${new Date(start).toLocaleDateString([], { month: "long", day: "numeric" })}</h2><div class="r faint tiny"><span class="av-c off">Off</span> approved · <span class="av-c req">Asked</span> waiting · <span class="av-c pick">Day</span> picked-up shift</div></div>
      <div style="overflow-x:auto"><table class="tbl av-tbl"><thead><tr><th>${lead ? "Staff" : "Me"}</th>${days.map(d => `<th class="${d === today ? "today" : ""}">${new Date(d + "T12:00").toLocaleDateString([], { weekday: "short" })}<div class="faint tiny">${new Date(d + "T12:00").toLocaleDateString([], { month: "short", day: "numeric" })}</div></th>`).join("")}</tr></thead>
      <tbody>${people.map(s => { const sid = sidOf(s); return `<tr><td><b>${esc(s.name.replace(/,.*/, ""))}</b><div class="faint tiny">${esc(s.role)}${s.hall ? " · " + esc(hallName(s.hall)) : ""}</div></td>${days.map(d => cell(sid, d)).join("")}</tr>`; }).join("")}
      <tr class="lead-total"><td><b>Open shifts</b><div class="faint tiny">still need cover</div></td>${days.map(d => `<td class="${d === today ? "today" : ""}">${open(d) ? `<a class="av-c open" href="#shifts">${open(d)}</a>` : `<span class="faint">0</span>`}</td>`).join("")}</tr></tbody></table></div>
      <div class="panel-b faint tiny">Regular rotas are not stored in this demonstration, so the grid shows time off and picked-up shifts only.</div></section>
    <div class="grid g2" style="align-items:start">
      ${lead ? panel(`Requests to decide (${pend.length})`, listOr(pend.map(x => reqRow(x, true)), "No time-off requests are waiting."), "") : panel("Ask for time off", `<form class="panel-b stack" data-form="tonew"><div class="fields2"><label class="field"><span>First day</span><input type="date" id="to-from" min="${today}" value="${todayKey(Date.now() + 7 * DAY)}" required></label><label class="field"><span>Last day</span><input type="date" id="to-to" min="${today}" value="${todayKey(Date.now() + 7 * DAY)}" required></label></div><div class="fields2"><label class="field"><span>Type</span><select id="to-kind">${TO_KINDS.map(k => `<option>${k}</option>`).join("")}</select></label><label class="field"><span>Shift you would normally work</span><select id="to-shift">${Object.keys(SHIFT_T).map(s => `<option>${s}</option>`).join("")}</select></label></div><label class="field"><span>Note for leadership (optional)</span><input type="text" id="to-note" maxlength="200" placeholder="Please don't include health details"></label><button class="btn pri" type="submit">Send request</button></form>`)}
      ${panel(lead ? "Decided and upcoming" : "My requests", listOr((lead ? all.filter(x => x.status !== "Requested" && x.to >= today) : mine).map(x => reqRow(x, false, lead)), lead ? "Nothing decided for the coming days." : "You have no time-off requests."))}
    </div></div>`;
}

// ---------- live workload by hall (leadership page) ----------
function liveWorkload(ft) {
  const rows = ft.map(x => { const staff = staffList().filter(s => s.hall === x.h.id && s.role !== "Administrator").length, load = x.crit * 5 + x.urg * 3 + x.late + x.tasksOver + (x.review || 0);
    const why = [x.crit ? `${x.crit} in an emergency range` : "", x.urg ? `${x.urg} urgent` : "", x.late ? `${x.late} late doses` : "", x.tasksOver ? `${x.tasksOver} tasks overdue` : "", x.review ? `${x.review} to review` : ""].filter(Boolean);
    return { x, staff, load, per: staff ? load / staff : load, why }; });
  const max = Math.max(1, ...rows.map(r => r.per)), top = [...rows].sort((a, b) => b.per - a.per)[0];
  return `<section class="panel live-load"><div class="panel-h"><h2>Live workload by hall</h2><div class="r"><span class="tag info">Live · updates as staff chart</span> <a class="btn sm ghost" href="#floorplan">Floor plan</a></div></div><div class="panel-b">
    ${rows.map(r => `<a class="ll-row" href="#hall-${r.x.h.id}"><span class="ll-name">${gemDot(r.x.h)}<b>${esc(r.x.h.name)}</b><span class="faint tiny">${r.staff} staff assigned</span></span><span class="ll-bar"><i style="width:${Math.max(2, Math.round(r.per / max * 100))}%" class="${r.x.crit ? "bad" : r.load ? "warn" : ""}"></i></span><span class="ll-why small ${r.load ? "" : "faint"}">${esc(r.why.join(" · ") || "Nothing waiting")}</span></a>`).join("")}
    <div class="small muted" style="margin-top:10px">${top && top.load ? `<b>Where a leader would help most:</b> <a href="#hall-${top.x.h.id}">${esc(top.x.h.name)}</a> — ${esc(top.why.join(", "))}, across ${top.staff} assigned staff.` : "No hall is carrying open exceptions right now."} Bars weigh open work against the staff assigned to the hall; emergency alerts count most.</div></div></section>`;
}

// ---------- incident follow-through ----------
function incidentSteps(e) {
  const r = S.res[e.rid] || {}, d = e.data || {}, n = d.notified || {};
  const evs = S.events.filter(x => x.rid === e.rid && x.id !== e.id && x.ts >= e.ts);
  const tasks = Object.values(S.tasks).filter(t => !t.cancelled && t.rid === e.rid && (t.incident === e.id || (t.createdAt || 0) >= e.ts));
  return [
    { k: "assess", label: "Assessment and vital signs recorded", done: !!(d.findings && d.vitals), src: "incident report" },
    { k: "provider", label: "Provider notified", done: !!n.provider || evs.some(x => x.type === "notify"), detail: !n.provider && evs.some(x => x.type === "notify") ? "from a provider notification in the chart" : "", mark: true, task: ["Physician call", "Notify the provider about the " + String(d.kind || "incident").toLowerCase()] },
    { k: "family", label: "Family or representative notified", done: !!n.family, mark: true, task: ["Family notification", "Notify the family about the " + String(d.kind || "incident").toLowerCase()] },
    { k: "don", label: "Director of Nursing notified", done: !!n.don, mark: true },
    { k: "note", label: "Follow-up nursing note written", done: evs.some(x => x.type === "note"), src: "chart", task: ["Documentation", "Write the follow-up note for the " + String(d.kind || "incident").toLowerCase()] },
    { k: "careplan", label: "Care plan reviewed since the incident", done: (r.carePlan || []).some(c => (c.ts || 0) >= e.ts) || evs.some(x => x.type === "careplan"), src: "care plan", task: [d.kind === "Fall" ? "Fall follow-up" : "Assessment", "Review the care plan after the " + String(d.kind || "incident").toLowerCase()] },
    { k: "tasks", label: "Follow-up tasks scheduled", done: tasks.length > 0, detail: tasks.length ? `${tasks.filter(t => taskDoneRec(t)).length} of ${tasks.length} done` : "", src: "tasks" },
    { k: "outcome", label: "Outcome recorded", done: !!d.outcome && d.outcome !== "Pending", src: "incident report" },
  ].map(s => ({ ...s, queued: !!s.task && tasks.some(t => t.incident === e.id && t.title === s.task[1]) }));   // a task for this step already exists
}
function incidentFollow(e) {
  const st = incidentSteps(e), done = st.filter(s => s.done).length, lic = canManageTask() && can("incidents"), missing = st.filter(s => !s.done && s.task && !s.queued);
  return `<div class="inc-follow"><div class="row-between"><b>Follow-through</b><span class="tag ${done === st.length ? "info" : "warn"}">${done} of ${st.length} steps</span></div>
    <ul class="inc-steps">${st.map(s => `<li class="${s.done ? "done" : ""}"><span class="md-tick" aria-hidden="true">${s.done ? "✓" : ""}</span><span class="grow">${esc(s.label)}${s.detail ? ` <span class="faint tiny">${esc(s.detail)}</span>` : ""}</span>${!s.done && s.mark && lic ? `<button class="btn sm" data-act="incmark" data-id="${e.id}" data-k="${s.k}">Record as done</button>` : `<span class="faint tiny">${s.done ? "" : s.queued ? "Task created" : "Not yet"}</span>`}</li>`).join("")}</ul>
    ${lic && missing.length ? `<button class="btn sm pri" data-act="inctasks" data-id="${e.id}">Create ${missing.length} task${missing.length > 1 ? "s" : ""} for the missing steps</button>` : ""}
    <div class="faint tiny" style="margin-top:6px">Steps are read from the incident report, the chart and the task list. A nurse records each one; nothing is marked done automatically.</div></div>`;
}

// ---------- /task and /escalate in Messages ----------
const SLASH_HELP = "Shortcuts: /task @name what to do by 14:00 · /escalate what is wrong";
async function slashCommand(t, ch) {
  const m = /^\/(task|escalate)\b\s*([\s\S]*)$/i.exec(t); if (!m || !m[2].trim()) { toast(SLASH_HELP, true); return false; }
  const cmd = m[1].toLowerCase(); let rest = m[2].trim(); const hall = ch && ch.startsWith("hall-") ? ch.slice(5) : (S.session.hall || null);
  const post = (text, extra) => S.db.doc("msgs/" + uid("m")).set({ ch, sid: S.session.sid, by: S.session.name, text: text.slice(0, 800), ts: Date.now(), urgent: false, ...extra });
  if (cmd === "escalate") {
    const ok = await write(async db => { await db.doc("desk/" + uid("d")).set({ cat: "Other", pri: "High", text: rest.slice(0, 2000), sid: S.session.sid, by: S.session.name, anon: false, ts: Date.now(), status: "Open", replies: [], from: "message", hall }); await post("Escalated to the DON & ADON Desk: " + rest, { urgent: true, esc: true }); }, "Escalated to the DON & ADON Desk");
    if (ok) audit("Escalated from a message", hall ? hallName(hall) : "Facility", rest.slice(0, 120)); return ok;
  }
  if (!can("tasks")) { toast("Your role can't create tasks. Use /escalate to send this to nursing leadership.", true); return false; }
  let due = null; const dm = /\s(?:by|due|at)\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm|a|p)?\s*$/i.exec(rest);
  if (dm) { let h = +dm[1]; const mi = +(dm[2] || 0), ap = (dm[3] || "").toLowerCase(); if (ap.startsWith("p") && h < 12) h += 12; if (ap.startsWith("a") && h === 12) h = 0; if (h > 23 || mi > 59) { toast("That time doesn't look right. Try: by 14:00 or by 2pm", true); return false; } due = `${pad(h)}:${pad(mi)}`; rest = rest.slice(0, dm.index).trim(); }
  let assignee = "";
  if (rest.startsWith("@")) { const words = rest.slice(1).split(/\s+/), people = staffList().filter(s => s.role !== "Administrator"), base = s => s.name.replace(/,.*/, "").toLowerCase();
    let hit = words.length > 1 ? people.filter(s => base(s) === (words[0] + " " + words[1]).toLowerCase()) : [], used = 2;
    if (hit.length !== 1) { hit = people.filter(s => base(s).split(" ")[0] === words[0].toLowerCase() || base(s).split(" ").slice(-1)[0] === words[0].toLowerCase()); used = 1; }
    if (hit.length !== 1) { toast(hit.length ? `More than one person matches @${words[0]}. Use the first and last name.` : `Nobody on staff matches @${words[0]}.`, true); return false; }
    assignee = hit[0].name; rest = words.slice(used).join(" ").trim(); }
  if (!rest) { toast(SLASH_HELP, true); return false; }
  if (!due) due = hhmm(Math.min(Date.now() + 2 * H, slotTs("23:59")));
  const id = uid("k"), title = rest.slice(0, 160);
  const ok = await write(async db => { await db.doc("tasks/" + id).set({ id, title, type: "Documentation", due, priority: "Routine", assignee: assignee || S.session.name, hall, recurring: false, date: todayKey(), done: {}, createdBy: by(), createdAt: Date.now(), from: "message", ch }); await post(`Task created${assignee ? " for " + assignee.replace(/,.*/, "") : ""}: ${title} · due ${fmtT(slotTs(due))}`, { task: id }); }, "Task created");
  if (ok) audit("Created task from a message", hall ? hallName(hall) : "Facility", title); return ok;
}

// ---------- charts ----------
function donut(parts, label) {
  const total = parts.reduce((s, p) => s + p.v, 0), R = 54, C = 2 * Math.PI * R; let acc = 0;
  const segs = total ? parts.filter(p => p.v).map(p => { const len = p.v / total * C, s = `<circle r="${R}" cx="70" cy="70" fill="none" stroke="${p.c}" stroke-width="20" stroke-dasharray="${len.toFixed(2)} ${(C - len).toFixed(2)}" stroke-dashoffset="${(-acc).toFixed(2)}" transform="rotate(-90 70 70)"><title>${esc(p.l)}: ${p.v}</title></circle>`; acc += len; return s; }).join("") : `<circle r="${R}" cx="70" cy="70" fill="none" stroke="var(--line)" stroke-width="20"/>`;
  return `<div class="donut"><svg viewBox="0 0 140 140" width="140" height="140" role="img" aria-label="${esc(label)}">${segs}<text x="70" y="68" text-anchor="middle" font-size="24" font-weight="700" fill="var(--ink)">${total}</text><text x="70" y="86" text-anchor="middle" font-size="10" fill="var(--ink-3)">today</text></svg><ul class="donut-key">${parts.map(p => `<li><i style="background:${p.c}"></i>${esc(p.l)} <b>${p.v}</b></li>`).join("")}</ul></div>`;
}
function performanceCharts() {
  const tl = tasksList(), cnt = f => tl.filter(f).length, st = t => taskStatus(t);
  const parts = [{ l: "Completed", v: cnt(t => st(t) === "Completed"), c: "var(--accent)" }, { l: "In progress or scheduled", v: cnt(t => ["In progress", "Scheduled", "Deferred"].includes(st(t))), c: "var(--ink-3)" }, { l: "Due now", v: cnt(t => st(t) === "Pending" && taskState(t) !== "overdue"), c: "var(--attn)" }, { l: "Overdue", v: cnt(t => st(t) === "Pending" && taskState(t) === "overdue"), c: "var(--urgent)" }, { l: "Waiting for nurse review", v: cnt(t => taskNeedsReview(t)), c: "var(--emerg)" }, { l: "Declined or unable", v: cnt(t => ["Declined", "Unable to complete"].includes(st(t))), c: "var(--line)" }];
  const inc = S.events.filter(e => e.type === "incident" && Date.now() - e.ts < 30 * DAY), buckets = Array.from({ length: 8 }, (_, i) => ({ l: `${pad(i * 3)}:00`, v: inc.filter(e => Math.floor(new Date(e.ts).getHours() / 3) === i).length })), bmax = Math.max(1, ...buckets.map(b => b.v));
  const passes = passTimes().filter(T => slotTs(T) <= Date.now());
  const byHall = halls().map(h => { let due = 0, doc = 0; passes.forEach(T => passItems(h.id, T).forEach(i => { due++; if (i.rec) doc++; })); const ts = tasksList(h.id).filter(t => taskDue(t) <= Date.now()), td = ts.filter(t => taskDoneRec(t)).length; return { h, med: due ? Math.round(doc / due * 100) : null, task: ts.length ? Math.round(td / ts.length * 100) : null, due, tn: ts.length }; });
  const bar = (v, n, unit) => v == null ? `<span class="faint small">Nothing due yet</span>` : `<span class="pf-bar"><i style="width:${v}%" class="${v < 70 ? "bad" : v < 90 ? "warn" : ""}"></i></span><b class="mono">${v}%</b> <span class="faint tiny">of ${n} ${unit}</span>`;
  return `<div class="grid g2">
    ${panel("Task outcomes today", `<div class="panel-b">${donut(parts, "Task outcomes today")}</div>`, `<a class="btn sm ghost" href="#tasks">Tasks</a>`)}
    ${panel("Incidents by time of day, last 30 days", `<div class="panel-b"><div class="pf-strip" role="img" aria-label="Incidents by time of day">${buckets.map(b => `<div><span class="pf-col"><i style="height:${Math.round(b.v / bmax * 100)}%"></i></span><b>${b.v}</b><span class="faint tiny">${b.l}</span></div>`).join("")}</div><div class="faint tiny">${inc.length} incident${inc.length === 1 ? "" : "s"} in three-hour blocks. Use it to time rounds and staffing, not to judge a shift.</div></div>`, `<a class="btn sm ghost" href="#incidents">Incidents</a>`)}
    </div>
    ${panel("Follow-through by hall, today so far", `<div style="overflow-x:auto"><table class="tbl pf-tbl" style="min-width:560px"><thead><tr><th>Hall</th><th>Doses documented</th><th>Tasks done that were due</th></tr></thead><tbody>${byHall.map(x => `<tr><td>${gemDot(x.h)}<b>${esc(x.h.name)}</b></td><td>${bar(x.med, x.due, "doses")}</td><td>${bar(x.task, x.tn, "tasks")}</td></tr>`).join("")}</tbody></table></div>`)}`;
}
function shiftDimBars(dims) {
  return `<div class="panel-b pf-dims">${(dims || []).map(([l, v]) => `<div class="pf-dim"><span class="small">${esc(l)}</span><span class="pf-bar"><i style="width:${Math.max(0, Math.min(100, v))}%" class="${v < 70 ? "bad" : v < 90 ? "warn" : ""}"></i></span><b class="mono">${Math.round(v)}%</b></div>`).join("") || `<div class="muted small">Nothing has come due yet this shift.</div>`}</div>`;
}

// ======================================================================
// Leadership ideas, batch 1: decisions, live floor feed, brief ownership, mock tracer, message actions, direct messages.
// ======================================================================

// ---------- decisions only you can make (leadership page) ----------
function leaderDecisions() {
  const out = [], short = n => String(n || "").replace(/,.*/, "");
  for (const s of shiftsAll().filter(s => s.status !== "Filled")) for (const sid of Object.keys(s.requests || {}))
    out.push({ tone: 2, t: `Approve ${short(staffName(sid))} for the ${String(s.shift).toLowerCase()} shift on ${fmtD(s.date)}`, s: `${s.role} · ${hallName(s.hall)}${s.bonus ? " · " + s.bonus : ""}`, btn: `<button class="btn sm pri" data-act="shapprove" data-id="${esc(s.id)}" data-sid="${esc(sid)}">Approve</button><a class="btn sm" href="#shifts">Open</a>` });
  for (const x of timeoffPending())
    out.push({ tone: 1, t: `Time off for ${short(x.by)}: ${fmtD(x.from)}${x.to !== x.from ? " to " + fmtD(x.to) : ""}`, s: `${x.kind} · ${x.shift || "Day"} shift · ${x.role || ""}`, btn: `<button class="btn sm pri" data-act="toapprove" data-id="${esc(x.id)}" data-cover="1">Approve and post cover</button><button class="btn sm" data-act="todecline" data-id="${esc(x.id)}">Decline</button>` });
  if (canReviewTasks()) for (const t of tasksList().filter(taskNeedsReview).slice(0, 3))
    out.push({ tone: 2, t: `Review: ${t.title}`, s: `${rname(S.res[t.rid])} · ${taskStatus(t)}`, btn: `<button class="btn sm pri" data-act="taskreview" data-id="${esc(t.id)}">Review</button>` });
  if (can("orders")) for (const { r, o } of residents().flatMap(r => (r.orders || []).filter(o => !o.verified).map(o => ({ r, o }))).slice(0, 3))
    out.push({ tone: 1, t: `Verify order for ${rname(r)}`, s: String(o.text || "").slice(0, 110), btn: `<button class="btn sm pri" data-act="verify" data-rid="${esc(r.id)}" data-id="${esc(o.id)}">Verify</button><a class="btn sm" href="#r-${esc(r.id)}">Chart</a>` });
  for (const d of deskItems().filter(d => d.status === "Open" && d.pri === "High").slice(0, 2))
    out.push({ tone: 2, t: `Answer: ${String(d.text || "").slice(0, 80)}`, s: `${d.cat} · from ${d.anon ? "a staff member" : short(d.by)} · high priority`, btn: `<a class="btn sm pri" href="#desk">Reply</a>` });
  return out;
}
function decisionsPanel() {
  const D = leaderDecisions();
  return `<section class="panel decisions"><div class="panel-h"><h2>Decisions only you can make</h2><div class="r"><span class="tag ${D.length ? "warn" : "info"}">${D.length} open</span></div></div>
    ${D.length ? `<ol class="dec-list">${D.slice(0, 8).map((d, i) => `<li><span class="dec-n t${d.tone}">${i + 1}</span><div class="grow"><b>${esc(d.t)}</b><div class="small muted">${esc(d.s)}</div></div><div class="dec-a">${d.btn}</div></li>`).join("")}</ol>${D.length > 8 ? `<div class="panel-b faint small">${D.length - 8} more are in the sections below.</div>` : ""}` : `<div class="empty">Nothing is waiting on your decision right now.</div>`}
    <div class="panel-b faint tiny" style="padding-top:0">Built from shift requests, time off, tasks awaiting review, unverified orders and the Desk. Each decision is saved under your name in the audit trail.</div></section>`;
}
function floorFeed() {
  const a = (S.audit || []).filter(x => x.action && Date.now() - x.ts < DAY && !/^(Signed (in|out)|Order sync|Refreshed demo|Loaded demo|Switched)/i.test(x.action)).slice(0, 8);
  return `<section class="panel floor-feed"><div class="panel-h"><h2>On the floor now</h2><div class="r"><span class="tag info">Live · last 24 hours</span></div></div>${listOr(a.map(x => `<li><div class="grow small"><b>${esc(x.action)}</b>${x.target ? " · " + esc(x.target) : ""}<div class="faint tiny">${esc(x.by || "")}${x.detail ? " · " + esc(String(x.detail).slice(0, 90)) : ""}</div></div><span class="faint tiny mono">${fmtT(x.ts)}</span></li>`), "Nothing has been charted in the last 24 hours.")}<div class="panel-b faint tiny" style="padding-top:0">Read from the audit trail as staff chart. <a href="#admin">Full audit trail</a></div></section>`;
}

// ---------- morning brief: own an exception, and what was handled ----------
const briefKey = e => "b" + todayKey() + "-" + hashN(e.kind + "|" + e.text);
const briefOwner = k => Object.values(S.tasks).find(t => t.brief === k && !t.cancelled);
function briefHandled() {
  const since = Date.now() - DAY, out = [];
  S.events.filter(e => e.type === "incident" && e.ts > since && e.data && e.data.outcome && e.data.outcome !== "Pending").forEach(e => out.push({ ts: e.ts, t: `${e.data.kind}: ${rname(S.res[e.rid])}`, s: `Outcome recorded: ${e.data.outcome}` }));
  S.events.filter(e => e.type === "notify" && e.ts > since && e.data && e.data.response).forEach(e => out.push({ ts: e.ts, t: `Provider or family answered: ${rname(S.res[e.rid])}`, s: String(e.data.response).slice(0, 120) }));
  Object.values(S.tasks).forEach(t => { const d = taskDoneRec(t); if (d && d.review && (d.review.ts || 0) > since) out.push({ ts: d.review.ts, t: `Reviewed: ${t.title}`, s: `${rname(S.res[t.rid])} · by ${d.review.by || "a nurse"}` }); });
  return out.sort((a, b) => b.ts - a.ts).slice(0, 6);
}

// ---------- mock tracer (Survey Ready) ----------
const tracerTag = e => (e.data || {}).kind === "Fall" ? "F689 · Accidents and supervision" : "F684 · Quality of care";
function tracerBody() {
  const inc = S.events.filter(e => e.type === "incident" && Date.now() - e.ts < 30 * DAY && S.res[e.rid]).sort((a, b) => b.ts - a.ts);
  const row = e => { const st = incidentSteps(e), dn = st.filter(s => s.done).length, pct = Math.round(dn / st.length * 100);
    return `<li><div class="grow"><div><span class="tag warn">${esc(e.data.kind)}</span> <b>${esc(rname(S.res[e.rid]))}</b> <span class="faint mono small">${esc(rloc(S.res[e.rid]))}</span></div><div class="faint tiny">${fmtDT(e.ts)} · ${esc(tracerTag(e))}</div><div class="tr-bar"><span class="pf-bar"><i style="width:${pct}%" class="${pct < 60 ? "bad" : pct < 100 ? "warn" : ""}"></i></span><span class="small mono">${dn} of ${st.length}</span> <span class="faint tiny">evidence steps found</span></div></div><button class="btn sm pri" data-act="tracer" data-id="${esc(e.id)}">Run tracer</button></li>`; };
  return `${panel("Walk the surveyor's path before they do", listOr(inc.map(row), "No incidents in the last 30 days to trace."), `<span class="faint small">${inc.length} incident${inc.length === 1 ? "" : "s"}, last 30 days</span>`)}
    <div class="hint">A tracer follows one resident's incident through the record: the report, the notifications, the note, the care plan and the follow-up. It shows whether the record holds each piece of evidence. It is a readiness aid, not a compliance determination.</div>`;
}
function tracerModal(e) {
  const r = S.res[e.rid], st = incidentSteps(e), gaps = st.filter(s => !s.done);
  const fix = s => s.done ? "" : s.k === "careplan" && noteKindsAllowed().length ? `<button class="btn sm" data-act="careplan" data-rid="${esc(e.rid)}" data-reason="${esc("After " + String(e.data.kind || "incident").toLowerCase())}">Update care plan</button>` : s.k === "note" ? `<a class="btn sm" href="#r-${esc(e.rid)}">Open chart</a>` : `<button class="btn sm" data-act="incidentview" data-id="${esc(e.id)}">Open incident</button>`;
  openModal(`Mock tracer: ${e.data.kind} · ${rname(r)}`, `<div class="small muted">${esc(tracerTag(e))} · incident on ${fmtDT(e.ts)} · reported by ${esc(e.by)}</div>
    <ul class="tr-steps">${st.map(s => `<li class="${s.done ? "ok" : "gap"}"><span class="tr-st">${s.done ? "✓" : "!"}</span><div class="grow"><div>${esc(s.label)}</div><div class="faint tiny">${s.done ? "Found in the record" + (s.detail ? " · " + esc(s.detail) : "") : s.queued ? "Not in the record yet · a follow-up task exists" : "No evidence in the record"}</div></div>${fix(s)}</li>`).join("")}</ul>
    <div class="tipbox small">${gaps.length ? `<b>${gaps.length} gap${gaps.length === 1 ? "" : "s"}</b> a surveyor would ask about. Close each one where the work is charted; the tracer reads the record again when you reopen it.` : "<b>No gaps found.</b> Every evidence step is in the record."}</div>`,
    `<button class="btn" data-act="close">Close</button>`, true);
}

// ---------- messages: direct messages, pinned items, tasks from chat ----------
const dmId = (a, b) => "dm:" + [a, b].sort().join("|");
const dmOther = ch => String(ch).slice(3).split("|").find(x => x !== S.session.sid) || S.session.sid;
const isDm = ch => String(ch || "").startsWith("dm:");
const myDms = () => [...new Set((S.msgs || []).filter(m => isDm(m.ch) && m.ch.slice(3).split("|").includes(S.session.sid)).map(m => m.ch))];
function dmList(ch) {
  const open = [...new Set([...myDms(), ...(isDm(ch) ? [ch] : [])])], others = staffList().filter(s => S.staff[S.session.sid] !== s);
  const sidOf = s => Object.keys(S.staff).find(id => S.staff[id] === s);
  return `<div class="label ch-grp">Direct messages</div>${open.map(id => `<a href="#messages" data-act="msgch" data-ch="${esc(id)}" ${ch === id ? 'aria-current="page"' : ""}>${avatar(staffName(dmOther(id)), 20)} ${esc(staffName(dmOther(id)).replace(/,.*/, ""))}${unread(id) ? `<span class="ct">${unread(id)}</span>` : ""}</a>`).join("")}
    <select class="btn sm ch-new" data-act="dmstart" aria-label="Start a direct message"><option value="">New direct message…</option>${others.map(s => `<option value="${esc(sidOf(s))}">${esc(s.name)}</option>`).join("")}</select>`;
}
function chSide(ch) {
  const pins = chMsgs(ch).filter(m => m.pinned), open = Object.values(S.tasks).filter(t => t.from === "message" && t.ch === ch && !t.cancelled && !taskDoneRec(t));
  if (!pins.length && !open.length) return "";
  return `<div class="ch-side">${pins.length ? `<div><div class="label">Pinned</div>${pins.map(m => `<div class="small ch-pin"><b>${esc(String(m.by).replace(/,.*/, ""))}:</b> ${esc(String(m.text).slice(0, 140))}</div>`).join("")}</div>` : ""}${open.length ? `<div><div class="label">Open tasks from this chat</div>${open.map(t => `<a class="small ch-pin" href="#tasks">${esc(t.title)} <span class="faint tiny">${esc(String(t.assignee || "").replace(/,.*/, ""))} · due ${fmtT(taskDue(t))}</span></a>`).join("")}</div>` : ""}</div>`;
}
function msgActions(m, ch) {
  if (m.task || m.esc) return "";
  const pin = isLeader() || ["RN", "LPN"].includes(S.session.role);
  return `<span class="tmsg-a">${can("tasks") ? `<button class="btn sm ghost" data-act="msgtask" data-id="${esc(m.id)}">Task</button>` : ""}${isDm(ch) ? "" : `<button class="btn sm ghost" data-act="msgesc" data-id="${esc(m.id)}">Escalate</button>`}${pin ? `<button class="btn sm ghost" data-act="msgpin" data-id="${esc(m.id)}">${m.pinned ? "Unpin" : "Pin"}</button>` : ""}</span>`;
}
function msgTaskModal(m) {
  const people = staffList().filter(s => s.role !== "Administrator");
  openModal("Turn this message into a task", `<form class="form" data-form="msgtask" id="mtf" data-id="${esc(m.id)}"><div class="small muted">From ${esc(m.by)}, ${fmtDT(m.ts)}</div>
    <label class="field"><span>Task</span><input type="text" id="mt-title" maxlength="160" required value="${esc(String(m.text).slice(0, 160))}"></label>
    <div class="fgrid"><label class="field"><span>Assign to</span><select id="mt-as">${people.map(s => `<option ${s.name === S.session.name ? "selected" : ""}>${esc(s.name)}</option>`).join("")}</select></label><label class="field"><span>Due today at</span><input type="time" id="mt-due" value="${hhmm(Math.min(Date.now() + 2 * H, slotTs("23:59")))}" required></label></div>
    <div class="faint tiny">Keep resident names and health details out of group channels. Add them on the task or in the chart.</div></form>`,
    `<button class="btn" data-act="close">Cancel</button><button class="btn pri" type="submit" form="mtf">Create task</button>`);
}

// ======================================================================
// Leadership ideas, batch 2: leadership calendar, trends from saved daily snapshots, personal goals, "before you walk in".
// ======================================================================

// ---------- leadership calendar ----------
const CAL_KINDS = { meet: "Meeting", floor: "Floor time", focus: "Focus", huddle: "Huddle", ext: "External" };
const AV_STATES = [["available", "Available"], ["oncall", "On call"], ["tentative", "Tentative"], ["off", "Unavailable"]];
const CAL_H0 = 6, CAL_H1 = 20;
const leaders3 = () => Object.entries(S.staff).filter(([, s]) => s.active && ["DON", "ADON", "Administrator"].includes(s.role)).map(([id, s]) => ({ id, ...s }));
const hmNum = t => { const [h, m] = String(t || "0:0").split(":").map(Number); return h + (m || 0) / 60; };
const calEvents = () => Object.entries(S.calendar || {}).map(([id, e]) => ({ id, ...e })).filter(e => !e.cancelled && e.date && e.start && e.end);
const evFor = (sid, date) => calEvents().filter(e => e.date === date && (e.sid === sid || (e.with || []).includes(sid))).sort((a, b) => a.start.localeCompare(b.start));
const calBusy = (sid, date, h) => evFor(sid, date).some(e => hmNum(e.start) < h + 1 && hmNum(e.end) > h);
const slotState = (sid, wk, d, h) => { const s = ((((S.avail || {})[sid + "_" + wk] || {}).slots || {})[d] || {})[h]; return s || (d < 5 && h >= 8 && h < 17 ? "available" : "off"); };
function calFindTime(wk, days) {
  const L = leaders3(), out = [], today = todayKey();
  for (let d = 0; d < 5 && out.length < 3; d++) { if (days[d] < today) continue;
    for (let h = 9; h <= 15; h++) if (L.every(p => !calBusy(p.id, days[d], h) && slotState(p.id, wk, d, h) !== "off")) { out.push({ d, h, date: days[d] }); break; } }
  return out;
}
function calendarView() {
  if (!isLeader()) return `<div class="page"><h1>Calendar</h1><p class="muted">The leadership calendar is for the Director of Nursing, the ADON and the Administrator.</p><a class="btn" href="#availability">Open Availability</a></div>`;
  const me = S.session.sid, off = S.calWeek || 0, start = weekStart(off), wk = todayKey(start), days = Array.from({ length: 7 }, (_, i) => todayKey(start + i * DAY)), today = todayKey();
  const brush = S.calBrush || "available", overlay = !!S.calOverlay, others = leaders3().filter(p => p.id !== me), sugg = (S.calSugg && S.calSugg.wk === wk ? S.calSugg.list : []);
  const hh = h => `${pad(h)}:00`;
  const cell = (d, h) => { const date = days[d], evs = evFor(me, date).filter(e => Math.floor(hmNum(e.start)) === h), sg = sugg.find(x => x.d === d && x.h === h);
    return `<td class="cal-c av-${slotState(me, wk, d, h)} ${date === today ? "today" : ""}" data-act="calpaint" data-d="${d}" data-h="${h}" title="${esc(AV_STATES.find(a => a[0] === slotState(me, wk, d, h))[1])}">${evs.map(e => `<button class="cal-ev k-${esc(e.kind || "meet")}" data-act="calev" data-id="${esc(e.id)}"><b>${esc(e.title)}</b><small>${esc(e.start)}–${esc(e.end)}</small></button>`).join("")}${sg ? `<button class="cal-sugg" data-act="calbook" data-date="${date}" data-h="${h}">All three free · book</button>` : ""}${overlay ? others.filter(p => calBusy(p.id, date, h)).map(p => `<i class="cal-o" title="${esc(p.role)} busy"><span>${esc(p.role === "Administrator" ? "Adm" : p.role)}</span></i>`).join("") : ""}</td>`; };
  let meet = 0, avail = 0; for (let d = 0; d < 5; d++) { evFor(me, days[d]).forEach(e => meet += hmNum(e.end) - hmNum(e.start)); for (let h = CAL_H0; h < CAL_H1; h++) if (slotState(me, wk, d, h) === "available") avail++; }
  const pct = avail ? Math.min(100, Math.round(meet / avail * 100)) : 0, todayEv = evFor(me, today);
  return `<div class="page calpage"><div class="page-head"><div><h1>Calendar</h1><div class="sub">Your week and when you can be reached. Staff see your availability; the three leaders can find a time that works without a reply-all.</div></div>
      <div class="actions"><button class="btn" data-act="calweek" data-d="-1" ${off <= 0 ? "disabled" : ""}>Earlier</button><button class="btn" data-act="calweek" data-d="1" ${off >= 5 ? "disabled" : ""}>Later</button><button class="btn ${overlay ? "on" : ""}" data-act="caloverlay">${overlay ? "Hide" : "Overlay"} leadership</button><button class="btn" data-act="calfind">Find time for all ${leaders3().length}</button><button class="btn pri" data-act="calnew">${I.plus} Add event</button></div></div>
    <div class="cal-wrap"><section class="panel"><div class="panel-h"><h2>Week of ${new Date(start).toLocaleDateString([], { month: "long", day: "numeric" })}</h2><div class="r faint tiny">${AV_STATES.map(([k, l]) => `<span class="cal-key av-${k}"></span>${l}`).join(" · ")}</div></div>
      <div style="overflow-x:auto"><table class="cal-tbl"><thead><tr><th></th>${days.map((dt, d) => `<th class="${dt === today ? "today" : ""}"><button class="cal-day" data-act="calpaintday" data-d="${d}" title="Paint this whole day with the selected brush">${new Date(dt + "T12:00").toLocaleDateString([], { weekday: "short" })} <b>${new Date(dt + "T12:00").getDate()}</b></button></th>`).join("")}</tr></thead>
      <tbody>${Array.from({ length: CAL_H1 - CAL_H0 }, (_, i) => CAL_H0 + i).map(h => `<tr><th class="cal-h">${hh(h)}</th>${days.map((_, d) => cell(d, h)).join("")}</tr>`).join("")}</tbody></table></div>
      <div class="panel-b faint tiny">Select a cell to paint it with the chosen brush, or a day name to paint the whole day. Until you paint a week, Monday to Friday 08:00 to 17:00 is assumed available. Events are entered here by hand; Outlook and Google calendars are not connected in this demonstration.</div></section>
    <aside class="stack">
      ${panel("Paint availability", `<div class="panel-b"><div class="cal-brush">${AV_STATES.map(([k, l]) => `<button aria-pressed="${brush === k}" data-act="calbrush" data-k="${k}"><i class="cal-key av-${k}"></i>${l}</button>`).join("")}</div></div>`)}
      ${panel("This week", `<div class="panel-b"><div class="stats" style="grid-template-columns:1fr 1fr"><div class="stat"><span class="label">Meetings</span><span class="v">${Math.round(meet * 10) / 10}h</span></div><div class="stat"><span class="label">Available</span><span class="v">${avail}h</span></div></div><div style="margin-top:10px"><span class="pf-bar"><i style="width:${pct}%" class="${pct > 40 ? "warn" : ""}"></i></span></div><div class="faint tiny" style="margin-top:6px">${pct}% of your available weekday time is booked</div></div>`)}
      ${panel("Today", listOr(todayEv.map(e => `<li><span class="mono small">${esc(e.start)}</span><div class="grow small"><b>${esc(e.title)}</b><div class="faint tiny">${esc(CAL_KINDS[e.kind] || "Meeting")}${e.where ? " · " + esc(e.where) : ""}</div></div></li>`), "Nothing on your calendar today."))}
    </aside></div></div>`;
}
function calEventModal(date, h) {
  const L = isLeader() ? leaders3().filter(p => p.id !== S.session.sid) : [];
  openModal("Add event", `<form class="form" data-form="calsave" id="cef"><label class="field"><span>Title</span><input type="text" id="ce-title" maxlength="80" required placeholder="e.g. Falls review"></label>
    <div class="fgrid"><label class="field"><span>Date</span><input type="date" id="ce-date" value="${date || todayKey()}" required></label><label class="field"><span>Starts</span><input type="time" id="ce-start" value="${pad(h || 9)}:00" required></label><label class="field"><span>Ends</span><input type="time" id="ce-end" value="${pad((h || 9) + 1)}:00" required></label></div>
    <div class="fgrid"><label class="field"><span>Type</span><select id="ce-kind">${Object.entries(CAL_KINDS).map(([k, l]) => `<option value="${k}">${l}</option>`).join("")}</select></label><label class="field"><span>Where (optional)</span><input type="text" id="ce-where" maxlength="60"></label></div>
    <div class="row-wrap">${L.map(p => `<label class="chk"><input type="checkbox" class="ce-with" value="${esc(p.id)}"> Include ${esc(p.name.replace(/,.*/, ""))} (${esc(p.role)})</label>`).join("")}</div><div class="err" id="ce-err"></div></form>`,
    `<button class="btn" data-act="close">Cancel</button><button class="btn pri" type="submit" form="cef">Save event</button>`);
}

// ---------- daily snapshots and trends ----------
function snapshotNow() {
  const passes = passTimes().filter(T => slotTs(T) <= Date.now()), byHall = {}; let medDue = 0, medDoc = 0, tDue = 0, tDone = 0;
  for (const h of halls()) { let a = 0, b = 0; passes.forEach(T => passItems(h.id, T).forEach(i => { a++; if (i.rec) b++; })); const ts = tasksList(h.id).filter(t => taskDue(t) <= Date.now()), td = ts.filter(t => taskDoneRec(t)).length;
    byHall[h.id] = { census: residents(h.id).length, medDue: a, medDoc: b, tasksDue: ts.length, tasksDone: td }; medDue += a; medDoc += b; tDue += ts.length; tDone += td; }
  return { date: todayKey(), ts: Date.now(), by: S.session.name, census: residents().length, medDue, medDoc, tasksDue: tDue, tasksDone: tDone, overdue: tasksList().filter(t => taskState(t) === "overdue").length, urgent: new Set(allAlerts().filter(a => a.tier >= 2).map(a => a.rid)).size, openShifts: shiftsAll().filter(s => s.date === todayKey() && s.status !== "Filled").length, halls: byHall };
}
function queueSnapshot() {
  if (!S.db || !isLeader() || !S.loaded.res || !Object.keys(S.res).length) return; const key = todayKey() + ":" + new Date().getHours(); if (MS.snapKey === key) return; MS.snapKey = key;
  setTimeout(() => { try { S.db.doc("snapshots/" + todayKey()).set(snapshotNow()).catch(e => console.warn(e)); } catch (e) { console.warn(e); } }, 1500);
}
function trendCharts() {
  const hall = S.anHall || "all", now = Date.now(), inHall = e => hall === "all" || e.hall === hall || (S.res[e.rid] || {}).hall === hall;
  const inc = S.events.filter(e => e.type === "incident" && inHall(e)), falls = inc.filter(e => e.data && e.data.kind === "Fall");
  const weeks = Array.from({ length: 12 }, (_, i) => { const end = now - (11 - i) * 7 * DAY, st = end - 7 * DAY; return { l: new Date(end).toLocaleDateString([], { month: "short", day: "numeric" }), v: falls.filter(e => e.ts > st && e.ts <= end).length }; }), wmax = Math.max(1, ...weeks.map(w => w.v));
  const DN = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], inc30 = inc.filter(e => now - e.ts < 30 * DAY), heat = DN.map((_, d) => Array.from({ length: 8 }, (_, b) => inc30.filter(e => { const t = new Date(e.ts); return (t.getDay() + 6) % 7 === d && Math.floor(t.getHours() / 3) === b; }).length)), hmax = Math.max(1, ...heat.flat());
  const snaps = Object.values(S.snapshots || {}).filter(s => s.date && now - new Date(s.date + "T12:00").getTime() < 84 * DAY).sort((a, b) => a.date.localeCompare(b.date));
  const val = (s, a, b) => { const src = hall === "all" ? s : (s.halls || {})[hall] || {}; return src[b] ? Math.round(src[a] / src[b] * 100) : null; };
  const pts = snaps.map(s => ({ d: s.date, med: val(s, "medDoc", "medDue"), task: val(s, "tasksDone", "tasksDue") })).filter(p => p.med != null || p.task != null);
  const W = 600, Hh = 170, x = i => 36 + i * ((W - 50) / Math.max(1, pts.length - 1)), y = v => Hh - 24 - v / 100 * (Hh - 40);
  const line = k => pts.map((p, i) => p[k] == null ? "" : `${x(i)},${y(p[k])}`).filter(Boolean).join(" ");
  const chart = pts.length >= 2 ? `<svg viewBox="0 0 ${W} ${Hh}" width="100%" role="img" aria-label="Doses documented and tasks done, by day" class="trend-svg"><g class="grid">${[50, 75, 100].map(v => `<line x1="36" x2="${W - 14}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="4" y="${y(v) + 4}" font-size="10" fill="var(--ink-3)">${v}%</text>`).join("")}</g><polyline points="${line("med")}" fill="none" stroke="var(--accent)" stroke-width="2.5"/><polyline points="${line("task")}" fill="none" stroke="var(--attn)" stroke-width="2.5" stroke-dasharray="6 4"/>${pts.map((p, i) => `<text x="${x(i)}" y="${Hh - 6}" font-size="9" text-anchor="middle" fill="var(--ink-3)">${i === 0 || i === pts.length - 1 || pts.length <= 8 ? esc(p.d.slice(5)) : ""}</text>`).join("")}</svg><div class="faint tiny"><span class="trend-key" style="background:var(--accent)"></span>Doses documented <span class="trend-key" style="background:var(--attn)"></span>Tasks done that were due</div>`
    : `<div class="empty" style="padding:8px 0">Trend lines need at least two saved days. ${pts.length ? `The first snapshot was saved on ${esc(fmtD(pts[0].d))}. ` : ""}One point is saved each day a leader opens the workspace. No history is invented.</div>`;
  return `<div class="row-between" style="margin:18px 0 10px;flex-wrap:wrap;gap:10px"><h2 style="margin:0">Trends</h2><div class="seg" role="group" aria-label="Hall">${[["all", "All halls"], ...halls().map(h => [h.id, h.name])].map(([k, l]) => `<button aria-pressed="${hall === k}" data-act="anhall" data-k="${esc(k)}">${esc(l)}</button>`).join("")}</div></div>
    <div class="grid g2">
      ${panel("Follow-through by day", `<div class="panel-b">${chart}</div>`, `<span class="faint tiny">${pts.length} saved day${pts.length === 1 ? "" : "s"}</span>`)}
      ${panel("Falls per week, last 12 weeks", `<div class="panel-b"><div class="pf-strip wk12" role="img" aria-label="Falls per week">${weeks.map(w => `<div><span class="pf-col"><i style="height:${Math.round(w.v / wmax * 100)}%"></i></span><b>${w.v}</b><span class="faint tiny">${esc(w.l)}</span></div>`).join("")}</div><div class="faint tiny">${falls.filter(e => now - e.ts < 84 * DAY).length} falls reported in 12 weeks, from incident reports.</div></div>`)}
    </div>
    ${panel("Incidents by day and time, last 30 days", `<div class="panel-b"><div class="heat" role="img" aria-label="Incidents by weekday and time of day"><span></span>${Array.from({ length: 8 }, (_, b) => `<span class="faint tiny">${pad(b * 3)}:00</span>`).join("")}${heat.map((row, d) => `<span class="faint tiny">${DN[d]}</span>${row.map((v, b) => `<i style="background:rgba(194,65,12,${v ? 0.18 + 0.82 * v / hmax : 0})" title="${DN[d]} ${pad(b * 3)}:00 · ${v}">${v || ""}</i>`).join("")}`).join("")}</div><div class="faint tiny">${inc30.length} incident${inc30.length === 1 ? "" : "s"}. Darker means more. A pattern to review with the falls committee, not a finding.</div></div>`)}`;
}

// ---------- personal goals and path (My Performance) ----------
const myGoals = () => Object.entries(S.goals || {}).map(([id, g]) => ({ id, ...g })).filter(g => g.sid === S.session.sid && !g.archived);
function growthPanels() {
  const all = myGoals(), goals = all.filter(g => g.kind !== "path").sort((a, b) => (a.ts || 0) - (b.ts || 0)), path = all.find(g => g.kind === "path");
  const due = COURSES.filter(c => ((c[3] || ["All"]).includes("All") || (c[3] || []).includes(S.session.role) || (c[3] || []).includes(roleGroup(S.session.role))) && !trainValid(trainRec(S.session.sid, c[0]))).length, shifts = shiftsAll().filter(s => s.status !== "Filled" && canWork(s) && !isLeader()).length;
  return `<div class="grid g2" style="align-items:start">
    ${panel("My goals", `${goals.length ? `<div class="panel-b goals">${goals.map(g => `<div class="goal"><div class="row-between"><b>${esc(g.title)}</b><span class="mono small">${g.pct || 0}%</span></div><span class="pf-bar"><i style="width:${g.pct || 0}%"></i></span><div class="goal-a">${g.note ? `<span class="faint tiny grow">${esc(g.note)}</span>` : `<span class="grow"></span>`}<select class="btn sm" data-act="goalpct" data-id="${esc(g.id)}" aria-label="Progress">${[0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map(p => `<option value="${p}" ${(g.pct || 0) === p ? "selected" : ""}>${p}%</option>`).join("")}</select><button class="btn sm ghost" data-act="goaldone" data-id="${esc(g.id)}">Remove</button></div></div>`).join("")}</div>` : `<div class="empty">No goals yet. Add one you are working toward, such as a certification or a course.</div>`}`, `<button class="btn sm pri" data-act="goalnew">${I.plus} Add goal</button>`)}
    ${panel("My path", `<div class="panel-b">${path && (path.steps || []).length ? `<div class="path">${path.steps.map((t, i) => `<div class="pstep ${i < path.now ? "done" : i === path.now ? "now" : ""}"><span>${i < path.now ? "✓" : i + 1}</span><b>${esc(t)}</b><small>${i < path.now ? "done" : i === path.now ? "now" : "next"}</small></div>`).join("")}</div>` : `<div class="muted small">Lay out the steps you are aiming for, for example STNA, LPN, RN, Charge nurse.</div>`}
      <div class="small muted" style="margin-top:12px"><b>Next steps open to you now:</b> ${due ? `<a href="#training">${due} required course${due === 1 ? "" : "s"} to complete</a>` : "training is up to date"}${shifts ? ` · <a href="#shifts">${shifts} open shift${shifts === 1 ? "" : "s"} you can pick up</a>` : ""}.</div></div>`, `<button class="btn sm" data-act="pathedit">Edit path</button>`)}
  </div><div class="faint tiny" style="margin:-6px 0 12px">Goals and your path are yours. Only you and nursing leadership can read them.</div>`;
}

// ---------- before you walk in (leadership page) ----------
function arrivalStrip() {
  let seen = ""; try { seen = localStorage.getItem("fc_arrived_" + S.session.sid) || ""; } catch {}
  if (seen === todayKey()) return "";
  const D = leaderDecisions().length, ex = new Set(allAlerts().filter(a => a.tier >= 2).map(a => a.rid)).size, inc = S.events.filter(e => e.type === "incident" && Date.now() - e.ts < DAY).length; let un = 0; try { un = msgUnreadTotal(); } catch {}
  const next = evFor(S.session.sid, todayKey()).find(e => hmNum(e.end) > new Date().getHours() + new Date().getMinutes() / 60);
  return `<section class="arrive"><div><div class="arrive-k">Before you walk in</div><h2>${D} decision${D === 1 ? "" : "s"} waiting, ${ex} resident${ex === 1 ? "" : "s"} needing review${inc ? `, ${inc} incident${inc === 1 ? "" : "s"} since yesterday` : ""}.</h2><div class="arrive-s">${un ? `${un} unread message${un === 1 ? "" : "s"} and announcements` : "No unread messages"}${next ? ` · next on your calendar: ${esc(next.title)} at ${esc(next.start)}` : ""}</div></div><div class="arrive-a"><a class="btn pri" href="#brief" data-act="arrived">Read the brief</a><button class="btn" data-act="arrived">Start with decisions</button></div></section>`;
}

// ======================================================================
// Phase 1 frontline additions: begin-shift briefing, concerns from the floor, record-based Copilot answers,
// more Resident 360 tabs, med-pass pick-up, safeguards and guided scenarios.
// ======================================================================

// ---------- begin my shift ----------
const shiftKeyNow = () => { const sh = shiftNow(); return todayKey(sh.start) + "-" + sh.name; };
const shiftStartDoc = () => (S.shiftstart || {})[S.session.sid + "_" + shiftKeyNow()];
function lastShiftTs() { const sh = shiftNow(), prev = Object.values(S.shiftstart || {}).filter(d => d.sid === S.session.sid && d.ts < sh.start).map(d => d.ts).sort((a, b) => b - a)[0]; return prev || sh.start - 16 * H; }
function sinceLast(hall) {
  const t = lastShiftTs(), inHall = e => !hall || hall === "all" || e.hall === hall || (S.res[e.rid] || {}).hall === hall, ev = S.events.filter(e => e.ts > t && inHall(e));
  return { t, incidents: ev.filter(e => e.type === "incident"), notes: ev.filter(e => e.type === "note"), handoffs: ev.filter(e => e.type === "handoff"), notifies: ev.filter(e => e.type === "notify"),
    orders: residents(hall).flatMap(r => (r.orders || []).filter(o => (o.ts || 0) > t || !o.verified).map(o => ({ r, o }))), admits: residents(hall).filter(r => r.admit && new Date(r.admit + "T12:00").getTime() > t - DAY) };
}
function shiftStartCard(hall = myHall()) {
  if (roleKind() === "leader" || roleKind() === "admin") return "";
  const sh = shiftNow(), begun = shiftStartDoc();
  if (begun) return `<div class="shift-begun small muted"><span class="md-tick" style="background:var(--accent);border-color:var(--accent);color:var(--accent-ink)">✓</span> You began this ${esc(sh.name.toLowerCase())} shift at ${fmtT(begun.ts)} after reviewing the briefing.</div>`;
  const m = shiftModel(hall), sl = sinceLast(hall), rs = residents(hall), acks = m.items.filter(x => x.kind === "ack" && x.done < 1).length, narc = m.items.find(x => /narcotic|controlled/i.test(x.label || "")),
    pri = new Set(allAlerts(hall).filter(a => a.tier >= 2).map(a => a.rid)).size, doses = m.items.filter(x => x.kind === "pass").reduce((s, x) => s + x.total, 0), work = m.items.filter(x => ["task", "carried", "uda"].includes(x.kind) && x.done < 1).length, newOrd = sl.orders.filter(x => !x.o.verified).length;
  const row = (n, label, sub, href, tone) => `<li><span class="lead-n ${n ? (tone || "warn") : "zero"}">${n}</span><div class="grow"><b>${label}</b><div class="faint tiny">${sub}</div></div>${href ? `<a class="btn sm" href="${href}">Open</a>` : ""}</li>`;
  return `<section class="panel shift-start"><div class="panel-h"><h2>${esc(greetWord())}, ${esc(firstName())}. Start of your ${esc(sh.name.toLowerCase())} shift</h2><div class="r faint tiny">${esc(hallName(hall))} · ${rs.length} residents · ${fmtT(sh.start)} to ${fmtT(sh.end)}</div></div>
    <ul class="list">
      ${can("handoff") || can("tasks.cna") ? row(acks, "Incoming handoff to review and acknowledge", "From the off-going shift", "#handoff") : ""}
      ${can("mar") ? row(narc && narc.done >= 1 ? 0 : 1, "Controlled medication count", narc && narc.done >= 1 ? "Counted and recorded on the check-off" : "Count with the off-going nurse and record it on the check-off", "#checkoff") : ""}
      ${can("orders") ? row(newOrd, "New orders to acknowledge", `${sl.orders.length} new or unverified since ${fmtDT(sl.t)}`, "#standup") : ""}
      ${row(pri, "Residents to review first", "Emergency or urgent alerts on your hall", "#monitor", "bad")}
      ${can("meds") ? row(doses, "Scheduled doses this shift", "Across the med passes in your hours", "#medpass", "info") : ""}
      ${row(work, "Tasks, treatments and assessments due", "On your hall this shift", roleKind() === "stna" ? "#myshift" : "#tasks", "info")}
      ${row(sl.incidents.length + sl.notifies.length + sl.admits.length, "Changes since your last shift", `${sl.incidents.length} incident${sl.incidents.length === 1 ? "" : "s"}, ${sl.notifies.length} provider or family notification${sl.notifies.length === 1 ? "" : "s"}, ${sl.admits.length} admission${sl.admits.length === 1 ? "" : "s"}`, "#incidents")}
    </ul>
    <div class="panel-b"><button class="btn pri" data-act="beginshift">Acknowledge the briefing and begin my shift</button> <span class="faint tiny">Counts are read from the chart. Acknowledging records the time under your name; it does not complete any task.</span></div></section>`;
}

// ---------- concerns from the floor ----------
const CONCERN_KINDS = ["Pain or discomfort", "Skin change", "Change in behaviour or alertness", "Eating or drinking less", "Fall risk or near miss", "Breathing", "Family or resident request", "Other"];
const concernsAll = () => Object.entries(S.concerns || {}).map(([id, c]) => ({ id, ...c })).sort((a, b) => b.ts - a.ts);
const canTriage = () => ["DON", "ADON", "RN", "LPN"].includes(S.session.role);
function concernRow(c, act) {
  const r = S.res[c.rid], tone = c.status === "Resolved" ? "info" : c.urgency === "Emergency" ? "bad" : c.urgency === "Urgent" ? "warn" : "", last = (c.history || []).slice(-1)[0];
  return `<li class="stripe s${c.status === "Resolved" ? 0 : c.urgency === "Emergency" ? 3 : c.urgency === "Urgent" ? 2 : 1}"><div class="grow"><div><span class="tag ${tone}">${esc(c.status)}</span> <span class="tag">${esc(c.urgency)}</span> <b>${esc(c.kind)}</b>${r ? ` · ${resLink(r)} <span class="faint mono small">${esc(rloc(r))}</span>` : ""}</div><div class="small">${esc(c.text)}</div><div class="faint tiny">Reported by ${esc(c.by)} · ${fmtDT(c.ts)}${last ? ` · ${esc(last.what)} by ${esc(last.by)} ${fmtT(last.ts)}` : ""}${c.note ? ` · ${esc(c.note)}` : ""}</div></div>
    ${act && c.status !== "Resolved" ? `<div class="dec-a">${c.status === "New" ? `<button class="btn sm pri" data-act="concernack" data-id="${esc(c.id)}">Acknowledge</button>` : ""}${S.session.role === "LPN" && c.status !== "Escalated to RN" ? `<button class="btn sm" data-act="concernesc" data-id="${esc(c.id)}">Escalate to RN</button>` : ""}<button class="btn sm" data-act="concernres" data-id="${esc(c.id)}">Record follow-up</button></div>` : ""}</li>`;
}
function concernBar(hall = myHall()) {
  if (roleKind() === "admin") return "";
  const all = concernsAll(), mine = all.filter(c => c.sid === S.session.sid && Date.now() - c.ts < 2 * DAY), queue = canTriage() ? all.filter(c => c.status !== "Resolved" && (roleKind() === "leader" || c.hall === hall) && (S.session.role !== "LPN" || true)) : [];
  const rnFirst = S.session.role === "RN" ? queue.slice().sort((a, b) => (b.status === "Escalated to RN") - (a.status === "Escalated to RN")) : queue;
  return `<section class="panel concerns"><div class="panel-h"><h2>${canTriage() ? `Concerns from the floor (${queue.length})` : "Report a concern"}</h2><div class="r"><button class="btn sm pri" data-act="concernnew">${I.plus} Report a concern</button></div></div>
    ${canTriage() ? listOr(rnFirst.slice(0, 6).map(c => concernRow(c, true)), "No open concerns on this hall.") : listOr(mine.slice(0, 4).map(c => concernRow(c, false)), "Tell the nurse about anything that worries you: pain, a skin change, not eating, a near miss. You will see here when it is picked up.")}
    <div class="panel-b faint tiny" style="padding-top:0">In an emergency, call for the nurse and follow the facility's emergency procedure straight away. Do not wait for a reply in the app.</div></section>`;
}
function concernModal(rid) {
  const hall = myHall();
  openModal("Report a concern", `<form class="form" data-form="concernsave" id="cnf"><div class="tipbox small" style="border-left:4px solid var(--urgent)"><b>Emergency?</b> Call for the nurse and follow the emergency procedure now. Do not rely on this message being seen in time.</div>
    <label class="field"><span>Resident</span><select id="cn-rid" required><option value="">Choose a resident</option>${residents(hall).map(r => `<option value="${esc(r.id)}" ${r.id === rid ? "selected" : ""}>${esc(rloc(r))} · ${esc(rname(r))}</option>`).join("")}</select></label>
    <div class="fgrid"><label class="field"><span>What is it about?</span><select id="cn-kind">${CONCERN_KINDS.map(k => `<option>${k}</option>`).join("")}</select></label><label class="field"><span>How soon does the nurse need to look?</span><select id="cn-urg"><option>Routine</option><option>Urgent</option><option>Emergency</option></select></label></div>
    <label class="field"><span>What did you see or hear?</span><textarea id="cn-text" rows="3" maxlength="500" required placeholder="Describe what you observed, in your own words"></textarea></label><div class="faint tiny">Write only what you observed. The nurse assesses and decides what happens next.</div></form>`,
    `<button class="btn" data-act="close">Cancel</button><button class="btn pri" type="submit" form="cnf">Send to the nurse</button>`);
}

// ---------- Copilot answers from the records (used when live AI is not connected) ----------
function copilotLocal(q) {
  const s = q.toLowerCase(), hall = myHall(), m = shiftModel(hall), now = Date.now(), open = m.items.filter(x => x.done < 1), late = open.filter(x => x.due <= now), src = [], L = [];
  const item = x => `- ${x.label}${x.rid && S.res[x.rid] ? ` (${rname(S.res[x.rid])}, ${rloc(S.res[x.rid])})` : ""} · ${x.due <= now ? "was due" : "due"} ${fmtT(x.due)}`;
  let sug = "", miss = "";
  if (/priorit|what (should|do) i do|first/.test(s)) {
    const al = allAlerts(hall).filter(a => a.tier >= 2).slice(0, 4);
    L.push(`You have ${open.length} open items this shift on ${hallName(hall)}; ${late.length} are past due.`); al.forEach(a => L.push(`- ${rname(S.res[a.rid])}: ${a.label}, ${a.detail}`)); late.slice(0, 5).forEach(x => L.push(item(x)));
    sug = "Start with residents in an alert range, then the past-due items in time order."; src.push("Alerts", "Shift timeline (My Day)");
  } else if (/on track|behind|progress/.test(s)) {
    L.push(`${Math.round(m.progress * 100)}% of this shift's items are done and ${Math.round(m.elapsed * 100)}% of the shift has passed.`, `${late.length} item${late.length === 1 ? " is" : "s are"} past due.`); late.slice(0, 5).forEach(x => L.push(item(x)));
    sug = m.progress + 0.1 >= m.elapsed ? "You are about on pace." : "You are behind the clock; consider asking the charge nurse for help with the past-due items."; src.push("Shift timeline (My Day)"); miss = "Work charted outside Facet Care is not counted.";
  } else if (/away|happened|since|last shift|changed/.test(s)) {
    const sl = sinceLast(hall); L.push(`Since ${fmtDT(sl.t)} on ${hallName(hall)}:`, `- ${sl.incidents.length} incident${sl.incidents.length === 1 ? "" : "s"}${sl.incidents.length ? ": " + sl.incidents.slice(0, 3).map(e => `${e.data.kind} (${rname(S.res[e.rid])})`).join(", ") : ""}`, `- ${sl.notifies.length} provider or family notification${sl.notifies.length === 1 ? "" : "s"}`, `- ${sl.orders.length} new or unverified order${sl.orders.length === 1 ? "" : "s"}`, `- ${sl.admits.length} admission${sl.admits.length === 1 ? "" : "s"}`, `- ${sl.handoffs.length} handoff report${sl.handoffs.length === 1 ? "" : "s"}`);
    src.push("Incidents", "Orders", "Handoff"); miss = "“Last shift” is the last time you began a shift here, or 16 hours ago if there is none.";
  } else if (/order/.test(s)) {
    const o = can("orders") || can("meds") ? sinceLast(hall).orders : []; if (!can("orders") && !can("meds")) L.push("Your role does not see orders. Ask the nurse."); else { L.push(`${o.length} new or unverified order${o.length === 1 ? "" : "s"} on ${hallName(hall)}.`); o.slice(0, 6).forEach(x => L.push(`- ${rname(x.r)} (${rloc(x.r)}): ${String(x.o.text).slice(0, 110)}${x.o.verified ? "" : " · not yet verified"}`)); }
    sug = "Verify each order on the resident's chart before acting on it."; src.push("Resident orders");
  } else if (/treatment/.test(s)) {
    const tx = residents(hall).flatMap(r => (r.treatments || []).filter(t => t.active !== false).map(t => ({ r, t }))), tk = open.filter(x => /treat|wound|dress|weight/i.test(x.label || ""));
    L.push(`${tx.length} active treatment order${tx.length === 1 ? "" : "s"} on ${hallName(hall)}; ${tk.length} treatment task${tk.length === 1 ? " is" : "s are"} still open this shift.`); tk.slice(0, 5).forEach(x => L.push(item(x))); if (!tk.length) tx.slice(0, 5).forEach(x => L.push(`- ${rname(x.r)} (${rloc(x.r)}): ${String(x.t.text).slice(0, 100)}${x.t.time ? " · " + x.t.time : ""}`));
    src.push("Treatment orders", "Tasks"); miss = "There is no separate treatment record yet; completion is read from tasks.";
  } else if (/document|chart|still need/.test(s)) {
    const prn = can("meds") ? prnPending().filter(p => p.hall === hall) : [], ud = udaList(hall).filter(u => u.due || u.overdue || !u.done).slice(0, 5), rev = tasksList(hall).filter(taskNeedsReview);
    L.push(`${prn.length} PRN follow-up${prn.length === 1 ? "" : "s"} to record, ${rev.length} task outcome${rev.length === 1 ? "" : "s"} awaiting nurse review, and ${open.filter(x => x.kind === "uda").length} assessment${open.filter(x => x.kind === "uda").length === 1 ? "" : "s"} due.`); prn.slice(0, 4).forEach(p => L.push(`- PRN follow-up: ${rname(S.res[p.rid] || p.r)}${p.med ? ", " + p.med : ""}`)); open.filter(x => x.kind === "uda").slice(0, 4).forEach(x => L.push(item(x)));
    sug = "Record PRN effectiveness first; it is time-limited."; src.push("eMAR", "Assessments", "Tasks"); miss = "Unsigned notes are not tracked in this demonstration.";
  } else if (/handoff|hand-off|report/.test(s)) {
    const sl = sinceLast(hall); L.push(`For the handoff from ${hallName(hall)}: ${late.length} past-due item${late.length === 1 ? "" : "s"}, ${sl.incidents.length} incident${sl.incidents.length === 1 ? "" : "s"}, ${sl.orders.filter(x => !x.o.verified).length} unverified order${sl.orders.filter(x => !x.o.verified).length === 1 ? "" : "s"}, ${can("meds") ? prnPending().filter(p => p.hall === hall).length : 0} PRN follow-ups pending.`);
    sug = "Open [Handoff](#handoff) to build the draft from this shift's charting, review it, then sign it yourself."; src.push("Shift timeline", "Incidents", "Orders"); miss = "I do not write or sign the report here.";
  } else if (/polic|procedure|how do we/.test(s)) {
    L.push("Facility policies and references are in the Knowledge Hub."); sug = "Open [Policies & References](#hub) and search for the topic."; src.push("Knowledge Hub"); miss = "I did not search the policy text for you in this scripted mode.";
  } else {
    L.push("In this demonstration I can answer these from the records:", "- What are my priorities today?", "- Am I on track with my shift?", "- What happened while I was away?", "- Which residents have new orders?", "- What treatments are outstanding?", "- What do I still need to document?", "- Prepare my shift handoff", "- Show me the relevant facility policy");
    miss = "Free-form clinical questions need the live assistant, which is not connected here.";
  }
  return `**From the record**\n${L.join("\n")}${sug ? `\n\n**Suggestion** (yours to decide): ${sug}` : ""}${src.length ? `\n\n**Sources:** ${src.join(", ")} · ${hallName(hall)} · read ${fmtT(now)}` : ""}${miss ? `\n\n**Not covered:** ${miss}` : ""}\n\nScripted answer built from the demonstration records. This is not a live clinical AI.`;
}

// ---------- Resident 360: more tabs ----------
function resTreatments(r) { const tx = r.treatments || [], tk = Object.values(S.tasks).filter(t => t.rid === r.id && !t.cancelled && /treat|wound|dress|weight|skin/i.test((t.type || "") + " " + (t.title || "")));
  return `${panel("Treatment orders", listOr(tx.map(t => `<li><div class="grow"><b>${esc(t.text)}</b><div class="faint tiny">${t.time ? "Scheduled " + esc(t.time) : "As ordered"} · ${t.active === false ? "inactive" : "active"}</div></div></li>`), "No treatment orders on file."))}${panel("Treatment tasks today", listOr(tk.map(t => `<li><div class="grow"><b>${esc(t.title)}</b><div class="faint tiny">${esc(taskStatus(t))} · due ${fmtT(taskDue(t))}</div></div><a class="btn sm" href="#tasks">Tasks</a></li>`), "No treatment tasks today."))}<div class="faint tiny">A separate treatment administration record is planned; today completion is recorded on the task.</div>`; }
function resAssess(r) { const us = Object.entries(S.udas || {}).filter(([id]) => id.startsWith(r.id + "_")).map(([id, u]) => ({ type: id.slice(r.id.length + 1), ...u })).sort((a, b) => (b.ts || 0) - (a.ts || 0));
  return panel("Assessments", listOr(us.map(u => `<li><div class="grow"><b>${esc(String(u.type).toUpperCase())}</b>${u.score != null ? ` · score ${esc(String(u.score))}` : ""}${u.level ? ` · ${esc(u.level)}` : ""}<div class="faint tiny">${u.ts ? fmtDT(u.ts) : "No date"}${u.by ? " · " + esc(u.by) : ""}</div></div></li>`), "No assessments completed yet."), can("notes") ? `<a class="btn sm" href="#udas">Assessments</a>` : ""); }
function resLabs(r) { const ls = (r.labs || []).slice().sort((a, b) => (b.ordered || 0) - (a.ordered || 0));
  return panel("Laboratory results", listOr(ls.map(l => `<li><div class="grow"><b>${esc(l.test)}</b> <span class="tag ${l.status === "Pending" ? "warn" : "info"}">${esc(l.status || "")}</span><div class="small">${l.result ? esc(String(l.result)) : "Result not back yet"}</div><div class="faint tiny">Ordered ${l.ordered ? fmtDT(l.ordered) : ""}</div></div></li>`), "No laboratory orders or results on file.")); }
function resOrders(r) { const os = (r.orders || []).slice().sort((a, b) => (b.ts || 0) - (a.ts || 0));
  return panel("Orders", listOr(os.map(o => `<li><div class="grow"><b>${esc(o.text)}</b><div class="faint tiny">${esc(o.by || "")}${o.ts ? " · " + fmtDT(o.ts) : ""} · ${o.verified ? "verified by " + esc(o.verifiedBy || "a nurse") : "not yet verified"}</div></div>${!o.verified && can("orders") ? `<button class="btn sm pri" data-act="verify" data-rid="${esc(r.id)}" data-id="${esc(o.id)}">Verify</button>` : ""}</li>`), "No orders on file besides medications."), `<span class="faint tiny">Medication orders are on the Medications tab</span>`); }
function resComms(r) { const nt = S.events.filter(e => e.rid === r.id && e.type === "notify").sort((a, b) => b.ts - a.ts), cs = concernsAll().filter(c => c.rid === r.id);
  return `${panel("Provider and family notifications", listOr(nt.map(e => `<li><div class="grow"><b>${esc(e.data.to || "")}${e.data.name ? ": " + esc(e.data.name) : ""}</b> <span class="tag ${e.data.response ? "info" : "warn"}">${e.data.response ? "answered" : esc(e.data.status || "sent")}</span><div class="small">${esc(e.data.reason || "")}</div>${e.data.response ? `<div class="small muted">Response: ${esc(String(e.data.response))}</div>` : ""}<div class="faint tiny">${esc(e.by)} · ${fmtDT(e.ts)}</div></div></li>`), "No notifications recorded."))}${panel("Concerns from the floor", listOr(cs.map(c => concernRow(c, false)), "No concerns reported for this resident."), roleKind() !== "admin" ? `<button class="btn sm" data-act="concernnew" data-rid="${esc(r.id)}">Report a concern</button>` : "")}${panel("Contacts", listOr((r.contacts || []).map(c => `<li><div class="grow"><b>${esc(c.name || "")}</b> <span class="faint small">${esc(c.rel || c.relation || "")}</span><div class="faint tiny">${esc(c.phone || "")}</div></div></li>`), "No contacts on file."))}`; }

// ---------- med pass: pick up where you left off ----------
function passResume(hid, T) {
  const items = passItems(hid, T), left = items.filter(x => !x.rec); if (!items.length || !left.length || left.length === items.length) return "";
  const mine = Object.values(S.mar || {}).filter(x => x.date === todayKey() && x.slot === T && (x.bySid === S.session.sid || x.by === S.session.name) && S.res[x.rid] && S.res[x.rid].hall === hid).sort((a, b) => b.ts - a.ts)[0], next = left[0].r;
  return `<div class="tipbox pass-resume"><b>Pick up where you left off.</b> ${mine ? `You last documented ${esc(rname(S.res[mine.rid]))} at ${fmtT(mine.ts)}. ` : ""}${left.length} dose${left.length === 1 ? "" : "s"} left on this pass; next is <b>${esc(rname(next))}</b>, room ${esc(rloc(next))}. <a class="btn sm" href="#r-${esc(next.id)}">Open chart</a><div class="faint tiny">Order of rooms is a suggestion. Orders, resident safety and facility policy come first.</div></div>`;
}

// ---------- Facet Copilot page (available to every clinical role, with or without live AI) ----------
const COPILOT_QS = ["What are my priorities today?", "Am I on track with my shift?", "What happened while I was away?", "Which residents have new orders?", "What treatments are outstanding?", "What do I still need to document?", "Prepare my shift handoff", "Show me the relevant facility policy"];
function copilotView() {
  if (roleKind() === "admin") return `<div class="page"><h1>Facet Copilot</h1><p class="muted">The Copilot answers questions about a clinical shift. It is not available to the Administrator role.</p></div>`;
  return `<div class="page"><div class="page-head"><div><h1>Facet Copilot</h1><div class="sub">${S.sample ? "Live assistant, reading only what your role may see. Drafts only; nothing saves on its own." : "Scripted answers built from the demonstration records. This is not a live clinical AI."}</div></div><div class="actions">${S.chat.length ? `<button class="btn" data-act="newchat">New conversation</button>` : ""}</div></div>
    <div class="slash-chips" style="margin-bottom:12px">${COPILOT_QS.map(q => `<button type="button" class="chip" data-act="copilotq" data-q="${esc(q)}">${esc(q)}</button>`).join("")}</div>
    <section class="panel" style="display:flex;flex-direction:column;min-width:0">${chatBox("p", "page-chat")}</section>
    <div class="faint tiny" style="margin-top:8px">Answers name the records they came from and what they did not cover. The Copilot never gives, holds or changes a medication, never changes an order and never signs documentation.</div></div>`;
}

// ---------- safeguards and guided scenarios ----------
function safeguardsView() {
  const done = [["Role-based access", "Each sign-in is tied to one staff record, and the database decides what that role may read and change."], ["Field-level rules", "For example an STNA can record vital signs but cannot change medications or orders."], ["Audit trail", "Actions are written to an insert-only log stamped with the real person and time."], ["Draft versus recorded", "AI and scripted text are drafts. A dose, note or assessment is recorded only when a clinician saves it."], ["Medication record rules", "Known statuses only, a reason when a dose is not given, and a dose cannot be moved to another resident."], ["Synthetic data only", "Every resident and staff member is fictional; the database refuses a resident not marked fictional."]];
  const plan = [["HIPAA-eligible hosting and signed BAAs", "Required before any real resident information."], ["Single sign-on and multi-factor authentication", "Demo accounts share one password today."], ["Encryption review, backup and tested recovery", "Provided by the hosting platform; not yet reviewed or tested for this product."], ["EHR integration (PointClickCare and others)", "Not connected; Facet works beside the EHR in this demonstration."], ["Access reviews and alerting on unusual access", "The audit trail exists; routine review tooling does not."], ["Notification delivery and preferences", "No e-mail, text or push delivery yet; alerts show in the app only."], ["12-hour and short shifts", "The shift model uses three 8-hour shifts today."]];
  const li = x => `<li><div class="grow"><b>${x[0]}</b><div class="small muted">${x[1]}</div></div></li>`;
  return `<div class="page"><div class="page-head"><div><h1>Safeguards</h1><div class="sub">What this demonstration actually enforces, and what a production system still needs</div></div></div>
    <div class="grid g2" style="align-items:start">${panel("Implemented in this demonstration", `<ul class="list">${done.map(li).join("")}</ul>`, `<span class="tag info">Working</span>`)}${panel("Planned for production", `<ul class="list">${plan.map(li).join("")}</ul>`, `<span class="tag warn">Not built</span>`)}</div>
    <div class="hint">This page is a plain description, not a HIPAA or SOC 2 statement. Do not enter real resident information.</div></div>`;
}
const SCENARIOS = [
  ["LPN begins and completes a shift", "lpn", [["Command Center", "myshift", "Review the start-of-shift briefing and begin the shift"], ["My Day", "myday", "Follow the shift hour by hour"], ["Check-off", "checkoff", "Finish the end-of-shift checklist"]]],
  ["Medication pass, interrupted and resumed", "lpn", [["Med Pass", "medpass", "Document a few doses, leave the page, then come back to the pick-up note"], ["Pass Planner", "planner", "See the suggested order for the pass"]]],
  ["STNA reports a resident concern", "cna", [["Command Center", "myshift", "Use Report a concern for one of your residents"]]],
  ["LPN reviews and escalates the concern", "lpn", [["Command Center", "myshift", "Choose Ruby Hall with the hall buttons, acknowledge the concern, then Escalate to RN"]]],
  ["RN completes clinical follow-up", "rn", [["Command Center", "myshift", "Record follow-up on the escalated concern"], ["Incidents", "incidents", "Open an incident and work through its follow-through steps"]]],
  ["New order acknowledgment", "rn", [["Morning Meeting", "standup", "Find the new orders waiting to be verified"], ["Floor Plan", "floorplan", "Open the resident, then the Orders tab, and verify"]]],
  ["PRN reassessment tracking", "lpn", [["Med Pass", "medpass", "Give a PRN, then record its follow-up when it comes due"]]],
  ["Resident admission", "rn", [["New Admission", "admit", "Admit a fictional resident to an open bed"]]],
  ["AI-assisted documentation review", "rn", [["Notes", "docs", "Start a note from a template, edit the draft, and save it yourself"]]],
  ["Shift handoff and responsibility transfer", "lpn", [["Handoff", "handoff", "Build the handoff draft, review it and send it"], ["Command Center", "myshift", "Sign in as the next nurse and acknowledge it"]]],
];
function scenariosView() {
  const me = Object.keys(S.staff).find(id => id === S.session.sid) || "";
  return `<div class="page"><div class="page-head"><div><h1>Guided scenarios</h1><div class="sub">Ten end-to-end walk-throughs on the shared demonstration facility. What one role does shows up for the others.</div></div></div>
    <div class="grid g2" style="align-items:start">${SCENARIOS.map(([t, who, steps], i) => { const st = S.staff[who] || {}, here = who === me; return `<section class="panel"><div class="panel-h"><h2>${i + 1}. ${esc(t)}</h2><div class="r">${here ? `<span class="tag info">You are signed in as this role</span>` : `<button class="btn sm" data-act="switchrole" data-sid="${esc(who)}">Switch to ${esc(st.role === "CNA" ? "STNA" : st.role || who)}</button>`}</div></div><ol class="scn">${steps.map(([l, h, d]) => `<li><div class="grow"><b>${esc(l)}</b><div class="small muted">${esc(d)}</div></div>${here ? `<a class="btn sm pri" href="#${h}">Open</a>` : ""}</li>`).join("")}</ol></section>`; }).join("")}</div>
    <div class="hint">Scenarios use the same records as the rest of the workspace. The Director of Nursing can reload the demonstration data to start again.</div></div>`;
}

async function calPaint(cells) { const me = S.session.sid, wk = todayKey(weekStart(S.calWeek || 0)), id = me + "_" + wk, slots = JSON.parse(JSON.stringify(((S.avail || {})[id] || {}).slots || {})); for (const [d, h] of cells) { slots[d] = slots[d] || {}; slots[d][h] = S.calBrush || "available"; } await write(db => db.doc("avail/" + id).set({ sid: me, week: wk, slots, ts: Date.now() })); }
function navGroups() { try { return (JSON.parse(localStorage.getItem("fc_navgrp") || "{}") || {})[S.session.sid] || {}; } catch { return {}; } }
function saveNavGroups(st) { try { const all = JSON.parse(localStorage.getItem("fc_navgrp") || "{}") || {}; all[S.session.sid] = st; localStorage.setItem("fc_navgrp", JSON.stringify(all)); } catch {} }
function view() {
  const v = S.view;
  if (v === "dashboard") return dashboardView();
  if (v === "floorplan") return floorplanView();
  if (v === "myday") return mydayView();
  if (v === "brief") return briefView();
  if (v === "availability") return availabilityView();
  if (v === "calendar") return calendarView();
  if (v === "schedule") return scheduleView();
  if (v === "copilot") return copilotView();
  if (v === "safeguards") return safeguardsView();
  if (v === "scenarios") return scenariosView();
  if (v === "myshift" || v === "shifttools") return myShiftView();
  if (v === "messages") return messagesView();
  if (v === "insights") return insightsView();
  if (v === "admit") return admitView();
  if (v === "wounds") return woundsView();
  if (v === "mds") return mdsView();
  if (v === "standup") return standupView();
  if (v === "desk") return deskView();
  if (v === "shifts") return shiftsView();
  if (v === "kudos") return kudosView();
  if (v === "training") return trainingView();
  if (v === "quality") return qualityView();
  if (v === "udas") return udasView();
  if (v === "performance") return performanceView();
  if (v.startsWith("hall-")) return hallView(v.slice(5));
  if (v.startsWith("r-")) return residentView(v.slice(2));
  if (v === "medpass" && can("meds")) return medpassView();
  if (v === "planner" && can("meds")) return plannerView();
  if (v === "monitor") return monitorView();
  if (v === "ask" && can("ai")) return askView();
  if (v === "checkoff") return checkoffView();
  if (v === "duties-nurse") return dutiesView("nurse");
  if (v === "duties-stna") return dutiesView("stna");
  if (v === "processes") return processesView();
  if (v === "orientation") return orientationView();
  if (v === "hub") return hubView();
  if (v === "survey") return surveyView();
  if (v === "ai" && (can("ai") || (window.__STANDALONE && can("notes")))) return ccView();
  if (v === "analytics") return analyticsView();
  if (v === "templates" && (can("notes") || can("notes.med"))) return templatesView();
  if (v === "docs" && (can("notes") || can("notes.med"))) return docsView();
  if (v === "incidents" && can("incidents")) return incidentsView();
  if (v === "handoff" && can("handoff")) return handoffView();
  if (v === "tasks") return tasksView();
  if (v === "admin" && (can("staff") || can("audit") || can("facility"))) return adminView();
  return `<div class="page"><h1>Not available</h1><p class="muted">Your role (${esc(S.session.role)}) doesn't have access to this module.</p><a class="btn" href="#dashboard">Go to dashboard</a></div>`;
}

// ---------- shared fragments ----------
const resLink = (r, extra = "") => r ? `<a href="#r-${r.id}" style="font-weight:700;color:inherit">${esc(rname(r))}</a> <span class="faint mono small">${esc(rloc(r))}</span>${extra}` : "—";
function alertRow(a) { const r = S.res[a.rid];
  return `<li class="stripe s${a.tier}"><div class="grow"><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">${sevChip(a.tier)} ${resLink(r)} <span class="faint small">${esc(hallName(r.hall))}</span></div>
    <div class="small" style="margin-top:3px"><b>${esc(a.label)}:</b> ${esc(a.detail)} <span class="faint">· rule: ${esc(a.rule)} · ${ago(a.ts)}</span></div></div>
    <div style="display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end">${can("vitals") ? `<button class="btn sm" data-act="vitals" data-rid="${r.id}">Recheck</button>` : ""}${can("notify") && a.tier >= 2 ? `<button class="btn sm" data-act="notify" data-rid="${r.id}" data-reason="${esc(a.label + ": " + a.detail)}">Notify provider</button>` : ""}</div></li>`; }
function taskRow(t, showRes = true) { const r = S.res[t.rid]; const st = taskState(t); const done = taskDoneRec(t);
  const pri = t.priority === "Urgent" ? 2 : t.priority === "High" ? 1 : 0;
  return `<li class="stripe ${st === "overdue" ? "s2" : ""}"><div class="grow"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="t">${esc(t.title)}</span>${pri ? sevChip(pri, t.priority) : ""}${st === "overdue" ? '<span class="status st-Overdue">Overdue</span>' : st === "soon" ? '<span class="tag warn">Due soon</span>' : ""}${(ts => TASK_TAG[ts] ? `<span class="tag ${TASK_TAG[ts]}" data-task-status>${esc(ts)}</span>` : "")(taskStatus(t))}</div>
    <div class="small muted">${showRes && r ? resLink(r) + " · " : ""}Due <span class="mono">${fmtT(taskDue(t))}</span> · ${esc(t.type)} · ${esc(t.assignee || "Unassigned")}${done ? ` · ${esc((done.status || "Completed").toLowerCase())} by ${esc(done.by)} ${fmtT(done.ts)}` : ""}</div>
    ${done && (done.reason || done.doc) ? `<div class="small" style="margin-top:3px">${done.reason ? `<b>${esc(done.reason)}</b>${done.doc ? " · " : ""}` : ""}${done.doc ? `“${esc(done.doc)}”` : ""}</div>` : ""}
    ${(x => x ? `<div class="small muted" style="margin-top:3px">Deferred to ${esc(x.to)} by ${esc(x.by)}: ${esc(x.reason)}</div>` : "")(!done && taskOcc(t, "defer"))}${(x => x ? `<div class="small" style="margin-top:3px"><b>Escalated</b> by ${esc(x.by)} ${fmtT(x.ts)}: ${esc(x.reason)}${x.resolved ? ` · <span class="muted">answered by ${esc(x.resolved.by)}: ${esc(x.resolved.note)}</span>` : ""}</div>` : "")(taskOcc(t, "escalated"))}${done && done.review ? `<div class="small muted" style="margin-top:3px">Reviewed by ${esc(done.review.by)} ${fmtT(done.review.ts)}: ${esc(done.review.note)}</div>` : ""}</div>
    <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end">${canReviewTasks() && taskNeedsReview(t) ? `<button class="btn sm pri" data-act="taskreview" data-id="${t.id}">Review</button>` : ""}${!done && canTask(t) ? `<button class="btn sm" data-act="complete" data-id="${t.id}">Complete</button><button class="btn sm ghost" data-act="taskmore" data-id="${t.id}" aria-label="More actions for this task">More</button>` : ""}</div></li>`; }
const panel = (title, body, right = "", cls = "") => `<section class="panel ${cls}"><div class="panel-h"><h2>${title}</h2><div class="r">${right}</div></div>${body}</section>`;
const listOr = (items, empty) => items.length ? `<ul class="list">${items.join("")}</ul>` : `<div class="empty">${esc(empty)}</div>`;

// ======================================================================
// Dashboard
// ======================================================================
function dashboardDetails() {
  const all = residents(); const alerts = allAlerts(); const sh = shiftNow();
  const resAlert = {}; alerts.forEach(a => { resAlert[a.rid] = Math.max(resAlert[a.rid] || 0, a.tier); });
  const immediate = alerts.filter(a => a.tier >= 2);
  const abnormalRes = Object.keys(resAlert).length;
  const tasks = tasksList(); const overdue = tasks.filter(t => taskState(t) === "overdue");
  const T = currentPass(); const passAll = passItems("all", T); const passPend = passAll.filter(x => !x.rec);
  const cic = S.events.filter(e => (e.type === "incident" && e.data.kind !== "Fall") || (e.type === "note" && e.data.kind === "Change in condition")).filter(e => Date.now() - e.ts < DAY);
  const falls = S.events.filter(e => e.type === "incident" && Date.now() - e.ts < 72 * H);
  const notif = S.events.filter(e => e.type === "notify" && e.data.status === "pending");
  const prn = prnPending();
  const pendDoc = [...prn.map(p => ({ kind: "PRN effectiveness", r: S.res[p.rid], text: `${p.med} given ${fmtT(p.ts)} — document effectiveness`, overdue: Date.now() - p.ts > 60 * MIN, act: `data-act="prneffect" data-id="${esc(p.id)}"` })),
    ...S.events.filter(e => e.type === "incident" && (e.data.outcome || "").toLowerCase() === "pending").map(e => ({ kind: "Incident outcome", r: S.res[e.rid], text: `${e.data.kind}: outcome not yet documented`, overdue: Date.now() - e.ts > 4 * H, act: `data-act="incidentview" data-id="${e.id}"` })),
    ...tasks.filter(t => t.type === "Documentation" && !taskDoneRec(t)).map(t => ({ kind: "Documentation", r: S.res[t.rid], text: t.title, overdue: taskState(t) === "overdue", act: `data-act="complete" data-id="${t.id}"` }))];
  const orders = []; const labs = []; for (const r of all) { (r.orders || []).filter(o => !o.verified).forEach(o => orders.push({ r, o })); (r.labs || []).filter(l => l.status === "Pending").forEach(l => labs.push({ r, l })); }
  const tx = tasks.filter(t => ["Treatment", "Wound care", "Dressing change"].includes(t.type) && !taskDoneRec(t)).slice(0, 8);
  const handoffs = S.events.filter(e => e.type === "handoff");
  const hoAlerts = [];
  handoffs.filter(e => !e.data.ack).forEach(e => hoAlerts.push({ tier: 1, text: `Handoff from ${e.by} (${e.data.scope === "all" ? "facility" : hallName(e.data.scope)}) not yet acknowledged`, act: `data-act="ackhandoff" data-id="${e.id}"`, btn: "Acknowledge" }));
  if (sh.end - Date.now() < 90 * MIN) halls().forEach(h => { if (!handoffs.some(e => e.ts >= sh.start && (e.data.scope === h.id || e.data.scope === "all"))) hoAlerts.push({ tier: 1, text: `${h.name}: ${sh.name} shift ends ${fmtT(sh.end)} — handoff report not started`, act: `href="#handoff" data-act="hoscope" data-hall="${h.id}"`, btn: "Start handoff", link: true }); });

  const statBtn = (v, label, href, tier = 0, sub = "") => `<a class="stat ${tier ? "s" + tier : ""}" href="${href}" style="text-decoration:none"><span class="label">${esc(label)}</span><span class="v">${v}${sub ? ` <small>${sub}</small>` : ""}</span></a>`;
  const hallCards = halls().map(h => { const rs = residents(h.id); const al = rs.map(topTier); const hp = passItems(h.id, T);
    const ov = tasks.filter(t => t.hall === h.id && taskState(t) === "overdue").length;
    return `<a class="hall" href="#hall-${h.id}" style="text-decoration:none"><div class="hall-top"><h3>${gemDot(h)}${esc(h.name)}</h3><span class="faint small">${esc(h.unit || "")}</span><span class="cen">${rs.length}/${h.capacity}</span></div>
      <div class="bar" aria-label="Census ${rs.length} of ${h.capacity}"><i style="width:${Math.min(100, rs.length / h.capacity * 100)}%"></i></div>
      <div class="hall-kv"><div><span class="label">Critical</span><b style="color:var(--emerg)">${al.filter(x => x === 3).length}</b></div><div><span class="label">Urgent</span><b style="color:var(--urgent)">${al.filter(x => x === 2).length}</b></div><div><span class="label">Attention</span><b style="color:var(--attn)">${al.filter(x => x === 1).length}</b></div><div><span class="label">Overdue</span><b>${ov}</b></div></div>
      <div class="small muted">${T} pass: <b class="mono">${hp.filter(x => x.rec).length}/${hp.length}</b> documented</div></a>`; }).join("");
  const capacity = halls().reduce((s, h) => s + (+h.capacity || 0), 0);
  return `
    <div class="grid g2">
      ${panel("Outstanding notifications", listOr(notif.map(e => { const r = S.res[e.rid]; return `<li><div class="grow"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="tag ${e.data.to === "Provider" ? "warn" : ""}">${esc(e.data.to)}</span>${resLink(r)}</div><div class="small">${esc(e.data.reason)}</div><div class="faint tiny">${esc(e.data.name || "")} · opened ${ago(e.ts)} by ${esc(e.by)}</div></div>${can("notify") ? `<button class="btn sm" data-act="notifyresp" data-id="${e.id}">Record response</button>` : ""}</li>`; }), "All provider and family notifications are complete."))}
      ${panel("Upcoming medication passes", `<div class="tbl-wrap"><table><thead><tr><th>Pass</th>${halls().map(h => `<th class="num">${esc(h.name)}</th>`).join("")}</tr></thead><tbody>${passTimes().filter(t => slotTs(t) + 60 * MIN >= Date.now()).map(t => `<tr><td class="mono">${t}${t === T ? ' <span class="tag code">now</span>' : ""}</td>${halls().map(h => { const it = passItems(h.id, t); const pend = it.filter(x => !x.rec).length; return `<td class="num mono">${pend ? `<b>${pend}</b>` : '<span class="faint">0</span>'} <span class="faint">/ ${it.length}</span></td>`; }).join("")}</tr>`).join("") || `<tr><td colspan="9" class="faint">No passes remain today.</td></tr>`}</tbody></table></div><div class="empty" style="padding-top:0">Pending doses / scheduled doses per hall.</div>`, can("meds") ? `<a class="btn sm" href="#medpass">Open med pass</a>` : "")}
      ${panel("Overdue nursing tasks", listOr(overdue.slice(0, 8).map(t => taskRow(t)), "No overdue tasks."), `<a class="btn sm" href="#tasks">All tasks</a>`)}
      ${panel("Pending documentation", listOr(pendDoc.slice(0, 10).map(d => `<li class="stripe ${d.overdue ? "s1" : ""}"><div class="grow"><div style="display:flex;gap:8px;flex-wrap:wrap"><span class="tag">${esc(d.kind)}</span>${resLink(d.r)}</div><div class="small">${esc(d.text)}</div></div>${(can("notes") || can("mar")) ? `<button class="btn sm" ${d.act}>Document</button>` : ""}</li>`), "Nothing waiting to be documented."))}
      ${panel("New changes in condition (24 h)", listOr(cic.map(e => { const r = S.res[e.rid]; return `<li class="stripe s2"><div class="grow">${resLink(r)} <span class="tag">${esc(e.data.kind)}</span><div class="small">${esc(e.data.title || e.data.text || "").slice(0, 180)}</div><div class="faint tiny">${fmtDT(e.ts)} · ${esc(e.by)}</div></div></li>`; }), "No changes in condition documented in the last 24 hours."))}
      ${panel("Recent falls and incidents (72 h)", listOr(falls.map(e => { const r = S.res[e.rid]; return `<li><div class="grow"><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><span class="tag ${e.data.kind === "Fall" ? "warn" : ""}">${esc(e.data.kind)}</span>${resLink(r)}</div><div class="small">${esc(e.data.title)}</div><div class="faint tiny">${fmtDT(e.ts)} · outcome: ${esc(e.data.outcome || "—")}</div></div><button class="btn sm" data-act="incidentview" data-id="${e.id}">View</button></li>`; }), "No incidents in the last 72 hours."), can("incidents") ? `<a class="btn sm" href="#incidents">Incidents</a>` : "")}
      ${panel("Upcoming treatments", listOr(tx.map(t => taskRow(t)), "No treatments outstanding today."))}
      ${panel("Shift handoff alerts", listOr(hoAlerts.map(a => `<li class="stripe s1"><div class="grow small">${esc(a.text)}</div>${can("handoff") ? (a.link ? `<a class="btn sm" ${a.act}>${a.btn}</a>` : `<button class="btn sm" ${a.act}>${a.btn}</button>`) : ""}</li>`), "Handoffs are up to date."))}
      ${panel("New orders requiring verification", listOr(orders.map(({ r, o }) => `<li class="stripe s1"><div class="grow">${resLink(r)}<div class="small">${esc(o.text)}</div><div class="faint tiny">${esc(o.by)} · ${fmtDT(o.ts)}</div></div>${can("orders") ? `<button class="btn sm" data-act="verify" data-rid="${r.id}" data-id="${o.id}">Verify</button>` : ""}</li>`), "No orders waiting for verification."))}
      ${panel("Pending laboratory results", listOr(labs.map(({ r, l }) => `<li><div class="grow">${resLink(r)}<div class="small">${esc(l.test)}</div><div class="faint tiny">Ordered ${fmtDT(l.ordered)}</div></div>${can("orders") ? `<button class="btn sm" data-act="labresult" data-rid="${r.id}" data-id="${l.id}">Enter result</button>` : ""}</li>`), "No pending labs."))}
    </div>`;
}

// ======================================================================
// Hall workspace
// ======================================================================
function residentCard(r) {
  const t = topTier(r); const a = alertsFor(r)[0];
  const T = currentPass(); const due = (r.meds || []).filter(m => m.status === "active" && !m.prn && (m.times || []).includes(T) && !S.mar[marId(r.id, m.id, T)]).length;
  const tasks = tasksList().filter(k => k.rid === r.id && !taskDoneRec(k)).length;
  const lv = lastVitalsTs(r);
  return `<a class="rcard stripe s${t}" href="#r-${r.id}" style="text-decoration:none">
    <div class="rc-top">${facetFace(r)}<span class="rc-room">${esc(rloc(r))}</span><div class="rc-name">${esc(r.last)}, ${esc(r.first)} <span class="faint small" style="font-weight:400">${age(r.dob)}${esc(r.sex)}</span></div></div>
    <div class="rc-tags"><span class="tag code">${esc(r.code)}</span>${(r.allergies || []).filter(x => x !== "NKDA").map(x => `<span class="tag allergy">${esc(x)}</span>`).join("")}${r.fallRisk === "High" ? '<span class="tag warn">High fall risk</span>' : ""}${(r.flags || []).slice(0, 2).map(f => `<span class="tag warn">${esc(f)}</span>`).join("")}</div>
    ${a ? `<div class="small">${sevChip(a.tier)} <b>${esc(a.label)}</b> <span class="muted">${esc(a.detail)}</span></div>` : `<div class="small faint">No active flags</div>`}
    <div class="rc-foot"><span>${can("meds") ? `Meds due ${T}: <b class="mono">${due}</b>` : ""}</span><span>Tasks: <b class="mono">${tasks}</b></span><span>Vitals ${lv ? ago(lv) : "—"}</span></div></a>`;
}
function hallView(hid) {
  const h = halls().find(x => x.id === hid); if (!h) return `<div class="page"><h1>Hall not found</h1></div>`;
  S.hall = hid;
  const q = ($("#hall-q") || {}).value || ""; const f = S.filters["hallf-" + hid] || "all";
  let rs = residents(hid);
  if (q) rs = rs.filter(r => (rname(r) + " " + rloc(r)).toLowerCase().includes(q.toLowerCase()));
  if (f === "flagged") rs = rs.filter(r => topTier(r) >= 1); if (f === "urgent") rs = rs.filter(r => topTier(r) >= 2);
  rs.sort((a, b) => f === "acuity" || f !== "all" ? topTier(b) - topTier(a) || a.room.localeCompare(b.room) : 0);
  const T = currentPass(); const hp = passItems(hid, T); const al = allAlerts(hid); const tk = tasksList(hid).filter(t => !taskDoneRec(t));
  return `<div class="page">
    <div class="page-head"><div><h1>${esc(h.name)}</h1><div class="sub">${esc(h.unit || "")} · ${residents(hid).length} of ${h.capacity} beds occupied · assigned: ${esc([...new Set(tk.map(t => t.assignee))].slice(0, 2).join(", ") || "—")}</div></div>
      <div class="actions">${can("meds") ? `<a class="btn" href="#medpass" data-act="setpasshall" data-hall="${hid}">${I.pill} ${T} pass <span class="mono">${hp.filter(x => x.rec).length}/${hp.length}</span></a>` : ""}${can("handoff") ? `<a class="btn" href="#handoff" data-act="hoscope" data-hall="${hid}">Handoff report</a>` : ""}${can("admit") ? `<button class="btn" data-act="admit" data-hall="${hid}">${I.plus} Admit</button>` : ""}</div></div>
    <div class="stats">
      <div class="stat"><span class="label">Residents</span><span class="v">${residents(hid).length}</span></div>
      <div class="stat s3"><span class="label">Emergency</span><span class="v">${new Set(al.filter(a => a.tier === 3).map(a => a.rid)).size}</span></div>
      <div class="stat s2"><span class="label">Urgent review</span><span class="v">${new Set(al.filter(a => a.tier === 2).map(a => a.rid)).size}</span></div>
      <div class="stat s1"><span class="label">Attention</span><span class="v">${new Set(al.filter(a => a.tier === 1).map(a => a.rid)).size}</span></div>
      <div class="stat ${tk.some(t => taskState(t) === "overdue") ? "s2" : ""}"><span class="label">Open tasks</span><span class="v">${tk.length} <small>${tk.filter(t => taskState(t) === "overdue").length} overdue</small></span></div>
    </div>
    <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">
      <input type="search" id="hall-q" placeholder="Search name or room" style="max-width:280px" data-live="1">
      <div class="seg" role="group" aria-label="Filter">${[["all", "Room order"], ["acuity", "By acuity"], ["flagged", "Flagged"], ["urgent", "Urgent+"]].map(([k, l]) => `<button aria-pressed="${f === k}" data-act="hallf" data-hall="${hid}" data-f="${k}">${l}</button>`).join("")}</div>
    </div>
    <div class="rcards">${rs.map(residentCard).join("") || `<div class="empty">No residents match.</div>`}</div>
  </div>`;
}

// ======================================================================
// Resident profile
// ======================================================================
function residentView(rid) {
  const r = S.res[rid]; if (!r) return `<div class="page"><h1>Resident not found</h1><a class="btn" href="#dashboard">Back to dashboard</a></div>`;
  if (!S.viewedRes.has(rid)) { S.viewedRes.add(rid); audit("Viewed resident record", rname(r) + " " + rloc(r)); }
  const al = alertsFor(r); const tab = S.tab;
  const allergies = (r.allergies || []).filter(x => x !== "NKDA");
  const tabs = [["overview", "Overview"], ["vitals", "Vitals & trends"], can("meds") ? ["meds", "Medications & MAR"] : null, ["notes", "Notes"], ["treatments", "Treatments"], ["assess", "Assessments"], ["labs", "Labs"], can("orders") || can("meds") ? ["orders", "Orders"] : null, ["incidents", "Incidents"], ["comms", "Communication"], ["care", "Care plan & ADLs"], ["timeline", "Timeline"]].filter(Boolean);
  return `<div class="page">
    <div><a href="#hall-${r.hall}" class="small">← ${esc(hallName(r.hall))}</a></div>
    <section class="panel"><div class="rhead">
      ${facetFace(r, "lg")}
      <div style="display:flex;flex-direction:column;gap:6px;min-width:0"><h1>${esc(r.first)} ${esc(r.last)} <span class="faint" style="font-size:1rem;font-weight:500">· fictional</span></h1>
        <div class="muted"><span class="mono">${esc(rloc(r))}</span> · ${esc(hallName(r.hall))} · ${age(r.dob)} y ${esc(r.sex)} · DOB ${fmtD(r.dob)} · admitted ${fmtD(r.admit)}</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">${al[0] ? sevChip(al[0].tier) : sevChip(0)}${newsChip(r)}${chipBar(r, canQuick())}</div></div>
      <div class="ra" style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end">
        <button class="btn" data-act="ressum" data-rid="${rid}">${I.spark} This week</button>
        ${can("vitals") ? `<button class="btn" data-act="vitals" data-rid="${rid}">Record vitals</button>` : ""}
        ${noteKindsAllowed().length ? `<button class="btn" data-act="note" data-rid="${rid}">${I.spark} Note</button>` : ""}
        ${can("incidents") ? `<button class="btn" data-act="incident" data-rid="${rid}">Incident</button>` : ""}
        ${can("notify") ? `<button class="btn" data-act="notify" data-rid="${rid}">Notify</button>` : ""}
        ${can("tasks") ? `<button class="btn" data-act="newtask" data-rid="${rid}">Task</button>` : ""}
        <button class="btn" data-act="facesheet" data-rid="${rid}">${I.sheet} Face sheet</button>
        ${can("ai") ? `<button class="btn pri" data-act="summarize" data-rid="${rid}">${I.spark} Summarize</button>` : ""}
      </div></div>
      <div style="padding:0 16px 14px">${allergies.length ? `<div class="allergy-banner">${I.alert.replace("<svg", '<svg width="18" height="18"')} ALLERGIES: ${allergies.map(esc).join(" · ")}</div>` : `<div class="tag ok">No known drug allergies</div>`}</div>
    </section>
    ${al.length ? panel("Active clinical flags", listOr(al.map(a => `<li class="stripe s${a.tier}"><div class="grow">${sevChip(a.tier)} <b>${esc(a.label)}</b> — ${esc(a.detail)}<div class="faint small">Rule: ${esc(a.rule)} · ${fmtDT(a.ts)}</div></div>${can("notify") && a.tier >= 2 ? `<button class="btn sm" data-act="notify" data-rid="${rid}" data-reason="${esc(a.label + ": " + a.detail)}">Notify provider</button>` : ""}</li>`), ""), `<span class="faint tiny">Flags come from configured parameters — nursing judgment decides the response.</span>`) : ""}
    <div class="tabs" role="tablist">${tabs.map(([k, l]) => `<button role="tab" aria-selected="${tab === k}" data-act="tab" data-tab="${k}">${l}</button>`).join("")}</div>
    ${tab === "vitals" ? resVitals(r) : tab === "meds" ? resMeds(r) : tab === "notes" ? resNotes(r) : tab === "treatments" ? resTreatments(r) : tab === "assess" ? resAssess(r) : tab === "labs" ? resLabs(r) : tab === "orders" ? resOrders(r) : tab === "comms" ? resComms(r) : tab === "incidents" ? resIncidents(r) : tab === "care" ? resCare(r) : tab === "timeline" ? resTimeline(r) : resOverview(r)}
  </div>`;
}
function resOverview(r) {
  const L = latestV(r); const tk = tasksList().filter(t => t.rid === r.id);
  const kv = (k, v) => `<div><span class="label">${esc(k)}</span><b>${v}</b></div>`;
  const risks = (() => { try { return complianceFindings().filter(f => f.rid === r.id); } catch { return []; } })();
  return `${r.hospital ? `<div class="ai-box" style="border-color:var(--attn);background:var(--attn-soft)"><b>Returned from hospital ${fmtDT(r.hospital.returned)}</b><div class="small">${esc(r.hospital.reason)} · ${esc(r.hospital.from)}</div><div class="small"><b>What changed:</b> ${esc(r.hospital.changes)}</div><div class="faint small">${esc(r.hospital.followUp)}</div></div>` : ""}${risks.length ? panel(`Survey risks <span class="tag warn">${risks.length}</span>`, listOr(risks.map(f => findingRow(f, false)), ""), `<a class="btn sm ghost" href="#survey">Survey Ready</a>`) : ""}<div><div class="label" style="margin:0 2px 8px">Last 7 days</div>${trendCharts(r)}</div><div class="grid g2">
    ${panel("Clinical summary", `<div class="panel-b"><div class="kv">
      ${kv("Diagnoses", (r.dx || []).map(esc).join("<br>"))}${kv("Diet", esc(r.diet))}${kv("Mobility", esc(r.mobility))}${kv("Cognition", esc(r.cognition))}
      ${kv("Behavior", esc(r.behavior))}${kv("Baseline LOC", esc((r.baseline || {}).loc || "—"))}</div>
      <p class="small muted" style="margin:12px 0 0"><b>History:</b> ${esc(r.history)}</p></div>`)}
    ${panel("Latest vitals", `<div class="panel-b"><div class="kv">
      ${kv("BP", L.sbp ? `<span class="mono">${L.sbp.v}/${L.dbp ? L.dbp.v : "—"}</span>` : "—")}${kv("HR", L.hr ? `<span class="mono">${L.hr.v}</span>` : "—")}${kv("RR", L.rr ? `<span class="mono">${L.rr.v}</span>` : "—")}${kv("Temp", L.temp ? `<span class="mono">${L.temp.v}°F</span>` : "—")}
      ${kv("SpO₂", L.spo2 ? `<span class="mono">${L.spo2.v}%</span>` : "—")}${kv("BG", L.bg ? `<span class="mono">${L.bg.v}</span>` : "—")}${kv("Pain", L.pain ? `<span class="mono">${L.pain.v}/10</span>` : "—")}${kv("Weight", L.wt ? `<span class="mono">${L.wt.v} lb</span>` : "—")}</div>
      <p class="faint small" style="margin:10px 0 0">Last recorded ${lastVitalsTs(r) ? fmtDT(lastVitalsTs(r)) : "—"}</p></div>`, can("vitals") ? `<button class="btn sm" data-act="vitals" data-rid="${r.id}">Record</button>` : "")}
    ${panel("Providers & contacts", `<div class="panel-b"><div class="kv">${kv("Attending", esc(r.physician.name) + `<span class="faint small mono">${esc(r.physician.phone)}</span>`)}${kv("Pharmacy", esc(r.pharmacy))}
      ${(r.contacts || []).map(c => kv(c.rel + (c.primary ? " · primary" : ""), esc(c.name) + `<span class="faint small mono">${esc(c.phone)}</span>`)).join("")}</div></div>`)}
    ${r.prefs ? panel("About " + esc(r.prefs.name || r.first), `<div class="panel-b"><div class="kv">${kv("Prefers to be called", esc(r.prefs.name || r.first))}${kv("Mornings", esc(r.prefs.wake))}${kv("Evenings", esc(r.prefs.bedtime))}${kv("Bathing", esc(r.prefs.bathing))}${kv("Enjoys", (r.prefs.likes || []).map(esc).join("<br>"))}${kv("Food & drink", esc(r.prefs.food))}${kv("What helps", esc(r.prefs.comfort))}</div></div>`) : ""}
    ${(r.appointments || []).length || r.therapy ? panel("Appointments & therapy", `<ul class="list">${(r.appointments || []).map(a => `<li><div class="grow"><div class="small"><b>${esc(a.what)}</b> · ${esc(a.where)}</div><div class="faint tiny">${esc(a.transport)} · ${esc(a.escort)}</div></div><span class="mono small">${esc(a.date.slice(5))} ${esc(a.time)}</span></li>`).join("")}${r.therapy ? `<li><div class="grow"><div class="small"><b>Therapy:</b> ${esc(r.therapy.disciplines.join(", "))} · ${r.therapy.minutes} min/day</div><div class="faint tiny">Goal: ${esc(r.therapy.goal)}${r.therapy.target ? " · target " + esc(r.therapy.target.slice(5)) : ""} · ${esc(r.therapy.precautions)}</div></div><span class="mono small">${r.therapy.schedule.map(x => esc(x.d + " " + x.time)).join("<br>")}</span></li>` : ""}</ul>`) : ""}
    ${panel("Today's tasks", listOr(tk.map(t => taskRow(t, false)), "No tasks for today."), can("tasks") ? `<button class="btn sm" data-act="newtask" data-rid="${r.id}">Add task</button>` : "")}
    ${panel("Treatment orders", listOr((r.treatments || []).filter(t => t.active).map(t => `<li><div class="grow small">${esc(t.text)}</div><span class="mono small">${esc(t.time)}</span></li>`), "No active treatment orders."))}
    ${panel("Orders & labs", listOr([...(r.orders || []).map(o => `<li><div class="grow"><div class="small">${esc(o.text)}</div><div class="faint tiny">${esc(o.by)} · ${fmtDT(o.ts)}${o.verified ? ` · verified by ${esc(o.verifiedBy)}` : ""}</div></div>${o.verified ? '<span class="tag ok">Verified</span>' : can("orders") ? `<button class="btn sm" data-act="verify" data-rid="${r.id}" data-id="${o.id}">Verify</button>` : '<span class="tag warn">Unverified</span>'}</li>`),
      ...(r.labs || []).map(l => `<li><div class="grow"><div class="small"><b>Lab:</b> ${esc(l.test)}</div><div class="faint tiny">${l.status === "Pending" ? "Pending since " + fmtDT(l.ordered) : esc(l.result)}</div></div>${l.status === "Pending" && can("orders") ? `<button class="btn sm" data-act="labresult" data-rid="${r.id}" data-id="${l.id}">Enter result</button>` : `<span class="tag ${l.status === "Pending" ? "warn" : "ok"}">${esc(l.status)}</span>`}</li>`)], "No new orders or labs."))}
  </div>`;
}
function spark(r, key, label, unit, lo, hi) {
  const pts = vitalsSorted(r).filter(v => v[key] != null && v[key] !== "").map(v => ({ t: v.ts, v: +v[key] }));
  if (!pts.length) return `<div class="spark"><div class="spark-h"><span class="label">${label}</span></div><div class="faint small" style="padding:20px 0">No readings</div></div>`;
  const W = 260, Hh = 70, P = 6; const vs = pts.map(p => p.v); let mn = Math.min(...vs, lo ?? Infinity), mx = Math.max(...vs, hi ?? -Infinity); if (mn === mx) { mn -= 1; mx += 1; } const padv = (mx - mn) * .12; mn -= padv; mx += padv;
  const t0 = pts[0].t, t1 = pts[pts.length - 1].t || t0 + 1; const x = t => P + (t1 === t0 ? (W - 2 * P) / 2 : (t - t0) / (t1 - t0) * (W - 2 * P)); const y = v => Hh - P - (v - mn) / (mx - mn) * (Hh - 2 * P);
  const line = pts.map((p, i) => `${i ? "L" : "M"}${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`).join(""); const area = line + `L${x(t1).toFixed(1)},${Hh - P}L${x(t0).toFixed(1)},${Hh - P}Z`;
  const last = pts[pts.length - 1]; const out = (lo != null && last.v < lo) || (hi != null && last.v > hi);
  const band = lo != null && hi != null ? `<rect x="${P}" y="${y(hi).toFixed(1)}" width="${W - 2 * P}" height="${Math.max(0, y(lo) - y(hi)).toFixed(1)}" fill="var(--ok-soft)"/>` : "";
  return `<div class="spark"><div class="spark-h"><span class="label">${label}</span><b style="color:${out ? "var(--urgent)" : "var(--ink)"}">${last.v}</b><span class="faint small">${unit}</span><span class="faint tiny" style="margin-left:auto">${pts.length} readings</span></div>
    <svg viewBox="0 0 ${W} ${Hh}" preserveAspectRatio="none" role="img" aria-label="${label} trend, latest ${last.v}">${band}<line x1="${P}" x2="${W - P}" y1="${Hh / 2}" y2="${Hh / 2}" stroke="var(--line)" stroke-dasharray="2 3"/><path d="${area}" fill="var(--accent-soft)" opacity=".7"/><path d="${line}" fill="none" stroke="var(--accent)" stroke-width="2" vector-effect="non-scaling-stroke"/><circle cx="${x(last.t)}" cy="${y(last.v)}" r="3.5" fill="${out ? "var(--urgent)" : "var(--accent)"}"/></svg>
    ${lo != null && hi != null ? `<div class="faint tiny">Shaded: resident parameters ${lo}–${hi}</div>` : ""}</div>`;
}
function resVitals(r) {
  const p = r.params || {}; const v = vitalsSorted(r).slice().reverse();
  return `${trendCharts(r)}<div class="sparks">${spark(r, "temp", "Temperature", "°F", 96.5, p.tempHi)}${spark(r, "rr", "Resp. rate", "/min", 12, p.rrHi || 24)}${spark(r, "pain", "Pain", "/10", 0, 6)}${spark(r, "wt", "Weight", "lb", r.baseline.wt * (1 - (p.wtPct || 5) / 100), r.baseline.wt * (1 + (p.wtPct || 5) / 100))}</div>
  ${panel("Vital sign history", `<div class="tbl-wrap"><table><thead><tr><th>Time</th><th class="num">BP</th><th class="num">HR</th><th class="num">RR</th><th class="num">Temp</th><th class="num">SpO₂</th><th class="num">BG</th><th class="num">Pain</th><th class="num">Wt</th><th>LOC</th><th>By</th></tr></thead><tbody>${v.map(x => `<tr><td class="mono small">${fmtDT(x.ts)}</td><td class="num mono">${x.sbp ? x.sbp + "/" + (x.dbp || "—") : "—"}</td><td class="num mono">${x.hr ?? "—"}</td><td class="num mono">${x.rr ?? "—"}</td><td class="num mono">${x.temp ?? "—"}</td><td class="num mono">${x.spo2 ?? "—"}</td><td class="num mono">${x.bg ?? "—"}</td><td class="num mono">${x.pain ?? "—"}</td><td class="num mono">${x.wt ?? "—"}</td><td class="small">${esc(x.loc || "")}</td><td class="small muted">${esc(x.by || "")}</td></tr>`).join("")}</tbody></table></div>`, can("vitals") ? `<button class="btn sm" data-act="vitals" data-rid="${r.id}">Record vitals</button>` : "")}
  ${panel("Alert parameters", `<div class="panel-b"><div class="kv">${[["SBP range", `${p.sbpLo}–${p.sbpHi}`], ["HR range", `${p.hrLo}–${p.hrHi}`], ["RR max", p.rrHi || 24], ["Temp alert", `≥ ${p.tempHi}°F`], ["SpO₂ goal", `≥ ${p.spo2Lo}%`], ["BG range", `${p.bgLo}–${p.bgHi}`], ["Weight change", `≥ ${p.wtPct}%`]].map(([k, v]) => `<div><span class="label">${k}</span><b class="mono">${esc(v)}</b></div>`).join("")}</div><p class="hint" style="margin:10px 0 0">Resident-specific parameters from orders. Emergency and urgent thresholds are facility-wide rules shown on each flag.</p></div>`, can("params") ? `<button class="btn sm" data-act="params" data-rid="${r.id}">Edit parameters</button>` : "")}`;
}
function resMeds(r) {
  const hist = S.marHist[r.id];
  if (!hist && S.db) { S.marHist[r.id] = "loading"; S.db.collection("mar").where("rid", "==", r.id).orderBy("ts", "desc").limit(150).get().then(s => { S.marHist[r.id] = s.docs.map(d => d.data()); render(); }).catch(() => { S.marHist[r.id] = []; render(); }); }
  const todayRecs = Object.values(S.mar).filter(m => m.rid === r.id);
  const rows = (hist && hist !== "loading" ? [...todayRecs, ...hist.filter(h => h.date !== todayKey())] : todayRecs).sort((a, b) => b.ts - a.ts);
  const medRow = m => { const fl = medFlags(r, m); return `<tr><td><b>${esc(m.name)}</b> ${esc(m.dose)} <span class="faint">${esc(m.route)}</span>${m.prn ? ' <span class="tag">PRN</span>' : ""}<div class="faint small">${esc(m.indication)}</div>${fl.map(f => `<div class="flag ${f.lvl}">${f.lvl === "block" ? "⛔" : "⚠"} ${esc(f.text)}</div>`).join("")}</td><td class="small">${esc(m.freq)}</td><td class="mono small">${m.prn ? "PRN" : (m.times || []).join(", ")}</td><td class="small">${fmtD(m.start)} → ${fmtD(m.expires)}</td></tr>`; };
  return `<div class="grid">
    ${panel("Active medication orders", `<div class="tbl-wrap"><table><thead><tr><th>Medication</th><th>Frequency</th><th>Times</th><th>Order dates</th></tr></thead><tbody>${(r.meds || []).filter(m => m.status === "active").map(medRow).join("")}</tbody></table></div>`, `<span class="faint tiny">Orders change only through the prescriber and pharmacy.</span>${can("mar") ? ` <a class="btn sm" href="#medpass" data-act="setpasshall" data-hall="${r.hall}">Open med pass</a> <button class="btn sm" data-act="prn" data-rid="${r.id}">Give PRN</button>` : ""}`)}
    ${panel("Medication administration history", hist === "loading" ? `<div class="empty"><span class="spin"></span> Loading history…</div>` : rows.length ? `<div class="tbl-wrap"><table><thead><tr><th>Date</th><th>Slot</th><th>Medication</th><th>Status</th><th>Notes</th><th>By</th></tr></thead><tbody>${rows.map(m => `<tr><td class="mono small">${fmtDT(m.ts)}</td><td class="mono small">${esc(m.slot)}</td><td class="small">${esc(m.med)}</td><td><span class="status st-${esc(String(m.status).replace(/ /g, "-"))}">${esc(m.status)}</span></td><td class="small">${esc([m.reason, m.prn && m.effect ? "Effect: " + m.effect : m.prn ? "Effectiveness pending" : "", m.bg ? "BG " + m.bg : "", m.units ? m.units + " units" : ""].filter(Boolean).join(" · "))}</td><td class="small muted">${esc(m.by)}</td></tr>`).join("")}</tbody></table></div>` : `<div class="empty">No administration records yet.</div>`)}
  </div>`;
}
function resNotes(r) { const notes = S.events.filter(e => e.rid === r.id && e.type === "note");
  return panel("Nursing notes", listOr(notes.map(noteItem), "No notes in the recent record."), noteKindsAllowed().length ? `<button class="btn sm pri" data-act="note" data-rid="${r.id}">${I.spark} New note</button>` : ""); }
function noteItem(e) { const r = S.res[e.rid]; return `<li><div class="grow"><div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center"><span class="tag">${esc(e.data.kind)}</span>${e.data.ai ? '<span class="tag ai">AI-assisted · nurse approved</span>' : ""}${S.view.startsWith("r-") ? "" : resLink(r)}<span class="faint tiny">${fmtDT(e.ts)} · ${esc(e.by)}</span></div><div class="note-text small">${esc(e.data.text)}</div></div></li>`; }
function resIncidents(r) { const inc = S.events.filter(e => e.rid === r.id && e.type === "incident");
  return panel("Incident history", listOr(inc.map(incidentItem), "No incidents recorded."), can("incidents") ? `<button class="btn sm" data-act="incident" data-rid="${r.id}">Report incident</button>` : ""); }
function incidentItem(e) { const r = S.res[e.rid]; const sev = e.data.severity === "urgent" ? 2 : e.data.severity === "emergency" ? 3 : 1;
  return `<li class="stripe s${sev}"><div class="grow"><div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center"><span class="tag warn">${esc(e.data.kind)}</span><b>${esc(e.data.title)}</b>${S.view.startsWith("r-") ? "" : resLink(r)}</div><div class="faint tiny">${fmtDT(e.ts)} · ${esc(e.by)} · outcome: ${esc(e.data.outcome || "—")}${(() => { try { const st = incidentSteps(e), dn = st.filter(x => x.done).length; return ` · <span class="${dn === st.length ? "" : "t-urg"}">follow-through ${dn} of ${st.length}</span>`; } catch { return ""; } })()}</div></div><button class="btn sm" data-act="incidentview" data-id="${e.id}">Open</button></li>`; }
function resCare(r) {
  return `<div class="grid g2">${panel("Care plan", listOr((r.carePlan || []).map(c => `<li><div class="grow"><b>${esc(c.problem)}</b><div class="small"><span class="label">Goal</span> ${esc(c.goal)}</div><div class="small pre"><span class="label">Interventions</span> ${esc(c.interventions)}</div>${c.ts ? `<div class="faint tiny">Updated ${fmtDT(c.ts)} by ${esc(c.by)}${c.why ? " · " + esc(c.why) : ""}</div>` : ""}</div></li>`), "No care plan yet — a baseline care plan is due within 48 hours of admission."), noteKindsAllowed().length ? `<button class="btn sm" data-act="careplan" data-rid="${r.id}">Update care plan</button>` : "")}
    ${panel("Activities of daily living", `<div class="panel-b"><div class="kv">${Object.entries(r.adl || {}).map(([k, v]) => `<div><span class="label">${esc(k)}</span><b>${esc(v)}</b></div>`).join("")}</div></div>`)}
    ${panel("Dietary & safety", `<div class="panel-b"><div class="kv"><div><span class="label">Diet</span><b>${esc(r.diet)}</b></div><div><span class="label">Fall risk</span><b>${esc(r.fallRisk)}</b></div><div><span class="label">Mobility</span><b>${esc(r.mobility)}</b></div><div><span class="label">Code status</span><b>${esc(r.code)}</b></div></div></div>`)}</div>`;
}
function resTimeline(r) {
  const items = [];
  vitalsSorted(r).forEach(v => items.push({ ts: v.ts, tier: 0, t: "Vital signs", d: [v.sbp ? `BP ${v.sbp}/${v.dbp}` : "", v.hr ? `HR ${v.hr}` : "", v.temp ? `T ${v.temp}` : "", v.spo2 ? `SpO₂ ${v.spo2}%` : "", v.bg ? `BG ${v.bg}` : "", v.pain != null ? `pain ${v.pain}` : ""].filter(Boolean).join(" · "), by: v.by }));
  S.events.filter(e => e.rid === r.id).forEach(e => items.push({ ts: e.ts, tier: e.type === "incident" ? 2 : e.type === "notify" ? 1 : 0, t: e.type === "note" ? e.data.kind : e.type === "incident" ? "Incident: " + e.data.kind : e.type === "notify" ? `${e.data.to} notification (${e.data.status})` : e.type, d: e.data.text || e.data.title || e.data.reason || "", by: e.by }));
  Object.values(S.mar).filter(m => m.rid === r.id).forEach(m => items.push({ ts: m.ts, tier: m.status === "Administered" ? 0 : 1, t: `Medication ${m.status.toLowerCase()}`, d: m.med + (m.reason ? " — " + m.reason : ""), by: m.by }));
  tasksList().filter(t => t.rid === r.id && taskDoneRec(t)).forEach(t => { const d = taskDoneRec(t); items.push({ ts: d.ts, tier: 0, t: "Task completed: " + t.title, d: d.doc, by: d.by }); });
  items.sort((a, b) => b.ts - a.ts);
  return panel("Resident activity timeline", `<div class="panel-b"><ol class="timeline">${items.slice(0, 80).map(i => `<li class="s${i.tier}"><div class="small"><b>${esc(i.t)}</b> <span class="faint">· ${fmtDT(i.ts)} · ${esc(i.by || "")}</span></div><div class="small muted">${esc(i.d).slice(0, 300)}</div></li>`).join("") || '<li>No activity.</li>'}</ol></div>`);
}

// ======================================================================
// Med pass
// ======================================================================
// ======================================================================
// Portraits, Med Pass list, My Schedule and role summary panels
// Brought over from the owner's v7/v8/v9 concept files and two design
// images, rebuilt on the live records. Portraits are AI-generated faces
// of fictional residents; a face is shown only while the record still
// carries the name it was made for.
// ======================================================================
const PORTRAITS = {"r001": "Howard Pennington", "r002": "Norma Dempsey", "r003": "Betty Barlow", "r004": "Fern Vickers", "r005": "Joan Bauer", "r006": "Howard Langley", "r007": "Floyd Oakley", "r008": "Evelyn Sinclair", "r009": "Arlene Vandermeer", "r010": "Gloria Hollis", "r011": "Gloria Overby", "r012": "Fern Sheffield", "r013": "Elmer Dunmore", "r014": "Frances Kendrick", "r015": "Rosalie Fairbanks", "r016": "Pearl Isley", "r017": "Elmer Sutter", "r018": "Lester Fenwick", "r019": "Betty Yates", "r020": "Opal Lindell", "r021": "Wilma Ellery", "r022": "Harold Ingram", "r023": "Arlene Winslow", "r024": "Agnes Ramsey", "r025": "Lois Ashby", "r026": "Marilyn Grissom", "r027": "Lester Eckert", "r028": "Mae Radford", "r029": "Francis Kowalski", "r030": "Francis Norwood", "r031": "Wendell Quarles", "r032": "Evelyn Garber", "r033": "Shirley Lambert", "r034": "Phyllis Whitlock", "r035": "Hazel Tolliver", "r036": "Clara Lockhart", "r037": "Beverly Pemberton", "r038": "Beverly Kettering", "r039": "Agnes Merritt", "r040": "Phyllis Jennings", "r041": "Bernice Emory", "r042": "Norman Farrow", "r043": "Thelma Thackeray", "r044": "Kenneth Pruitt", "r045": "Lorraine Mercer", "r046": "Marilyn Vance", "r047": "Carol Zimmer", "r048": "Frances Goodwin", "r049": "Lorraine Waverly", "r050": "Donald Halverson", "r051": "Howard Bellamy", "r052": "Phyllis Ivers", "r053": "Kenneth Gentry", "r054": "Wendell Albright", "r055": "Frances Kessler", "r056": "Earl Kincaid", "r057": "Dorothy Faulkner", "r058": "Betty Upton", "r059": "Shirley Langdon", "r060": "Evelyn Oberlin", "r061": "Hazel Quimby", "r062": "Fern Nadler", "r063": "Norman Ives", "r064": "Phyllis Hensley", "r065": "Carol Yoder", "r070": "Vernon Cheswick", "r072": "Bernard Voss", "r073": "Ralph Jarvis", "r080": "Kenneth Fairchild", "r082": "Elmer Fulton", "r087": "Howard Nolan", "r088": "Ivan Jessup", "r089": "Bernard Hadley", "r091": "Harold Esterly", "r092": "Eugene Maddox", "r094": "Walter Delacroix", "r096": "Melvin Caldwell"};
const hasFace = r => !!(r && PORTRAITS[r.id] && PORTRAITS[r.id] === r.first + " " + r.last);
function facetFace(r, size = "") {
  if (!r) return "";
  return hasFace(r) ? `<span class="face ${size}" title="AI-generated portrait of a fictional resident"><img src="/facet/portraits/${esc(r.id)}.jpg" alt="AI-generated portrait of fictional resident ${esc(r.first)} ${esc(r.last)}" loading="lazy" decoding="async"></span>`
    : `<span class="face ${size} none" aria-label="No photo on file">${esc(initials(r))}</span>`;
}

// ---------- Med Pass: one row per resident ----------
const MP_NOTGIVEN = ["Refused", "Held", "Not available", "Omitted", "Not given"];
const MP_LABEL = { done: "Complete", late: "Overdue", upcoming: "Not started", partial: "In progress", due: "Due now" };
function passModel(hid, T) {
  const open = Date.now() >= slotTs(T) - 60 * MIN, by = {};
  passItems(hid, T).forEach(it => (by[it.r.id] = by[it.r.id] || { r: it.r, items: [] }).items.push(it));
  return Object.values(by).map(x => { const n = x.items.length, rec = x.items.filter(i => i.rec).length, ng = x.items.filter(i => i.rec && MP_NOTGIVEN.includes(i.rec.status)).length, late = x.items.filter(i => !i.rec && i.st === "Overdue").length;
    return { ...x, n, rec, ng, late, k: rec === n ? "done" : late ? "late" : !open ? "upcoming" : rec ? "partial" : "due" }; });
}
function marActBtns(r, m, T, st, fl) {
  if (!can("mar")) return ""; const blocked = fl.some(f => f.lvl === "block");
  if (st !== "Pending" && st !== "Overdue") return `<button class="btn sm ghost" data-act="mardoc" data-rid="${r.id}" data-mid="${m.id}" data-t="${T}" data-st="Correction">Correct</button>`;
  return `<button class="btn sm pri" ${blocked ? "disabled title='Blocked by safety alert — hold and clarify'" : ""} data-act="give" data-rid="${r.id}" data-mid="${m.id}" data-t="${T}">Give</button><button class="btn sm" data-act="mardoc" data-rid="${r.id}" data-mid="${m.id}" data-t="${T}" data-st="Not given">Not given…</button>`;
}
function marRows(r, items, T) { const actBtns = marActBtns; return items.map(({ m, st, rec }) => { const fl = medFlags(r, m); return `<div class="mar-row"><div class="mar-med"><b>${esc(m.name)}</b> ${esc(m.dose)} <span class="faint">${esc(m.route)} · ${esc(m.freq)}</span><div class="faint small">${esc(m.indication)}</div>${!rec ? (() => { const pp = doseDue(m, T); return pp.badges.length ? `<div class="prio">${pp.badges.map(x => `<span class="sev ${x.cls}">${esc(x.t)}</span><span class="small muted">${esc(x.d)}</span>`).join("")}${pp.tc ? `<span class="small mono" style="${pp.late ? "color:var(--urgent);font-weight:700" : ""}">give by ${fmtT(pp.giveBy)}</span>` : ""}</div>` : ""; })() : ""}${fl.map(f => `<div class="flag ${f.lvl}">${f.lvl === "block" ? "⛔" : "⚠"} ${esc(f.text)}</div>`).join("")}${rec ? `<div class="small muted" style="margin-top:3px">${esc(rec.by)} · ${fmtT(rec.ts)}${rec.reason ? " · " + esc(rec.reason) : ""}${rec.bg ? " · BG " + rec.bg : ""}${rec.units ? " · " + esc(rec.units) + " units" : ""}</div>` : ""}</div>
        <div class="mar-acts">${can("ai") ? `<button class="btn sm ghost" data-act="askmed" data-rid="${r.id}" data-mid="${m.id}" title="Ask AI about this medication">${I.chat} Ask</button>` : ""}<span class="status st-${st.replace(/ /g, "-")}">${st}</span>${actBtns(r, m, T, st, fl)}</div></div>`; }).join(""); }
function medpassView() {
  const hid = S.hall || (halls()[0] || {}).id, T = S.passTime || currentPass(), now = Date.now();
  const rows = passModel(hid, T), items = rows.flatMap(x => x.items), done = items.filter(x => x.rec).length, prn = prnPending().filter(p => p.hall === hid);
  const pct = items.length ? Math.round(done / items.length * 100) : 0;
  const F = { all: () => true, due: x => ["due", "partial", "late"].includes(x.k), upcoming: x => x.k === "upcoming", notgiven: x => x.ng > 0, done: x => x.k === "done" };
  const tab = F[S.passTab] ? S.passTab : "all", q = (S.passQ || "").trim().toLowerCase();
  const rk = S.passSort === "priority" ? planRank(hid, T) : null;
  const list = rows.filter(F[tab]).sort(rk ? (a, b) => (rk[a.r.id] || 999) - (rk[b.r.id] || 999) : (a, b) => rloc(a.r).localeCompare(rloc(b.r), undefined, { numeric: true }));
  const openId = S.passOpen === undefined ? ((list.find(x => x.k !== "done" && x.k !== "upcoming") || {}).r || {}).id || "" : S.passOpen; MS.passOpenEff = openId;
  const cards = passTimes().map(t => { const pm = passModel(hid, t), c = pm.filter(x => x.k === "done").length, dn = pm.reduce((s, x) => s + x.rec, 0), tot = pm.reduce((s, x) => s + x.n, 0);
    const st = !pm.length ? ["none", "No doses"] : c === pm.length ? ["done", "Complete"] : pm.some(x => x.k === "late") ? ["late", "Overdue"] : now >= slotTs(t) - 60 * MIN ? ["due", "Open"] : ["upcoming", "Upcoming"];
    return `<button class="mp-card ${t === T ? "on" : ""}" aria-pressed="${t === T}" data-act="settime" data-t="${t}"><span class="label"><span class="mono">${t}</span> pass</span><b>${c} of ${pm.length}</b><small>residents complete · ${dn}/${tot} doses</small><span class="pf-bar"><i style="width:${tot ? Math.round(dn / tot * 100) : 0}%"></i></span><em class="mp-chip k-${st[0]}">${st[1]}</em></button>`; }).join("");
  const tabs = [["all", "All assigned"], ["due", "Due now"], ["upcoming", "Upcoming"], ["notgiven", "Not given"], ["done", "Completed"]];
  const row = x => { const r = x.r, open = r.id === openId, pending = x.rec < x.n, name = (r.first + " " + r.last + " " + rloc(r)).toLowerCase(), al = (r.allergies || []).filter(a => a !== "NKDA");
    return `<div class="mp-row k-${x.k} ${open ? "open" : ""}" data-name="${esc(name)}" ${q && !name.includes(q) ? "hidden" : ""}>
      <div class="mp-head">${rk && rk[r.id] ? `<span class="plan-n" title="Stop number in the pass plan">${rk[r.id]}</span>` : ""}${facetFace(r)}
        <div class="mp-who"><a href="#r-${r.id}"><b>${esc(r.last)}, ${esc(r.first)}</b></a><span class="faint small">Room <span class="mono">${esc(rloc(r))}</span> · ${age(r.dob)} y ${esc(r.sex)}</span></div>
        <div class="mp-meta"><span class="small"><b class="mono">${x.n}</b> medication${x.n === 1 ? "" : "s"} · due <span class="mono">${T}</span></span><span class="rc-tags">${al.length ? al.map(a => `<span class="tag allergy">${esc(a)}</span>`).join("") : `<span class="tag">No known allergies</span>`}</span></div>
        <div class="mp-state"><span class="mp-chip k-${x.k}">${MP_LABEL[x.k]}${x.rec && x.k !== "done" ? ` · ${x.rec}/${x.n}` : ""}</span>${x.ng ? `<span class="mp-chip k-ng">${x.ng} not given</span>` : ""}</div>
        <button class="btn ${pending && can("mar") && !open ? "pri" : ""}" data-act="passopen" data-rid="${r.id}" aria-expanded="${open}">${open ? "Close" : pending && can("mar") ? "Give meds" : "View / edit"}</button></div>
      ${open ? `<div class="mp-body mar-res"><div class="mar-rh"><span class="rc-tags">${chipBar(r, canQuick())}</span><span style="margin-left:auto;display:flex;gap:6px">${can("mar") ? `<button class="btn sm" data-act="prn" data-rid="${r.id}">PRN</button>` : ""}${can("vitals") ? `<button class="btn sm" data-act="vitals" data-rid="${r.id}">Vitals</button>` : ""}</span></div>${marRows(r, x.items, T)}</div>` : ""}</div>`; };
  return `<div class="page medpass">
    ${passResume(hid, T)}
    <div class="page-head"><div><h1>Med Pass</h1><div class="sub">${esc(hallName(hid))} · ${T} pass · go resident by resident. Every dose is recorded by the person who gave it.</div></div>
      <div class="actions"><a class="btn" href="#planner" data-act="plantime" data-t="${T}">${I.sort} Plan this pass</a><div class="seg" role="group" aria-label="Hall">${halls().map(h => `<button aria-pressed="${h.id === hid}" data-act="sethall" data-hall="${h.id}">${esc(h.name)}</button>`).join("")}</div></div></div>
    <div class="mp-top"><div class="mp-cards" role="group" aria-label="Pass time">${cards}</div>
      <div class="mp-prog"><span class="label">${T} pass progress</span><b>${pct}%</b><span class="pf-bar"><i style="width:${pct}%"></i></span><small class="progress"><b class="mono">${done}/${items.length}</b> doses recorded</small></div></div>
    ${prn.length ? panel("PRN effectiveness due", listOr(prn.map(p => `<li class="stripe ${Date.now() - p.ts > 60 * MIN ? "s1" : ""}"><div class="grow">${resLink(S.res[p.rid])}<div class="small">${esc(p.med)} · given ${fmtT(p.ts)} for ${esc(p.reason || "")}</div></div><button class="btn sm" data-act="prneffect" data-id="${esc(p.id)}">Document effect</button></li>`), "")) : ""}
    <section class="panel"><div class="mp-bar"><div class="seg" role="group" aria-label="Show">${tabs.map(([k, l]) => `<button aria-pressed="${k === tab}" data-act="passtab" data-v="${k}">${l} <span class="ct">${rows.filter(F[k]).length}</span></button>`).join("")}</div>
        <label class="mp-search"><span class="sr-only">Search residents on this pass</span><input type="search" id="mp-q" placeholder="Search name or room" value="${esc(S.passQ || "")}" autocomplete="off"></label>
        <div class="seg" role="group" aria-label="Order"><button aria-pressed="${S.passSort !== "priority"}" data-act="passsort" data-v="room">By room</button><button aria-pressed="${S.passSort === "priority"}" data-act="passsort" data-v="priority">By priority</button></div></div>
      ${list.map(row).join("") || `<div class="empty">${rows.length ? "No residents match this filter." : `No scheduled doses for ${esc(hallName(hid))} at ${T}.`}</div>`}
      <div class="panel-b faint tiny">Overdue 60 minutes after the scheduled time. Nothing is marked automatically, and a dose is recorded only by the person who gave it. Barcode scanning is not connected in this demonstration. Portraits are AI-generated faces of fictional residents.</div></section>
  </div>`;
}
document.addEventListener("input", e => { if (!e.target || e.target.id !== "mp-q") return; S.passQ = e.target.value; const q = S.passQ.trim().toLowerCase(); document.querySelectorAll(".mp-row").forEach(el => { el.hidden = !!q && !el.dataset.name.includes(q); }); });

// ---------- My Schedule (floor roles) ----------
const SHIFT_HRS = { Day: [7, 15], Evening: [15, 23], Night: [23, 31] };
const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const mySched = () => { const s = (S.staff[S.session.sid] || {}).sched; return s && SHIFT_HRS[s.shift] && Array.isArray(s.days) ? s : null; };
function schedDay(date) {
  const sid = S.session.sid, sc = mySched(), dow = new Date(date + "T12:00").getDay();
  const off = timeoffAll().find(x => x.sid === sid && x.from <= date && x.to >= date && ["Requested", "Approved"].includes(x.status));
  const picked = shiftsAll().filter(s => s.filledBy === sid && s.date === date && SHIFT_HRS[s.shift]);
  const onRota = !!(sc && sc.days.includes(dow)), away = !!(off && off.status === "Approved");
  const shifts = [...(onRota && !away ? [{ shift: sc.shift, hall: S.session.hall, kind: "rota" }] : []), ...picked.map(s => ({ shift: s.shift, hall: s.hall, kind: "picked" }))];
  return { date, shifts, off, onRota, away, events: evFor(sid, date) };
}
function scheduleView() {
  if (!["rn", "lpn", "medtech", "stna", "therapy"].includes(roleKind())) return `<div class="page"><h1>My Schedule</h1><p class="muted">This page is for floor staff. Leaders use the Calendar.</p><a class="btn" href="#calendar">Open Calendar</a></div>`;
  const off = S.schWeek || 0, start = weekStart(off), today = todayKey(), now = Date.now(), sc = mySched(), dayMode = S.schView === "day";
  const week = Array.from({ length: 7 }, (_, i) => todayKey(start + i * DAY)), days = dayMode ? [today] : week, D = Object.fromEntries([...week, today, todayKey(start - DAY)].map(d => [d, schedDay(d)]));
  const m = shiftModel(), sh = m.sh, hall = m.hall;
  // what is known for a cell
  const inShift = (date, h) => { const d = D[date], prev = D[todayKey(new Date(date + "T12:00").getTime() - DAY)]; return d.shifts.some(s => h >= SHIFT_HRS[s.shift][0] && h < Math.min(24, SHIFT_HRS[s.shift][1])) || !!(prev && prev.shifts.some(s => SHIFT_HRS[s.shift][1] > 24 && h < SHIFT_HRS[s.shift][1] - 24)); };
  const cellTs = (date, h) => new Date(date + "T" + pad(h) + ":00:00").getTime(), liveNow = (date, h) => { const t = cellTs(date, h); return t >= sh.start && t < sh.end; };
  const todayItems = {}; m.items.forEach(x => { if (x.kind === "pass") return; const h = todayKey(x.due) + "|" + new Date(x.due).getHours(), g = x.kind === "uda" ? "uda" : ["task", "carried", "prn"].includes(x.kind) ? "task" : x.kind === "round" ? "round" : "shift"; const c = (todayItems[h] = todayItems[h] || {}); (c[g] = c[g] || { n: 0, done: 0 }).n++; if (x.done >= 1) c[g].done++; });
  const GL = { task: ["Treatments and tasks", "#tasks", "k-task"], uda: ["Assessments", "#udas", "k-uda"], round: ["Safety round", "#checkoff", "k-round"], shift: ["Shift check-off", "#checkoff", "k-round"] };
  const passAt = (date, h) => { if (!can("meds")) return []; const d = D[date]; if (!(inShift(date, h) || liveNow(date, h))) return []; const hid = date === today ? hall : (d.shifts[0] || {}).hall || hall; if (!hid) return [];
    return passTimes().filter(T => +T.split(":")[0] === h).map(T => { const it = passItems(hid, T); return it.length ? { T, n: it.length, done: it.filter(i => i.rec).length, live: date === today } : null; }).filter(Boolean); };
  const used = new Set(); const mark = (a, b) => { for (let h = a; h < b; h++) used.add(h % 24); };
  days.forEach(dt => { D[dt].shifts.forEach(s => mark(SHIFT_HRS[s.shift][0], SHIFT_HRS[s.shift][1])); D[dt].events.forEach(e => mark(Math.floor(hmNum(e.start)), Math.ceil(hmNum(e.end)))); });
  for (let t = sh.start; t < sh.end; t += H) if (days.includes(todayKey(t))) used.add(new Date(t).getHours()); if (sc) mark(SHIFT_HRS[sc.shift][0], SHIFT_HRS[sc.shift][1]);
  let hours = Array.from({ length: 24 }, (_, i) => i).filter(h => used.has(h) || used.has(h - 1) || used.has(h + 1)); if (!hours.length) hours = Array.from({ length: 10 }, (_, i) => 6 + i);
  const firstShiftHour = date => { const d = D[date]; return d.shifts.length ? Math.min(...d.shifts.map(s => SHIFT_HRS[s.shift][0])) : null; };
  const cell = (date, h) => { const d = D[date], bits = [];
    if (firstShiftHour(date) === h) d.shifts.filter(s => SHIFT_HRS[s.shift][0] === h).forEach(s => bits.push(`<div class="sch-shift ${s.kind}"><b>${esc(s.shift)} shift${s.kind === "picked" ? " · picked up" : ""}</b><small>${pad(SHIFT_HRS[s.shift][0])}:00–${pad(SHIFT_HRS[s.shift][1] % 24)}:00${(date === today && s.kind === "rota" ? hall : s.hall) ? " · " + esc(hallName(date === today && s.kind === "rota" ? hall : s.hall)) : ""}</small></div>`));
    passAt(date, h).forEach(p => bits.push(`<a class="sch-it k-pass" href="#medpass" data-act="settime" data-t="${p.T}"><b>Med pass <span class="mono">${p.T}</span></b><small>${p.live ? `${p.done}/${p.n} doses recorded` : `${p.n} doses scheduled`}</small></a>`));
    if (todayItems[date + "|" + h]) Object.entries(todayItems[date + "|" + h]).forEach(([g, c]) => bits.push(`<a class="sch-it ${GL[g][2]} ${c.done === c.n ? "done" : ""}" href="${GL[g][1]}"><b>${GL[g][0]}</b><small>${c.done} of ${c.n} recorded</small></a>`));
    d.events.filter(e => Math.floor(hmNum(e.start)) === h).forEach(e => bits.push(`<button class="cal-ev k-${esc(e.kind || "meet")}" data-act="calev" data-id="${esc(e.id)}"><b>${esc(e.title)}</b><small>${esc(e.start)}–${esc(e.end)}</small></button>`));
    return `<td class="sch-c ${inShift(date, h) ? "on" : ""} ${date === today ? "today" : ""} ${date === today && new Date().getHours() === h ? "now" : ""}">${bits.join("")}</td>`; };
  const head = dt => { const d = D[dt], dd = new Date(dt + "T12:00"); return `<th class="${dt === today ? "today" : ""}"><span>${DOW[dd.getDay()]}</span> <b>${dd.getDate()}</b>${d.off ? `<em class="sch-off ${d.off.status === "Approved" ? "ok" : ""}">Time off · ${esc(d.off.status.toLowerCase())}</em>` : !d.shifts.length ? `<em class="sch-free">${sc ? "Off" : "—"}</em>` : ""}</th>`; };
  // side panels, all from the records
  const T0 = D[today], onNow = T0.shifts.length > 0, passes = m.items.filter(x => x.kind === "pass"), cnt = k => { const a = m.items.filter(x => k.includes(x.kind)); return [a.filter(x => x.done >= 1).length, a.length]; };
  const dz = passes.reduce((s, x) => s + x.doneN, 0), dt = passes.reduce((s, x) => s + x.total, 0), [td, tt] = cnt(["task", "carried"]), [ud, ut] = cnt(["uda"]), [rd, rt] = cnt(["round"]);
  const bar = (l, a, b, href) => b ? `<a class="sch-as" href="${href}"><span>${l}</span><b class="mono">${a}/${b}</b><span class="pf-bar"><i style="width:${Math.round(a / b * 100)}%"></i></span></a>` : "";
  const remind = [...m.overdue.map(x => [x, "late"]), ...m.soon.map(x => [x, "soon"])].slice(0, 5);
  const upcoming = []; for (let i = 0; i < 21; i++) { const dk = todayKey(now + i * DAY), d = D[dk] || schedDay(dk), lab = i === 0 ? "Today" : i === 1 ? "Tomorrow" : new Date(dk + "T12:00").toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });
    d.events.filter(e => i > 0 || hmNum(e.end) > new Date().getHours()).forEach(e => upcoming.push([lab, `${e.start} · ${e.title}`, CAL_KINDS[e.kind] || "Event"])); d.shifts.filter(s => s.kind === "picked").forEach(s => upcoming.push([lab, `${s.shift} shift · ${hallName(s.hall)}`, "Picked-up shift"])); if (d.off && d.off.from === dk) upcoming.push([lab, `${d.off.kind}${d.off.to !== d.off.from ? " to " + fmtD(d.off.to) : ""}`, "Time off · " + d.off.status.toLowerCase()]); }
  const rotaLine = sc ? `${sc.days.slice().sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map(d => DOW[d]).join(", ")} · ${sc.shift} shift` : "";
  return `<div class="page schpage"><div class="page-head"><div><h1>My Schedule</h1><div class="sub">Your rota, picked-up shifts, time off and your own events for the week, with today's work from the records.</div></div>
      <div class="actions"><div class="seg" role="group" aria-label="View"><button aria-pressed="${!dayMode}" data-act="schview" data-v="week">Week</button><button aria-pressed="${dayMode}" data-act="schview" data-v="day">Today</button></div>${dayMode ? "" : `<button class="btn" data-act="schweek" data-d="-1" ${off <= 0 ? "disabled" : ""}>Earlier</button><button class="btn" data-act="schweek" data-d="1" ${off >= 5 ? "disabled" : ""}>Later</button>`}<a class="btn" href="#shifts">Open shifts and swaps</a><a class="btn" href="#availability">Request time off</a><button class="btn pri" data-act="calnew">${I.plus} Add event</button></div></div>
    <div class="cal-wrap"><section class="panel"><div class="panel-h"><h2>${dayMode ? new Date().toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" }) : "Week of " + new Date(start).toLocaleDateString([], { month: "long", day: "numeric" })}</h2><div class="r faint tiny"><span class="sch-key on"></span>On shift · <span class="sch-key k-pass"></span>Med pass · <span class="sch-key k-task"></span>Tasks · <span class="sch-key k-uda"></span>Assessments · <span class="sch-key k-ev"></span>Events</div></div>
      <div style="overflow-x:auto"><table class="cal-tbl sch-tbl ${dayMode ? "day" : ""}"><thead><tr><th></th>${days.map(head).join("")}</tr></thead>
      <tbody>${hours.map((h, i) => `<tr class="${i && hours[i - 1] !== h - 1 ? "gap" : ""}"><th class="cal-h">${pad(h)}:00</th>${days.map(dt => cell(dt, h)).join("")}</tr>`).join("")}</tbody></table></div>
      <div class="panel-b faint tiny">${sc ? "Shifts come from the rota on your staff record, shifts you picked up and approved time off." : "No rota is on file for you yet, so only picked-up shifts, time off and your own events appear on other days."} Med-pass blocks on future days are the doses currently ordered, not a forecast. Tasks, assessments and rounds are shown for the current shift only, because that is what the records hold. Shift swaps are arranged through Open Shifts; outside calendars are not connected in this demonstration.</div></section>
    <aside class="stack">
      ${panel("My shift today", `<div class="panel-b sch-today"><div class="sch-date">${new Date().toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" })}</div><div class="sch-hrs"><b>${esc(sh.name)} shift</b> <span class="mono">${fmtT(sh.start)}–${fmtT(sh.end)}</span></div>
        <div><span class="mp-chip ${onNow ? "k-done" : "k-upcoming"}">${onNow ? "On the rota today" : T0.away ? "Approved time off today" : sc ? "Not on your rota today" : "No rota on file"}</span></div>
        <div class="kv" style="margin-top:10px"><div><span class="label">Hall</span><b>${hall ? esc(hallName(hall)) : "—"}</b></div><div><span class="label">Residents</span><b class="mono">${m.rs.length}</b></div>${rotaLine ? `<div style="grid-column:1/-1"><span class="label">Usual rota</span><b>${esc(rotaLine)}</b></div>` : ""}</div>
        <div style="margin-top:10px"><a class="btn sm" href="#myshift">Command Center</a> <a class="btn sm" href="#myday">My Day</a></div></div>`)}
      ${panel("Today's assignments", `<div class="panel-b"><div class="sch-as-list">${bar("Medication doses", dz, dt, "#medpass")}${bar("Treatments and tasks", td, tt, "#tasks")}${bar("Assessments", ud, ut, "#udas")}${bar("Safety rounds", rd, rt, "#checkoff")}</div><div class="faint tiny" style="margin-top:8px">${Math.round(m.progress * 100)}% of this shift's work is recorded · ${Math.round(m.elapsed * 100)}% of the shift has passed</div></div>`)}
      ${panel("Shift reminders", listOr(remind.map(([x, k]) => `<li><span class="mono small" style="${k === "late" ? "color:var(--urgent);font-weight:700" : ""}">${fmtT(x.due)}</span><div class="grow small"><b>${esc(x.label)}</b>${x.rid && S.res[x.rid] ? `<div class="faint tiny">${esc(rname(S.res[x.rid]))}</div>` : ""}<div class="tiny" style="${k === "late" ? "color:var(--urgent);font-weight:700" : "color:var(--attn)"}">${k === "late" ? "Overdue" : "Within the hour"}</div></div></li>`), "Nothing overdue or due within the hour."))}
      ${panel("Upcoming", listOr(upcoming.slice(0, 6).map(([d, t, k]) => `<li><span class="small" style="min-width:74px"><b>${esc(d)}</b></span><div class="grow small">${esc(t)}<div class="faint tiny">${esc(k)}</div></div></li>`), "No events, picked-up shifts or time off in the next three weeks."))}
    </aside></div></div>`;
}

// ---------- role summary panels (owner's v7 / v8 / v9 concepts) ----------
const xpPct = (a, b) => b ? Math.round(a / b * 100) + "%" : "—";
const xpHead = (kicker, title, line) => `<header><div><small>${esc(S.cfg.short || S.cfg.name)} · ${kicker}</small><h2>${title}</h2><p>${line}</p></div><span>Fictional demonstration</span></header>`;
function donPanel(L) {
  const hallF = MS.donHall || "all", period = MS.donPeriod === "7" ? 7 : 1;
  const hs = L.hs.filter(x => hallF === "all" || x.h.id === hallF), ids = new Set(hs.map(x => x.h.id));
  const due = tasksList().filter(t => ids.has(t.hall) && taskDue(t) <= Date.now()), complete = due.filter(t => taskDoneRec(t) && !taskNeedsReview(t));
  const sum = k => hs.reduce((n, x) => n + x[k], 0);
  const events = S.events.filter(e => e.type === "incident" && e.ts >= Date.now() - period * DAY && ids.has((S.res[e.rid] || {}).hall));
  const alerts = L.alerts.filter(a => ids.has((S.res[a.rid] || {}).hall)), urgentN = new Set(alerts.map(a => a.rid)).size;
  const cards = [["Resident census", sum("census"), "Occupied beds", "#floorplan"], ["Residents with urgent alerts", urgentN, "Review the source records", "#monitor"], ["Medication documentation", xpPct(sum("doc"), sum("due")), `${sum("doc")} of ${sum("due")} due doses recorded`, "#medpass"], ["Due care tasks recorded", xpPct(complete.length, due.length), `${complete.length} of ${due.length} due tasks; review exceptions excluded`, "#tasks"]];
  const links = [["Clinical alerts", "monitor"], ["Medication oversight", "medpass"], ["Staffing and coverage", "shifts"], ["Survey readiness", "survey"], ["Quality and QAPI", "quality"], ["Morning meeting", "standup"], ["Staff and audit", "admin"], ["Analytics", "analytics"], ["Delegation and tasks", "tasks"], ["Training", "training"], ["Clinical documentation", "docs"], ["Leadership desk", "desk"]].filter(x => navAllowed(x[1]));
  return `<section class="xp" id="don-panel">${xpHead("executive view", "Clinical Command Center", "Your facility. Your people. Your priorities.")}<div class="xp-body">
    <div class="xp-filters"><label>Hall <select data-act="xpset" data-k="donHall" aria-label="Filter this panel by hall"><option value="all">All halls</option>${L.hs.map(x => `<option value="${esc(x.h.id)}" ${hallF === x.h.id ? "selected" : ""}>${esc(x.h.name)}</option>`).join("")}</select></label><label>Incident history <select data-act="xpset" data-k="donPeriod" aria-label="Incident history period"><option value="1" ${period === 1 ? "selected" : ""}>Last 24 hours</option><option value="7" ${period === 7 ? "selected" : ""}>Last 7 days</option></select></label></div>
    <div class="xp-cards">${cards.map(c => `<a href="${c[3]}"><small>${c[0]}</small><strong>${c[1]}</strong><span>${c[2]}</span></a>`).join("")}</div>
    <div class="xp-brief"><b>Executive briefing · from the records</b><p>${sum("late")} late medication records, ${sum("tasksOver")} overdue tasks and ${urgentN} resident${urgentN === 1 ? "" : "s"} with urgent alerts in the selected halls. Facility-wide: ${L.unfilled.length} open shift${L.unfilled.length === 1 ? "" : "s"} in the next 48 hours and ${L.findings.length} compliance finding${L.findings.length === 1 ? "" : "s"}. Review the source records before acting.</p><a href="#brief">Open the Morning Brief →</a></div>
    <h3>Hall performance</h3><div class="xp-halls">${hs.map(x => { const t = due.filter(t => t.hall === x.h.id), c = t.filter(t => taskDoneRec(t) && !taskNeedsReview(t)).length; return `<a href="#hall-${esc(x.h.id)}"><b>${gemDot(x.h)}${esc(x.h.name)}</b><small>${x.census} residents · ${x.crit} emergency-range · ${x.urg} urgent</small><span>Medication records <b>${xpPct(x.doc, x.due)}</b></span><span class="pf-bar"><i style="width:${x.due ? Math.round(x.doc / x.due * 100) : 0}%"></i></span><span>Due care tasks recorded <b>${xpPct(c, t.length)}</b></span><span class="pf-bar"><i style="width:${t.length ? Math.round(c / t.length * 100) : 0}%"></i></span></a>`; }).join("")}</div>
    <h3>Reported incidents · ${period === 1 ? "24 hours" : "7 days"}</h3><div class="xp-events">${hs.map(x => { const n = events.filter(e => (S.res[e.rid] || {}).hall === x.h.id).length; return `<div><span>${esc(x.h.name)}</span><span class="pf-bar"><i style="width:${events.length ? Math.round(n / events.length * 100) : 0}%"></i></span><b class="mono">${n}</b></div>`; }).join("")}</div>
    <h3>Leadership workspaces</h3><div class="xp-links">${links.map(x => `<a href="#${x[1]}">${x[0]} <span>→</span></a>`).join("")}</div>
    <p class="xp-note">These figures count what has been recorded in the demonstration; they do not verify that care was delivered. The filters apply to this panel only. The full leadership page follows below.</p></div></section>`;
}
function adonPanel(L, ft, udas, shiftsToday, unverified, prn, unanswered) {
  const hallF = MS.adonHall || "all", qF = MS.adonQueue || "all", now = Date.now();
  const hs = ft.filter(x => hallF === "all" || x.h.id === hallF), ids = new Set(hs.map(x => x.h.id));
  const ts = tasksList().filter(t => ids.has(t.hall)), review = ts.filter(t => taskNeedsReview(t)), overdue = ts.filter(t => !taskDoneRec(t) && taskDue(t) < now), upcoming = ts.filter(t => !taskDoneRec(t) && taskDue(t) >= now && taskDue(t) < now + 60 * MIN);
  const ps = prn.filter(p => ids.has((S.res[p.rid] || {}).hall)), os = unverified.filter(x => ids.has(x.r.hall)), alerts = unanswered.filter(a => ids.has((S.res[a.rid] || {}).hall));
  const cards = [["Overdue care", overdue.length, "#tasks"], ["Exceptions to review", review.length, "#tasks"], ["PRN reassessments pending", ps.length, "#medpass"], ["Unverified orders", os.length, "#monitor"], ["Due within 60 minutes", upcoming.length, "#tasks"], ["Urgent alerts with no later note or notification", new Set(alerts.map(a => a.rid)).size, "#monitor"]];
  const rows = [...review.map(t => ({ t, k: "Review" })), ...overdue.filter(t => !review.includes(t)).map(t => ({ t, k: "Overdue" })), ...upcoming.filter(t => !review.includes(t)).map(t => ({ t, k: "Upcoming" }))].filter(x => qF === "all" || x.k === qF);
  const links = [["Staffing and coverage", "shifts"], ["Clinical monitoring", "monitor"], ["Medication oversight", "medpass"], ["Documentation", "docs"], ["Incidents and falls", "incidents"], ["Wound care", "wounds"], ["Training", "training"], ["Leadership desk", "desk"], ["Handoff", "handoff"], ["Survey readiness", "survey"]].filter(x => navAllowed(x[1]));
  return `<section class="xp" id="adon-panel">${xpHead("operations view", "ADON Operational Command Center", "Coordinate care. Support staff. Close the loop.")}<div class="xp-body">
    <div class="xp-filters"><label>Hall <select data-act="xpset" data-k="adonHall" aria-label="Filter this panel by hall"><option value="all">All halls</option>${ft.map(x => `<option value="${esc(x.h.id)}" ${hallF === x.h.id ? "selected" : ""}>${esc(x.h.name)}</option>`).join("")}</select></label></div>
    <div class="xp-cards six">${cards.map(c => `<a href="${c[2]}"><small>${c[0]}</small><strong>${c[1]}</strong><span>Open the source page →</span></a>`).join("")}</div>
    <div class="xp-brief"><b>Shift coordination briefing · from the records</b><p>${overdue.length} overdue care task${overdue.length === 1 ? "" : "s"} and ${review.length} review exception${review.length === 1 ? "" : "s"} in the selected halls. Facility-wide: ${shiftsToday.length} shift${shiftsToday.length === 1 ? "" : "s"} not filled today and ${udas.filter(x => x.st === "overdue").length} overdue assessments. Confirm clinical urgency and assignments directly with the team.</p><a href="#standup">Open the morning meeting →</a></div>
    <h3>Hall supervision</h3><div class="xp-halls">${hs.map(x => `<div><b>${gemDot(x.h)}${esc(x.h.name)}</b><small>${x.census} residents · ${x.late} late medication records</small><small>${x.review} review exceptions · ${x.prn} PRN reassessments pending</small><button class="btn sm" data-act="tasklist" data-hall="${esc(x.h.id)}" data-st="review">Review exceptions</button></div>`).join("")}</div>
    <h3>Operational follow-up queue</h3><div class="xp-filters"><label>Show <select data-act="xpset" data-k="adonQueue" aria-label="Filter the follow-up queue">${["all", "Review", "Overdue", "Upcoming"].map(k => `<option ${k === qF ? "selected" : ""} value="${k}">${k === "all" ? "All priorities" : k}</option>`).join("")}</select></label></div>
    <div class="xp-queue">${rows.slice(0, 12).map(({ t, k }) => `<div class="q-${k.toLowerCase()}"><div class="grow"><b>${esc(k)} · ${esc(t.title)}</b><span>${S.res[t.rid] ? esc(rname(S.res[t.rid])) + " · " : ""}${esc(hallName(t.hall))} · ${fmtT(taskDue(t))} · ${esc(t.assignee || "Unassigned")}</span></div>${S.res[t.rid] ? `<a class="btn sm" href="#r-${esc(t.rid)}">Resident</a>` : ""}<button class="btn sm" data-act="tasklist" data-hall="${esc(t.hall)}" data-st="${k === "Review" ? "review" : k === "Overdue" ? "overdue" : "open"}">Hall tasks</button></div>`).join("") || `<p class="faint small">No matching records.</p>`}</div>
    <p class="xp-note">Showing ${Math.min(12, rows.length)} of ${rows.length} matching tasks; open Tasks for the full list.</p>
    <h3>Daily operations</h3><div class="xp-links">${links.map(x => `<a href="#${x[1]}">${x[0]} <span>→</span></a>`).join("")}</div>
    <p class="xp-note">Demonstration records only. A count here does not establish clinical clearance or regulatory compliance. The filters apply to this panel only.</p></div></section>`;
}
// The working hall an LPN picks on the home page follows them to Med Pass, tasks, monitoring, charting and handoff, and is remembered on this device.
function adaptiveHall(h) {
  if (!halls().some(x => x.id === h)) return;
  S.myHall = h; MS.seenCrit = null;
  if (!S.session || roleKind() !== "lpn") return;
  S.hall = h; S.coHall = h; S.udaHall = h; Object.assign(S.filters, { taskHall: h, monHall: h, docHall: h, hoHall: h }); S.passTime = null; S.passOpen = undefined; S.planAI = null; S.hoDraft = null; S.lpnMode = null; if (MS.convo && S.myHall !== MS.convoHall) { MS.convo = []; MS.convoHall = h; } // answers about another hall would mislead
  try { localStorage.setItem("fc_lpn_hall_" + S.session.sid, h); } catch {}
}
function lpnPanel(m) {
  if (roleKind() !== "lpn") return "";
  const now = Date.now(), hall = m.hall, sh = m.sh, tasks = tasksList(hall).filter(t => canTask(t) && !t.cancelled), exceptions = tasks.filter(t => taskNeedsReview(t));
  const due = tasks.filter(t => !taskDoneRec(t) && taskDue(t) < sh.end), late = due.filter(t => taskDue(t) <= now), soon = due.filter(t => taskDue(t) > now && taskDue(t) <= now + 60 * MIN), prn = m.prn;
  const alerts = [...m.crit, ...m.urgent].filter(a => S.res[a.rid]), flagged = [...new Map(alerts.map(a => [a.rid, a])).values()];
  const shiftTasks = tasks.filter(t => taskDue(t) < sh.end && (taskDue(t) >= sh.start || !taskDoneRec(t))), byType = rx => { const a = shiftTasks.filter(t => rx.test(t.type || "")); return [a.filter(t => taskDoneRec(t)).length, a.length]; };
  const passes = m.items.filter(x => x.kind === "pass"), dz = passes.reduce((s, x) => s + x.doneN, 0), dt = passes.reduce((s, x) => s + x.total, 0);
  const udaOpen = m.udas.filter(x => ["today", "overdue"].includes(x.st)).length, udaDone = m.items.filter(x => x.kind === "uda" && x.done >= 1).length;
  const mode = ["start", "work", "close"].includes(S.lpnMode) ? S.lpnMode : sh.end - now <= 90 * MIN ? "close" : now - sh.start < 60 * MIN ? "start" : "work";
  const stat = (n, label, sub, attrs, k) => `<a class="sg-stat ${n ? k : ""}" ${attrs}><strong>${n}</strong><div><b>${label}</b><small>${sub}</small></div><span aria-hidden="true">›</span></a>`;
  const tl = st => `href="#tasks" data-act="tasklist" data-hall="${esc(hall)}" data-st="${st}"`;
  const card = (title, body, right = "", cls = "") => `<section class="sg-card ${cls}"><div class="sg-h"><h2>${title}</h2>${right}</div>${body}</section>`;
  const row = x => `<div class="sg-row ${x.done >= 1 ? "done" : x.due <= now ? "late" : ""}"><div><b>${esc(x.label)}</b>${x.rid && S.res[x.rid] ? `<small>${esc(rname(S.res[x.rid]))} · <span class="mono">${esc(rloc(S.res[x.rid]))}</span></small>` : ""}<small>${x.done >= 1 ? "Recorded" : x.due <= now ? "Past due · " + fmtT(x.due) : "Due " + fmtT(x.due)}</small></div>${x.kind === "uda" && x.done < 1 ? `<button class="btn sm" data-act="udaopen" data-rid="${esc(x.rid)}" data-type="${esc(x.udaType)}">Open</button>` : x.kind === "ack" && x.done < 1 ? `<button class="btn sm" data-act="ackhandoff" data-id="${esc(x.evId)}">Acknowledge</button>` : `<a class="btn sm" href="${x.href || "#checkoff"}">Open</a>`}</div>`;
  const list = (xs, empty) => xs.map(row).join("") || `<p class="faint small sg-pad">${empty}</p>`;
  const linkRow = (id, t, ic) => navAllowed(id) ? `<a class="sg-link" href="#${id}">${ic}<span>${t}</span><i aria-hidden="true">›</i></a>` : "";
  const work = [["Medication doses", dz, dt, "#medpass", I.pill], ["Glucose checks", ...byType(/glucose/i), "#tasks", I.pulse], ["Vital signs", ...byType(/vital/i), "#tasks", I.pulse], ["Treatments", ...byType(/treatment|wound/i), "#tasks", I.list], ["Assessments", udaDone, udaDone + udaOpen, "#udas", I.clip], ["Documentation", ...byType(/documentation/i), "#docs", I.doc]];
  const priority = card("Residents requiring attention", flagged.slice(0, 4).map(a => { const r = S.res[a.rid]; return `<a class="sg-res" href="#r-${esc(r.id)}">${facetFace(r, "md")}<div><b>${esc(r.first)} ${esc(r.last)}</b><small>Room <span class="mono">${esc(rloc(r))}</span></small><em class="${a.tier >= 3 ? "t3" : ""}">${esc(a.label)}</em><small>${esc(a.detail)}</small></div><span aria-hidden="true">›</span></a>`; }).join("") || `<p class="faint small sg-pad">No urgent flags recorded on this hall. Continue routine assessment.</p>`, flagged.length ? `<a href="#monitor">View all ${flagged.length}</a>` : "");
  const workload = card("My workload", `<div class="sg-metrics">${work.map(w => `<a class="sg-metric" href="${w[3]}">${w[4]}<strong>${w[2] - w[1]}</strong><span>${w[0]}</span><small>${w[2] ? `${w[1]} of ${w[2]} recorded` : "None scheduled"}</small></a>`).join("")}</div><p class="xp-note sg-pad">The large number is what is still open this shift.</p>`);
  const med = card("Medication pass progress", `<div class="sg-pad">${passes.map(x => { const p = x.total ? Math.round(x.doneN / x.total * 100) : 0; return `<a class="sg-pass" href="#medpass" data-act="settime" data-t="${esc(x.T)}"><span><span class="mono">${esc(x.T)}</span> pass${x.overdueN ? ` <em>${x.overdueN} overdue</em>` : ""}</span><span class="pf-bar"><i style="width:${p}%"></i></span><b>${p}%</b><small class="mono">${x.doneN} / ${x.total}</small></a>`; }).join("") || `<p class="faint small">No scheduled passes in this shift.</p>`}<p class="xp-note">A recorded outcome includes doses not given.</p></div>`, `<a href="#medpass">Open Med Pass</a>`);
  const nextUp = [...m.overdue, ...m.soon];
  const timeline = card("My next 60 minutes", `<p class="faint small sg-pad" style="padding-bottom:6px">${m.overdue.filter(x => x.kind !== "pass").length} overdue items · ${m.soon.length} coming up</p>${list(nextUp.slice(0, 6), "Nothing is overdue or due in this window.")}<details class="sg-det"><summary>Full shift timeline (${m.items.length})</summary>${list(m.items, "No items.")}</details>`, `<a href="#myday">My Day</a>`);
  const quick = card("Quick actions", `<div class="sg-quick">${[["medpass", "Med Pass", I.pill], ["tasks", "Treatments", I.list], ["docs", "Charting", I.doc], ["hall-" + hall, "Residents", I.hall], ["planner", "Care route", I.sort], ["handoff", "Handoff", I.swap], ["messages", "My team", I.chat], ["desk", "I need help", I.shield]].filter(x => navAllowed(x[0])).map(x => `<a href="#${x[0]}">${x[2]}<span>${x[1]}</span></a>`).join("")}</div>`);
  const ask = card(`${I.spark} Ask Facet`, `<div class="sg-pad"><p class="faint small" style="margin:0">${S.sample ? "Answers come from this hall's records." : "Scripted answers built from this hall's records; the live AI service is not connected."}</p><div class="sg-chat">${MS.convo.slice(-3).map(c => `<p><b>${c.who === "me" ? "You" : "Facet"}</b><br>${esc(c.text)}</p>`).join("") || `<p class="faint">Ask about your hall and the care still outstanding.</p>`}</div><form class="ask-row" data-form="copilot"><input id="cp-q" placeholder="Ask about my shift…" autocomplete="off" aria-label="Question for Facet"><button class="btn pri">Ask</button></form><div class="sg-prompts">${["What should I do next?", "Which medications are due?", "What is outstanding?"].map(q => `<button class="btn sm" data-act="cpchip" data-q="${q}">${q}</button>`).join("")}</div><a class="small" href="#copilot">Open the Facet Copilot page</a></div>`, "", "sg-askcard");
  const prep = card("Start-of-shift preparation", list(m.items.filter(x => ["start", "ack"].includes(x.kind)), "No start-of-shift items.") + `<div class="sg-pad">${linkRow("handoff", "Review the incoming report", I.swap)}${linkRow("monitor", "Review new orders and alerts", I.pulse)}</div>`);
  const close = card("Before you leave", list(m.items.filter(x => x.kind === "end"), "No closing items.") + `<div class="sg-pad">${linkRow("handoff", "Prepare the handoff", I.swap)}${linkRow("shifttools", "Open the shift review", I.chart)}</div>`);
  return `<section class="sg ${S.lpnNight ? "sg-night" : ""} ${S.lpnFocus ? "sg-focus" : ""}" id="lpn-panel">
    <header class="sg-top"><div><small class="sg-kick">My nursing workspace</small><h1>${greetWord()}, ${esc(firstName())}</h1><p>${esc(hallName(hall))} · ${m.rs.length} residents · <span class="mono">${fmtT(sh.start)}–${fmtT(sh.end)}</span></p><p class="sg-tag">Care with confidence. One step at a time.</p></div>
      <div class="sg-assign"><b>Choose my working hall</b><div class="sg-halls" role="group" aria-label="Working hall">${halls().map(h => `<button aria-pressed="${h.id === hall}" data-act="myhall" data-hall="${esc(h.id)}">${gemDot(h)}${esc(h.name.replace(" Hall", ""))}</button>`).join("")}</div><small>Demonstration assignment. Confirm your actual coverage with your supervisor.</small></div></header>
    <div class="sg-tools"><div class="sg-modes" role="group" aria-label="Stage of the shift">${[["start", "01 · Start my shift"], ["work", "02 · Work my shift"], ["close", "03 · Close my shift"]].map(([k, t]) => `<button data-act="lpnmode" data-mode="${k}" aria-pressed="${mode === k}">${t}</button>`).join("")}</div><div><button class="btn sm" data-act="lpnfocus" aria-pressed="${!!S.lpnFocus}">Focus mode</button> <button class="btn sm" data-act="lpnnight" aria-pressed="${!!S.lpnNight}">Night mode</button></div></div>
    <div class="sg-alert ${flagged.length || late.length ? "hot" : ""}"><div><b>${flagged.length ? "Priority review needed" : "Shift safety review"}</b><span>${flagged.length} resident${flagged.length === 1 ? "" : "s"} with clinical flags · ${late.length} overdue task${late.length === 1 ? "" : "s"} · ${prn.length} PRN follow-up${prn.length === 1 ? "" : "s"}</span></div><a class="btn" href="#monitor">Review alerts →</a></div>
    <div class="sg-stats">${stat(flagged.length, "Clinical flags", "Require review", `href="#monitor"`, "hot")}${stat(late.length, "Overdue tasks", "Past due", tl("overdue"), "hot")}${stat(prn.length, "PRN follow-ups", "Reassessment pending", `href="#medpass"`, "warn")}${stat(exceptions.length, "Exceptions", "Review needed", tl("review"), "warn")}${stat(soon.length, "Due in 60 minutes", "Upcoming care", tl("open"), "")}</div>
    <div class="sg-grid"><div class="sg-col">${priority}${mode === "start" ? prep : mode === "close" ? close : workload}</div><div class="sg-col">${mode === "work" ? med : workload}${timeline}</div><aside class="sg-col sg-second">${quick}${ask}${mode === "work" ? "" : med}</aside></div>
    <p class="xp-note">Fictional demonstration. Counts reflect recorded outcomes, not proof of care. Verify resident identity, active orders and required checks at the bedside, and escalate urgent concerns immediately using facility procedures.</p></section>`;
}

// ======================================================================
// Monitoring
// ======================================================================
// ======================================================================
// Pass Planner — ranks a pass by clinical priority and timing.
// Sequencing only: it never changes an order or marks a dose.
// Windows follow CMS timely-administration guidance (S&C 12-05):
// time-critical ±30 min; more than daily ±60; daily up to ±120 (facility
// policy may be stricter — this app flags daily doses at 60 min).
// ======================================================================
function medPriority(m) {
  const c = (m.cls || "").toLowerCase(), k = m.key, ind = (m.indication || "").toLowerCase(); const b = [];
  let tc = null;
  if (c.includes("insulin")) tc = k === "lisp" ? "Mealtime insulin — check BG, give with the meal" : "Insulin — check BG first, same time daily";
  else if (c.includes("anticoagulant")) tc = "Anticoagulant — keep doses on schedule";
  else if (c.includes("antibiotic") || c.includes("cephalosporin") || c.includes("penicillin")) tc = "Antibiotic — keep doses evenly spaced";
  else if (c.includes("antiparkinson")) tc = "Parkinson's med — late doses worsen stiffness and swallowing";
  else if (c.includes("anticonvulsant") && ind.includes("seiz")) tc = "Seizure med — give on time";
  else if (c.includes("opioid") || (c.includes("analgesic") && !m.prn)) tc = "Scheduled pain med — keep on schedule";
  else if (k === "levo") tc = "Empty stomach — give apart from other meds and food";
  if (tc) b.push({ t: "Time-critical", d: tc, cls: "sev-2" });
  const check = { meto: "Check BP and pulse first", lisi: "Check BP first", amlo: "Check BP first", furo: "Check BP first; daily weight", carb: "Check BP (orthostatic risk)", glar: "Check BG first (hold if < 80)", lisp: "Check BG first", warf: "Check for bleeding; INR per order", apix: "Check for bleeding", albu: "Check SpO₂ and lung sounds", tiot: "Check SpO₂" }[k];
  if (check) b.push({ t: "Check first", d: check, cls: "sev-1" });
  const meal = { metf: "Give with food", panto: "Give before breakfast", pred: "Give with food", lisp: "Give within 15 min of the meal", levo: "30–60 min before breakfast" }[k];
  if (meal) b.push({ t: "Meal timing", d: meal, cls: "sev-0" });
  const tier = tc ? 1 : check ? 2 : meal ? 3 : 4;
  const window = tc ? 30 : (m.times || []).length > 1 ? 60 : 60;
  return { tier, badges: b, window, tc: !!tc };
}
function doseDue(m, T) { const p = medPriority(m); const due = slotTs(T); return { ...p, giveBy: due + p.window * MIN, late: Date.now() > due + p.window * MIN }; }
const PLAN_SECTIONS = ["Assess first", "Time-critical doses", "Check vitals first", "Meal-timed doses", "Routine doses"];
function buildPlan(hall, T) {
  const items = passItems(hall, T).filter(x => !x.rec);
  const by = {}; items.forEach(it => { (by[it.r.id] = by[it.r.id] || { r: it.r, doses: [] }).doses.push({ ...it, p: doseDue(it.m, T), fl: medFlags(it.r, it.m) }); });
  const stops = Object.values(by).map(s => {
    const al = alertsFor(s.r); const urgent = al.find(a => a.tier >= 2);
    const blocked = s.doses.filter(d => d.fl.some(f => f.lvl === "block"));
    const minTier = Math.min(...s.doses.map(d => d.p.tier));
    const lateTC = s.doses.some(d => d.p.tc && d.p.late);
    const section = urgent ? 0 : minTier === 1 ? 1 : minTier === 2 ? 2 : minTier === 3 ? 3 : 4;
    s.doses.sort((a, b) => a.p.tier - b.p.tier);
    return { ...s, urgent, blocked, minTier, lateTC, section, mins: 3 + s.doses.length * 1.5 };
  }).sort((a, b) => a.section - b.section || (b.lateTC - a.lateTC) || (a.r.room + a.r.bed).localeCompare(b.r.room + b.r.bed, undefined, { numeric: true }));
  stops.forEach((s, i) => s.n = i + 1);
  const all = stops.flatMap(s => s.doses);
  const flagsOf = r => ((r.flags || []).join(" ") + " " + (r.diet || "")).toLowerCase();
  const prep = [
    [all.filter(d => d.m.cls === "Insulin").length, "blood sugar checks before insulin", "glucometer, strips, lancets, insulin pens"],
    [all.filter(d => ["meto", "lisi", "amlo", "furo", "carb"].includes(d.m.key)).length, "BP / pulse checks before heart & BP meds", "BP cuff and pulse ox"],
    [all.filter(d => d.m.route === "Neb" || d.m.route === "Inh").length, "breathing treatments", "nebulizer cups, spacers"],
    [stops.filter(s => /thick|nectar|honey|puree/.test(flagsOf(s.r))).length, "residents on thickened liquids or pureed diet", "thickener, applesauce or pudding"],
    [stops.filter(s => /do not crush/.test(flagsOf(s.r))).length, "residents flagged Do not crush", "check before crushing anything"],
    [stops.filter(s => /crush meds ok|applesauce/.test(flagsOf(s.r))).length, "residents who take meds crushed or in applesauce", "pill crusher, applesauce"],
  ].filter(x => x[0]);
  const minutes = Math.round(stops.reduce((a, s) => a + s.mins, 0));
  return { T, hall, stops, prep, minutes, total: all.length, tc: all.filter(d => d.p.tc).length, blocked: stops.flatMap(s => s.blocked.map(d => ({ r: s.r, ...d }))) };
}
function missedAndUpcoming(hall) {
  const now = Date.now(); const missed = [], later = [];
  for (const T of passTimes()) { const items = passItems(hall, T); const st = slotTs(T);
    for (const it of items) { if (it.rec) continue; const p = doseDue(it.m, T);
      if (st < now - p.window * MIN && T !== (S.planTime || currentPass())) missed.push({ ...it, T, p });
      else if (st > now && p.tc && T !== (S.planTime || currentPass())) later.push({ ...it, T, p }); } }
  return { missed, later };
}
function plannerView() {
  const hall = S.hall || S.session.hall || (halls()[0] || {}).id; const T = S.planTime || currentPass(); const P = buildPlan(hall, T); const mu = missedAndUpcoming(hall);
  const prnDue = prnPending().filter(p => p.hall === hall);
  const fin = Date.now() > slotTs(T) - 30 * MIN ? Date.now() + P.minutes * MIN : slotTs(T) - 30 * MIN + P.minutes * MIN;
  const doseLine = d => `<div class="plan-dose"><div><b>${esc(d.m.name)}</b> ${esc(d.m.dose)} <span class="faint">${esc(d.m.route)}</span>${d.st === "Overdue" ? ' <span class="status st-Overdue">Overdue</span>' : ""}</div>
    <div class="plan-badges">${d.fl.filter(f => f.lvl === "block").map(f => `<span class="sev sev-3">Don't give — ${esc(f.code === "allergy" ? "allergy conflict" : "order expired")}</span>`).join("")}${d.p.badges.map(x => `<span class="sev ${x.cls}" title="${esc(x.d)}">${esc(x.t)}</span> <span class="small muted">${esc(x.d)}</span>`).join(" ")}${d.p.tc ? ` <span class="small mono ${d.p.late ? "" : "faint"}" style="${d.p.late ? "color:var(--urgent);font-weight:700" : ""}">give by ${fmtT(d.p.giveBy)}</span>` : ""}${d.fl.filter(f => f.lvl === "warn" && f.code === "hold").map(f => `<div class="flag warn">⚠ ${esc(f.text)}</div>`).join("")}</div></div>`;
  let lastSec = -1;
  const stopsHTML = P.stops.map(s => { const head = s.section !== lastSec ? `<div class="plan-sec"><span class="label">${esc(PLAN_SECTIONS[s.section])}</span></div>` : ""; lastSec = s.section;
    return head + `<div class="plan-stop stripe ${s.urgent ? "s" + s.urgent.tier : s.minTier === 1 ? "s2" : ""}"><div class="plan-n">${s.n}</div><div class="grow" style="min-width:0">
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><span class="rc-room">${esc(rloc(s.r))}</span><a href="#r-${s.r.id}" style="font-weight:700;color:inherit">${esc(rname(s.r))}</a><span class="rc-tags">${chipBar(s.r, false)}</span></div>
      ${s.urgent ? `<div class="flag block" style="margin-top:6px">⚠ Assess before meds: ${esc(s.urgent.label)} — ${esc(s.urgent.detail)}</div>` : ""}
      ${s.doses.map(doseLine).join("")}</div></div>`; }).join("");
  return `<div class="page">
    <div class="page-head"><div><h1>Pass Planner</h1><div class="sub">${esc(hallName(hall))} · ${T} pass · the order to go in so time-critical doses and safety checks come first</div></div>
      <div class="actions"><div class="seg" role="group" aria-label="Hall">${halls().map(h => `<button aria-pressed="${h.id === hall}" data-act="sethall" data-hall="${h.id}">${esc(h.name)}</button>`).join("")}</div></div></div>
    <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center"><span class="label">Pass</span><div class="seg" role="group" aria-label="Pass time">${passTimes().map(t => { const pend = passItems(hall, t).filter(x => !x.rec).length; return `<button aria-pressed="${t === T}" data-act="plantime" data-t="${t}"><span class="mono">${t}</span> <span class="faint">${pend}</span></button>`; }).join("")}</div></div>
    <div class="stats">
      <div class="stat"><span class="label">Residents</span><span class="v">${P.stops.length}</span></div>
      <div class="stat"><span class="label">Doses to give</span><span class="v">${P.total}</span></div>
      <div class="stat ${P.tc ? "s2" : ""}"><span class="label">Time-critical</span><span class="v">${P.tc}</span></div>
      <div class="stat ${P.blocked.length ? "s3" : ""}"><span class="label">Clarify first</span><span class="v">${P.blocked.length}</span></div>
      <div class="stat"><span class="label">Estimated time</span><span class="v">${P.minutes} <small>min · done ~${fmtT(fin)}</small></span></div>
    </div>
    ${P.stops.length ? `<div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn pri" href="#medpass" data-act="startplan" data-hall="${hall}" data-t="${T}">${I.pill} Start pass in this order</a>${can("ai") && S.sample ? `<button class="btn" data-act="aiplan">${I.spark} Talk me through it</button>` : ""}</div>` : ""}
    ${S.planAI ? `<div class="ai-box"><h3>${I.spark.replace("<svg", '<svg width="18" height="18"')} Your pass briefing</h3>${S.planAI === "loading" ? `<div><span class="spin"></span> Reviewing ${P.stops.length} residents…</div>` : `<div class="small">${md(S.planAI)}</div><div class="hint">Sequencing help only. Follow each order and your facility's policy.</div>`}</div>` : ""}
    <div class="grid" style="grid-template-columns:minmax(0,2fr) minmax(0,1fr);align-items:start" id="plan-grid">
      <section class="panel"><div class="panel-h"><h2>Your order</h2><div class="r faint small">Numbered stops · highest priority first, then by room</div></div>
        ${P.stops.length ? `<div class="plan-list">${stopsHTML}</div>` : `<div class="empty">Every ${T} dose on ${esc(hallName(hall))} is documented.</div>`}</section>
      <div class="grid" style="gap:14px">
        ${P.blocked.length ? panel("Clarify before you start", listOr(P.blocked.map(d => `<li class="stripe s3"><div class="grow"><b>${esc(rloc(d.r))} ${esc(rname(d.r))}</b><div class="small">${esc(d.m.name)} — ${esc(d.fl.find(f => f.lvl === "block").text)}</div></div>${can("notify") ? `<button class="btn sm" data-act="notify" data-rid="${d.r.id}" data-reason="${esc(d.m.name + ": " + d.fl.find(f => f.lvl === "block").text)}">Call provider</button>` : ""}</li>`), "")) : ""}
        ${panel("Bring on your cart", P.prep.length ? `<ul class="checks">${P.prep.map(([n, what, bring]) => `<li><span class="plan-n sm">${n}</span><div class="grow"><div><b>${esc(what)}</b></div><div class="faint small">${esc(bring)}</div></div></li>`).join("")}</ul>` : `<div class="empty">Nothing special for this pass.</div>`)}
        ${panel("Don't miss", `<ul class="checks">
          ${mu.missed.length ? mu.missed.slice(0, 8).map(d => `<li><span class="sev sev-2">Missed?</span><div class="grow small"><b>${esc(d.T)}</b> ${esc(d.m.name)} — ${esc(rloc(d.r))} ${esc(d.r.last)}<div class="faint tiny">Not documented; window closed ${fmtT(slotTs(d.T) + d.p.window * MIN)}</div></div><button class="btn sm" data-act="plantime" data-t="${d.T}">Open</button></li>`).join("") : `<li><span class="tag ok">Clear</span><div class="grow small">No undocumented doses from earlier passes</div></li>`}
          ${prnDue.map(p => `<li><span class="sev sev-1">PRN</span><div class="grow small">${esc(p.med)} — ${esc(rloc(S.res[p.rid]))} ${esc(S.res[p.rid].last)}<div class="faint tiny">Effectiveness check due ${fmtT(p.ts + H)}</div></div><button class="btn sm" data-act="prneffect" data-id="${esc(p.id)}">Document</button></li>`).join("")}
          ${Object.entries(mu.later.reduce((o, d) => ((o[d.T] = o[d.T] || []).push(d), o), {})).map(([t, ds]) => `<li><span class="mono"><b>${t}</b></span><div class="grow small">${ds.length} time-critical dose${ds.length > 1 ? "s" : ""} later: ${esc([...new Set(ds.map(d => d.m.name))].join(", "))}</div><button class="btn sm ghost" data-act="plantime" data-t="${t}">Plan</button></li>`).join("")}
        </ul>`)}
        <div class="hint">Time-critical means within 30 minutes of the scheduled time (CMS guidance): insulin, anticoagulants, antibiotics, seizure and Parkinson's meds, scheduled pain meds, and meds that must be given apart from others. Your facility's policy sets the exact windows.</div>
      </div>
    </div></div>`;
}
function planRank(hall, T) { const o = {}; buildPlan(hall, T).stops.forEach(s => o[s.r.id] = s.n); return o; }

function monitorView() {
  const hid = S.filters.monHall; const al = allAlerts(hid); const counts = [0, 0, 0, 0]; al.forEach(a => counts[a.tier]++);
  const flagged = new Set(al.map(a => a.rid)); const routine = residents(hid).filter(r => !flagged.has(r.id));
  const ai = S.monAI;
  return `<div class="page">
    <div class="page-head"><div><h1>Alerts</h1><div class="sub">Rule-based early warning from vitals, weights, falls and medication safety checks</div></div>
      <div class="actions"><div class="seg" role="group" aria-label="Hall">${[["all", "All halls"], ...halls().map(h => [h.id, h.name])].map(([k, l]) => `<button aria-pressed="${hid === k}" data-act="filt" data-k="monHall" data-v="${k}">${esc(l)}</button>`).join("")}</div>
      ${can("ai") ? `<button class="btn pri" data-act="aialerts">${I.spark} AI alert review</button>` : ""}</div></div>
    <div class="stats"><div class="stat s3"><span class="label">Emergency escalation</span><span class="v">${counts[3]}</span></div><div class="stat s2"><span class="label">Urgent clinical review</span><span class="v">${counts[2]}</span></div><div class="stat s1"><span class="label">Attention required</span><span class="v">${counts[1]}</span></div><div class="stat"><span class="label">Routine monitoring</span><span class="v">${routine.length} <small>residents</small></span></div></div>
    ${ai ? `<div class="ai-box"><h3>${I.spark.replace("<svg", '<svg width="18" height="18"')} AI alert review</h3>${ai === "loading" ? `<div><span class="spin"></span> Reviewing ${al.length} flags…</div>` : `<div class="small">${md(ai)}</div><div class="hint">Prioritizes the rule-based flags above for clinical awareness. It does not diagnose or replace nursing assessment.</div>`}</div>` : ""}
    ${panel("Active flags", al.length ? `<div class="tbl-wrap"><table><thead><tr><th>Level</th><th>Resident</th><th>Hall</th><th>Finding</th><th>Rule</th><th>When</th><th></th></tr></thead><tbody>${al.map(a => { const r = S.res[a.rid]; return `<tr><td>${sevChip(a.tier)}</td><td>${resLink(r)}</td><td class="small">${esc(hallName(r.hall))}</td><td><b>${esc(a.label)}</b><div class="small">${esc(a.detail)}</div></td><td class="small muted">${esc(a.rule)}</td><td class="small mono">${ago(a.ts)}</td><td>${can("vitals") ? `<button class="btn sm" data-act="vitals" data-rid="${r.id}">Recheck</button>` : ""}</td></tr>`; }).join("")}</tbody></table></div>` : `<div class="empty">No flags.</div>`)}
    ${panel("Facility escalation rules", `<div class="tbl-wrap"><table><thead><tr><th>Measure</th><th>Attention</th><th>Urgent review</th><th>Emergency</th></tr></thead><tbody>
      <tr><td>Systolic BP</td><td>Outside resident range · Δ ≥ 30 from baseline</td><td>&gt; 190 or &lt; 80</td><td>≥ 200 or &lt; 70</td></tr>
      <tr><td>Heart rate</td><td>Outside resident range</td><td>&gt; 130 or &lt; 45</td><td>≥ 150 or &lt; 40</td></tr>
      <tr><td>Respiratory rate</td><td>&gt; 24 or &lt; 10</td><td>&gt; 28</td><td>&gt; 32 or &lt; 8</td></tr>
      <tr><td>Temperature</td><td>≥ 100.4°F</td><td>≥ 101.5°F or &lt; 95°F</td><td>≥ 103°F</td></tr>
      <tr><td>SpO₂</td><td>Below resident goal</td><td>2+ points below goal</td><td>&lt; 85%</td></tr>
      <tr><td>Blood glucose</td><td>&gt; 300 · swing ≥ 100</td><td>&lt; 70 or &gt; 400</td><td>&lt; 54</td></tr>
      <tr><td>Pain · weight · falls</td><td>Pain ≥ 7 or +3 · weight Δ ≥ 5% · ≥ 2 falls / 30 d</td><td>—</td><td>—</td></tr>
      <tr><td>Mental status · meds</td><td>—</td><td>LOC differs from baseline · allergy conflict</td><td>—</td></tr></tbody></table></div><div class="empty" style="padding-top:4px">Demonstration thresholds. Clinical leadership configures these before live use; resident-specific ranges come from orders.</div>`)}
  </div>`;
}

// ======================================================================
// Documentation
// ======================================================================
function docsView() {
  const hid = S.filters.docHall; const notes = S.events.filter(e => e.type === "note" && (hid === "all" || e.hall === hid)).slice(0, 60);
  const d = S.noteDraft || {};
  return `<div class="page">
    <div class="page-head"><div><h1>Notes</h1><div class="sub">Say it, type it, or start from a template — then review and sign</div></div><div class="actions"><a class="btn" href="#templates">${I.sheet} Note templates</a></div></div>
    <div class="grid g2">
    ${panel("New note", noteComposer("dc", d.rid || "", d.kind || noteKindsAllowed()[0]), "")}
    ${panel("Recent notes", `<div class="panel-b" style="padding-bottom:0"><div class="seg">${[["all", "All"], ...halls().map(h => [h.id, h.name])].map(([k, l]) => `<button aria-pressed="${hid === k}" data-act="filt" data-k="docHall" data-v="${k}">${esc(l)}</button>`).join("")}</div></div>` + listOr(notes.map(noteItem), "No notes yet."))}
    </div></div>`;
}
function resOptions(sel) { return halls().map(h => `<optgroup label="${esc(h.name)}">${residents(h.id).map(r => `<option value="${r.id}" ${r.id === sel ? "selected" : ""}>${esc(rloc(r))} · ${esc(r.last)}, ${esc(r.first)}</option>`).join("")}</optgroup>`).join(""); }
function noteComposer(p, rid, kind) {
  const d = S.noteDraft && S.noteDraft.p === p ? S.noteDraft : {};
  return `<form class="form panel-b" data-form="note" data-p="${p}">
    <div class="fgrid"><label class="field"><span>Resident</span><select id="${p}-rid" required><option value="">Select resident…</option>${resOptions(rid)}</select></label>
    <label class="field"><span>Note type</span><select id="${p}-kind">${noteKindsAllowed().map(k => `<option ${k === kind ? "selected" : ""}>${esc(k)}</option>`).join("")}</select></label></div>
    <div class="mic"><button type="button" class="mic-btn" data-act="dictate" data-p="${p}" aria-label="Dictate note">${I.mic}</button><div><b id="${p}-micst">Tap the mic and speak your note</b><div class="hint" id="${p}-mictip">Or tap the microphone on your phone keyboard and talk into the box.</div></div></div>
    <label class="field"><span>What happened, in your own words</span><textarea id="${p}-raw" placeholder="e.g. Resident complaining of pain in right leg. Given PRN Tylenol. Rechecked later and says pain is better."></textarea></label>
    <div class="fgrid" style="align-items:end"><label class="field"><span>Or start from a template</span><select id="${p}-tpl" data-p="${p}"><option value="">Choose a template…</option>${TPL_CATS.map(c => { const ts = allTemplates().filter(t => t.cat === c && noteKindsAllowed().includes(t.kind)); return ts.length ? `<optgroup label="${esc(c)}">${ts.map(t => `<option value="${t.id}">${esc(t.title)}</option>`).join("")}</optgroup>` : ""; }).join("")}</select></label>${S.sample ? `<div><button class="btn" type="button" data-act="tplfill" data-p="${p}">${I.spark} Fill blanks from chart</button></div>` : ""}</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">${S.sample ? `<button class="btn pri" type="button" data-act="aidraft" data-p="${p}">${I.spark} Turn into charted note</button>` : `<span class="hint">AI drafting isn't available in this view — write the note directly below.</span>`}<button class="btn" type="button" data-act="usemine" data-p="${p}">Use my wording</button></div>
    <div id="${p}-aiout">${d.loading ? `<div class="ai-box"><div><span class="spin"></span> Drafting…</div></div>` : ""}${d.missing && d.missing.length ? `<div class="ai-box"><h3>Consider documenting</h3><ul class="missing">${d.missing.map(m => `<li>${esc(m)}</li>`).join("")}</ul><div class="hint">Add these only if you actually assessed or did them. The draft never fills them in for you.</div></div>` : ""}</div>
    <label class="field"><span>Final note ${d.ai ? '<span class="tag ai">AI draft — edit as needed</span>' : ""}</span><textarea id="${p}-final" style="min-height:140px"></textarea></label>
    <label class="check"><input type="checkbox" id="${p}-approve"> I reviewed this note; it accurately reflects my assessment and care.</label>
    <div class="err" id="${p}-err"></div>
    <div><button class="btn pri" type="submit">Save note</button></div></form>`;
}

// ======================================================================
// Incidents
// ======================================================================
function incidentsView() {
  const inc = S.events.filter(e => e.type === "incident");
  return `<div class="page"><div class="page-head"><div><h1>Change in condition & incidents</h1><div class="sub">Structured workflows with notification tracking and automatic follow-up tasks</div></div>
    <div class="actions"><button class="btn pri" data-act="incident">${I.plus} Report incident or change in condition</button></div></div>
    <div class="grid g4">${INCIDENT_KINDS.map(k => `<button class="hall" data-act="incident" data-kind="${esc(k)}"><b>${esc(k)}</b><span class="small muted">${inc.filter(e => e.data.kind === k && Date.now() - e.ts < 30 * DAY).length} in last 30 days</span></button>`).join("")}</div>
    ${panel("Recent incidents", listOr(inc.slice(0, 40).map(incidentItem), "No incidents recorded."))}</div>`;
}

// ======================================================================
// Handoff
// ======================================================================
function compileHandoff(scope, win) {
  const sh = shiftNow(); const from = win === "shift" ? sh.start : Date.now() - (win === "12" ? 12 : 8) * H; const to = Date.now();
  const rs = residents(scope); const ids = new Set(rs.map(r => r.id)); const inW = t => t >= from && t <= to;
  const evs = S.events.filter(e => e.rid && ids.has(e.rid) && inW(e.ts));
  const mar = Object.values(S.mar).filter(m => ids.has(m.rid) && inW(m.ts));
  const tasks = tasksList(scope);
  const per = rs.map(r => {
    const vit = vitalsSorted(r).filter(v => inW(v.ts)); const al = alertsFor(r);
    const ev = evs.filter(e => e.rid === r.id); const mr = mar.filter(m => m.rid === r.id);
    const tk = tasks.filter(t => t.rid === r.id);
    return { r, al, vit, notes: ev.filter(e => e.type === "note"), inc: ev.filter(e => e.type === "incident"), notif: ev.filter(e => e.type === "notify"), pendNotif: S.events.filter(e => e.type === "notify" && e.rid === r.id && e.data.status === "pending"),
      given: mr.filter(m => m.status === "Administered" && !m.prn), notGiven: mr.filter(m => m.status !== "Administered"), prn: mr.filter(m => m.prn), txDone: tk.filter(t => ["Treatment", "Wound care", "Dressing change"].includes(t.type) && taskDoneRec(t)), txOpen: tk.filter(t => ["Treatment", "Wound care", "Dressing change"].includes(t.type) && !taskDoneRec(t)),
      openTasks: tk.filter(t => !taskDoneRec(t)), orders: (r.orders || []).filter(o => !o.verified), labs: (r.labs || []).filter(l => l.status === "Pending"), close: al.some(a => a.tier >= 2) || ev.some(e => e.type === "incident") };
  }).filter(x => x.al.length || x.notes.length || x.inc.length || x.notif.length || x.pendNotif.length || x.notGiven.length || x.prn.length || x.orders.length || x.labs.length || x.txOpen.length || x.openTasks.some(t => taskState(t) === "overdue"));
  return { scope, from, to, per, givenTotal: mar.filter(m => m.status === "Administered").length, census: rs.length, sh };
}
function handoffView() {
  const scope = S.filters.hoHall, win = S.filters.hoWin; const c = compileHandoff(scope, win); const ho = S.hoDraft;
  const prev = S.events.filter(e => e.type === "handoff").slice(0, 12);
  const sec = (x, k, label, fn) => x[k].length ? `<div class="small"><b>${label}:</b> ${x[k].map(fn).join("; ")}</div>` : "";
  const resBlock = x => `<li class="stripe s${x.al[0] ? x.al[0].tier : 0}"><div class="grow"><div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">${resLink(x.r)} <span class="tag code">${esc(x.r.code)}</span>${x.close ? '<span class="tag warn">Close observation</span>' : ""}</div>
    ${sec(x, "al", "Flags", a => esc(`${a.label} ${a.detail}`))}${sec(x, "inc", "Incidents", e => esc(`${e.data.kind} ${fmtT(e.ts)} — ${e.data.title}`))}${sec(x, "notes", "Notes", e => esc(`${e.data.kind}: ${e.data.text.slice(0, 120)}`))}
    ${sec(x, "notGiven", "Meds refused/held", m => esc(`${m.med} ${m.slot} ${m.status}${m.reason ? " (" + m.reason + ")" : ""}`))}${sec(x, "prn", "PRN", m => esc(`${m.med} ${fmtT(m.ts)} — ${m.effect ? "effect: " + m.effect : "effectiveness not yet documented"}`))}
    ${sec(x, "txDone", "Treatments done", t => esc(t.title))}${sec(x, "txOpen", "Treatments outstanding", t => esc(t.title))}${sec(x, "notif", "Notifications", e => esc(`${e.data.to}: ${e.data.reason} (${e.data.status})`))}${sec(x, "pendNotif", "Awaiting response", e => esc(`${e.data.to}: ${e.data.reason}`))}
    ${sec(x, "orders", "Orders to verify", o => esc(o.text))}${sec(x, "labs", "Pending labs", l => esc(l.test))}${sec(x, "openTasks", "Open tasks", t => esc(`${t.title} (due ${fmtT(taskDue(t))})`))}</div></li>`;
  return `<div class="page">
    <div class="page-head"><div><h1>Shift handoff</h1><div class="sub">${esc(c.sh.name)} → ${esc(c.sh.next)} · compiled from charted data ${fmtT(c.from)}–${fmtT(c.to)}</div></div>
      <div class="actions"><div class="seg" role="group" aria-label="Scope">${[["all", "Facility"], ...halls().map(h => [h.id, h.name])].map(([k, l]) => `<button aria-pressed="${scope === k}" data-act="filt" data-k="hoHall" data-v="${k}">${esc(l)}</button>`).join("")}</div>
      <div class="seg" role="group" aria-label="Window">${[["shift", "This shift"], ["8", "Last 8 h"], ["12", "Last 12 h"]].map(([k, l]) => `<button aria-pressed="${win === k}" data-act="filt" data-k="hoWin" data-v="${k}">${l}</button>`).join("")}</div></div></div>
    <div class="stats"><div class="stat"><span class="label">Census in scope</span><span class="v">${c.census}</span></div><div class="stat"><span class="label">Residents to report</span><span class="v">${c.per.length}</span></div><div class="stat s2"><span class="label">Close observation</span><span class="v">${c.per.filter(x => x.close).length}</span></div><div class="stat"><span class="label">Doses given</span><span class="v">${c.givenTotal}</span></div></div>
    <div class="grid g2">
      ${panel("Compiled report", listOr(c.per.sort((a, b) => (b.al[0] ? b.al[0].tier : 0) - (a.al[0] ? a.al[0].tier : 0)).map(resBlock), "Nothing notable charted in this window."), "")}
      ${panel("SBAR handoff", `<form class="form panel-b" data-form="handoff">${S.sample ? `<button type="button" class="btn pri" data-act="aihandoff">${I.spark} Draft SBAR with AI</button>` : `<span class="hint">AI drafting isn't available in this view. Write the SBAR below from the compiled report.</span>`}
        ${ho === "loading" ? `<div class="ai-box"><div><span class="spin"></span> Organizing ${c.per.length} residents into SBAR…</div></div>` : ""}
        <label class="field"><span>Handoff text</span><textarea id="ho-text" style="min-height:320px" ${typeof S.hoFresh === "string" ? 'data-fresh="1"' : ""}>${esc(typeof S.hoFresh === "string" ? S.hoFresh : "")}</textarea></label>
        <label class="check"><input type="checkbox" id="ho-approve"> I reviewed this report against the chart.</label><div class="err" id="ho-err"></div>
        <div><button class="btn pri" type="submit">Save & send to incoming nurse</button></div></form>`)}
    </div>
    ${panel("Recent handoffs", listOr(prev.map(e => `<li><div class="grow"><div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center"><b>${esc(e.data.shift || "")}</b><span class="tag">${e.data.scope === "all" ? "Facility" : esc(hallName(e.data.scope))}</span><span class="faint tiny">${fmtDT(e.ts)} · ${esc(e.by)}</span>${e.data.ack ? `<span class="tag ok">Acknowledged by ${esc(e.data.ack.by)}</span>` : '<span class="tag warn">Not acknowledged</span>'}</div><details><summary class="small">Read report</summary><div class="small pre">${esc(e.data.text)}</div></details></div>${!e.data.ack ? `<button class="btn sm" data-act="ackhandoff" data-id="${e.id}">Acknowledge</button>` : ""}</li>`), "No handoffs yet."))}
  </div>`;
}

// ======================================================================
// Tasks
// ======================================================================
function tasksView() {
  const hid = S.filters.taskHall, st = S.filters.taskStatus; let ts = tasksList(hid);
  if (st === "open") ts = ts.filter(t => !taskDoneRec(t)); else if (st === "overdue") ts = ts.filter(t => taskState(t) === "overdue"); else if (st === "mine") ts = ts.filter(t => t.assignee === S.session.name && !taskDoneRec(t)); else if (st === "done") ts = ts.filter(t => taskDoneRec(t)); else if (st === "review") ts = ts.filter(taskNeedsReview);
  const rq = tasksList(hid).filter(taskNeedsReview);
  const soon = tasksList(hid).filter(t => taskState(t) === "soon");
  return `<div class="page"><div class="page-head"><div><h1>Tasks & reminders</h1><div class="sub">${tasksList(hid).filter(t => taskState(t) === "overdue").length} overdue · ${soon.length} due within the hour · ${rq.length} for nurse review · completing a task requires documentation</div></div>
    <div class="actions">${can("tasks") ? `<button class="btn pri" data-act="newtask">${I.plus} New task</button>` : ""}</div></div>
    <div style="display:flex;gap:10px;flex-wrap:wrap"><div class="seg" role="group" aria-label="Hall">${[["all", "All halls"], ...halls().map(h => [h.id, h.name])].map(([k, l]) => `<button aria-pressed="${hid === k}" data-act="filt" data-k="taskHall" data-v="${k}">${esc(l)}</button>`).join("")}</div>
    <div class="seg" role="group" aria-label="Status">${[["open", "Open"], ["overdue", "Overdue"], ["mine", "Assigned to me"], ["review", "Needs review"], ["done", "Closed"], ["all", "All"]].map(([k, l]) => `<button aria-pressed="${st === k}" data-act="filt" data-k="taskStatus" data-v="${k}">${l}</button>`).join("")}</div></div>
    ${soon.length && st !== "done" ? `<div class="ai-box" style="border-color:var(--attn);background:var(--attn-soft)"><b style="color:var(--attn)">Reminder: ${soon.length} task${soon.length > 1 ? "s" : ""} due in the next hour</b><div class="small">${soon.slice(0, 5).map(t => esc(`${fmtT(taskDue(t))} ${t.title} — ${rname(S.res[t.rid])}`)).join(" · ")}</div></div>` : ""}
    ${rq.length && st !== "review" && canReviewTasks() ? panel(`Nurse review <span class="tag warn">${rq.length}</span>`, listOr(rq.slice(0, 6).map(t => taskRow(t)), ""), `<span class="faint small">Declined, not done or escalated today</span>`) : ""}
    ${panel("Tasks", listOr(ts.map(t => taskRow(t)), "No tasks match."), `<span class="faint small">${ts.length} shown</span>`)}</div>`;
}

// ======================================================================
// Admin
// ======================================================================
function adminView() {
  const staff = Object.values(S.staff).sort((a, b) => ROLES.indexOf(a.role) - ROLES.indexOf(b.role));
  return `<div class="page"><div class="page-head"><div><h1>Staff, facility & audit</h1><div class="sub">Accounts, role-based access, hall configuration and the activity log</div></div>
    <div class="actions">${can("staff") ? `<button class="btn pri" data-act="newstaff">${I.plus} Add staff</button>` : ""}${can("facility") ? `<button class="btn" data-act="newhall">${I.plus} Add hall</button>` : ""}</div></div>
    ${can("staff") ? panel("Staff accounts", `<div class="tbl-wrap"><table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Home hall</th><th>Status</th><th></th></tr></thead><tbody>${staff.map(s => `<tr><td><b>${esc(s.name)}</b></td><td class="mono small">${esc(s.email)}</td><td>${esc(s.role)}</td><td>${s.hall ? esc(hallName(s.hall)) : "—"}</td><td>${s.active ? '<span class="tag ok">Active</span>' : '<span class="tag">Deactivated</span>'}</td><td>${s.id !== S.session.sid ? `<button class="btn sm" data-act="togglestaff" data-id="${s.id}">${s.active ? "Deactivate" : "Reactivate"}</button>` : '<span class="faint small">You</span>'}</td></tr>`).join("")}</tbody></table></div>`) : ""}
    ${panel("Role permissions", `<div class="tbl-wrap"><table><thead><tr><th>Role</th><th>Access</th></tr></thead><tbody>${ROLES.map(r => `<tr><td><b>${esc(r)}</b></td><td class="small">${esc(PERMS[r].map(p => ({ view: "view census", meds: "medication orders", mar: "document MAR", vitals: "record vitals", notes: "nursing notes", "notes.med": "medication notes", incidents: "incidents", tasks: "all tasks", "tasks.cna": "CNA tasks", "tasks.view": "view tasks", handoff: "handoff", notify: "notifications", orders: "verify orders/labs", params: "edit alert parameters", staff: "manage staff", audit: "audit log", facility: "facility setup", admit: "admit residents", ai: "AI assistant" }[p] || p)).join(" · "))}</td></tr>`).join("")}</tbody></table></div>`)}
    ${panel("Facility configuration", `<div class="tbl-wrap"><table><thead><tr><th>Hall</th><th>Unit</th><th class="num">Capacity</th><th class="num">Census</th></tr></thead><tbody>${halls().map(h => `<tr><td><b>${esc(h.name)}</b></td><td>${esc(h.unit || "")}</td><td class="num mono">${h.capacity}</td><td class="num mono">${residents(h.id).length}</td></tr>`).join("")}</tbody></table></div>`)}
    ${can("audit") ? panel("Audit trail", `<div class="tbl-wrap"><table><thead><tr><th>Time</th><th>User</th><th>Role</th><th>Action</th><th>Record</th></tr></thead><tbody>${S.audit.slice(0, 200).map(a => `<tr><td class="mono small">${fmtDT(a.ts)}</td><td class="small">${esc(a.by)}</td><td class="small">${esc(a.role)}</td><td class="small"><b>${esc(a.action)}</b>${a.detail ? `<div class="faint">${esc(a.detail)}</div>` : ""}</td><td class="small">${esc(a.target)}</td></tr>`).join("") || `<tr><td colspan="5" class="faint">No activity logged yet.</td></tr>`}</tbody></table></div>`, `<span class="faint small">Latest 200 entries</span>`) : ""}
  </div>`;
}

// ======================================================================
// Modals
// ======================================================================
// ======================================================================
// Learn: duties, processes, orientation, knowledge hub
// Starter content = general best practice. DON/ADON/Administrator can edit
// any section; edits live in the "hub" collection and override these defaults.
// ======================================================================
const LEARN_DUTIES = {
  nurse: { title: "RN / LPN Duties", sub: "What a charge nurse does each shift, and how RN and LPN roles differ", sections: [
    ["n-start", "Start of shift", `- Get report from the off-going nurse, resident by resident, and read the Handoff tab
- Count controlled substances with the off-going nurse; both sign the count sheet
- Check Home: urgent flags, overdue tasks, calls still waiting on a provider
- Review and verify new orders against the source order
- First rounds: see every resident, starting with anyone flagged urgent
- Check the med cart, glucometer control, emergency cart and oxygen per schedule (Check-off tab)`],
    ["n-during", "During the shift", `- Pass medications on time, inside the facility's pass window, using the rights of medication administration
- Assess and document any change in condition; notify the provider and the resident's representative
- Complete treatments and wound care as ordered
- Reassess every PRN (usually within 30–60 minutes) and document whether it worked
- Assign and support STNAs; follow up on everything they report to you
- Handle admissions, readmissions, transfers and discharges using the Processes tab
- Update the care plan when something changes: a fall, new orders, repeated refusals
- Respond to falls and incidents and finish the incident report before you leave`],
    ["n-end", "End of shift", `- Finish charting: notes, MAR, treatments, vitals
- Count controlled substances with the oncoming nurse
- Give report from the Handoff tab, close-observation residents first
- Pass on anything pending: labs, unreturned calls, unverified orders`],
    ["n-scope", "RN and LPN: who does what", `- **RN:** completes the initial and comprehensive nursing assessment, writes and revises the nursing care plan, delegates and directs LPN and STNA work, evaluates outcomes
- **LPN:** practices at the direction of an RN or licensed prescriber; collects data and contributes to assessments, carries out the care plan, gives medications and treatments, reports changes to the RN or provider
- **LPN IV therapy (Ohio):** requires IV therapy authorization from the Ohio Board of Nursing, is limited to the tasks Ohio rules allow, and follows a plan of care based on an RN's or prescriber's assessment (OAC Chapter 4723-17)
- Not sure a task is in your scope? Stop and ask the DON or supervisor before you do it`],
  ] },
  stna: { title: "STNA Duties", sub: "Daily care, what to report right away, and what's outside an aide's role", sections: [
    ["s-start", "Start of shift", `- Get report from the nurse and the off-going STNA: who's new, who's on precautions, who needs extra help
- Check your assignment and each resident's care card
- First rounds: call lights in reach, beds low and locked, residents clean, dry and comfortable`],
    ["s-every", "Every shift", `- Help with daily care as care-planned: bathing, dressing, grooming, mouth care, toileting, eating
- Reposition residents on turning schedules at least every 2 hours, or as care-planned
- Take vital signs, weights and intake & output as assigned, and tell the nurse the numbers right away
- Answer call lights quickly; offer the bathroom and a drink on every round
- Transfer safely using the method on the care card: gait belt, assist x1 or x2, mechanical lift with two staff
- Meals: right diet and liquid consistency, set up the tray, help as needed, record how much was eaten
- Keep rooms safe and tidy; report broken equipment`],
    ["s-report", "Tell the nurse right away if you notice", `- A fall, or a resident found on the floor. Don't move them until the nurse checks them
- New confusion or sleepiness, or the resident "just isn't acting right"
- Trouble breathing, chest pain, new pain, or a change in skin color
- Red, open or bleeding skin, new bruises, or a skin tear
- Not eating or drinking, vomiting, little or no urine, or a change in bowel habits
- Any injury you can't explain, or anything that could be abuse or neglect. Report it immediately
- A vital sign or blood sugar outside the resident's usual range`],
    ["s-not", "STNAs do not", `- Give or handle medications, including medicated creams, unless you're a certified medication aide doing a task your role allows
- Assess residents, take orders from a provider, or change a care plan
- Do sterile procedures or insert or remove tubes
- Do any task you haven't been trained and checked off on`],
    ["s-end", "End of shift", `- Chart daily care, intake & output, meals and repositioning
- Tell the oncoming STNA and the nurse anything that was different today`],
  ] },
};
const LEARN_PROCESSES = [
  ["p-admit", "New admission or readmission", "When a resident arrives", [["Admit resident", 'data-act="admit"', "admit"], ["Write admission note", 'data-act="note" data-kind="Admission assessment"', "notes"]], `## Before the resident arrives
- Room ready: bed low, call light working, supplies stocked, name on the door
- Read the hospital packet: discharge summary, orders, med list, code status, last dose times
## First 2 hours
- Welcome the resident and family; show them the call light, bathroom and room
- Vital signs, weight, pain, and a full skin check with a second nurse
- Verify admission orders with the provider, reconcile the med list against the hospital's, and send orders to pharmacy
- Confirm code status and the signed advance directive (Ohio DNR-CC or DNR-CCA form)
- Enter and confirm allergies with the resident or representative
- Screen for fall risk, pressure injury risk and elopement risk
## First 24–48 hours
- RN admission assessment completed
- Baseline care plan in place within 48 hours of admission (federal requirement)
- Notify the attending, dietary, therapy, social services and the MDS coordinator
- Belongings inventory signed by the resident or representative
## First 14 days
- Comprehensive assessment (MDS) completed; comprehensive care plan within 7 days after it`],
  ["p-fall", "Fall", "Resident falls or is found on the floor", [["Report a fall", 'data-act="incident" data-kind="Fall"', "incidents"], ["Record vitals", 'data-act="vitals"', "vitals"]], `## Right away
- Stay with the resident and call for help. Don't lift them until a nurse has checked them
- Look for injury: head strike, pain, deformity, a shortened or turned-out leg, bleeding, new confusion
- Vital signs, plus blood sugar if diabetic; start neuro checks if the fall was unwitnessed or the head was hit
- Suspected injury, or a head strike in a resident on a blood thinner: call the provider now. Emergency: call 911 per code status
- Get the resident up with a mechanical lift or enough staff to do it safely
## Before the end of the shift
- Notify the provider, the resident's representative and the DON or supervisor
- Complete the fall report in Incidents: what happened, findings, vitals, interventions, who you told
- Hold a post-fall huddle: What was the resident trying to do? Footwear, lighting, toileting, new meds?
- Add a new intervention to the care plan
## Follow-up
- Neuro checks per facility protocol (a common schedule: every 15 min x 4, every 30 min x 2, hourly x 4, then every 4 hours for 24–72 hours)
- Post-fall assessment each shift for 72 hours; watch for delayed pain, bruising or confusion`],
  ["p-incident", "Incident report", "Any event that harms or could harm a resident", [["Report incident", 'data-act="incident"', "incidents"]], `## What counts
- Falls, injuries of unknown origin, skin tears, bruises, medication errors, elopement, resident-to-resident altercations, choking, burns, allegations of abuse or neglect
## Steps
- Make the resident safe and give first aid
- Assess and record objective facts: what you saw, heard and measured. No blame, no guessing
- Notify the provider, the resident's representative, and the supervisor or DON
- Complete the report before you leave the shift
- Could it be abuse, neglect, exploitation or an injury of unknown origin? Follow the Abuse reporting process immediately
- Do follow-up assessments and update the care plan
## Writing tips
- Quote the resident when you can ("I slipped getting up")
- Write times, vitals, and exactly who you told and when
- In the medical record, chart the facts and the care given; don't write "incident report completed"`],
  ["p-coc", "Change in condition", "Resident seems different from their usual self", [["Record vitals", 'data-act="vitals"', "vitals"], ["Document change in condition", 'data-act="incident" data-kind="Sudden change in condition"', "incidents"]], `## Notice
- STNAs and family often notice first: "not themselves," eating less, more tired, new confusion, a fall
## Assess
- Vital signs, oxygen, blood sugar, pain, mental status compared with baseline, lungs, skin, intake and output
## Call (SBAR)
- Situation, Background, Assessment, Request. Use the Notify button so the call is tracked
- Emergency signs (unresponsive, severe trouble breathing, chest pain, stroke signs, heavy bleeding): call 911 per code status, then the provider
## Follow through
- Carry out new orders, notify the representative, document, add it to handoff, and reassess as ordered`],
  ["p-transfer", "Hospital transfer", "Resident is sent to the ER or admitted", [], `- Get the provider's order to transfer; call 911 or non-emergency transport
- Send the face sheet (resident page → Face sheet), med list, code status form, recent vitals and the reason for transfer
- Call report to the receiving ER nurse
- Give the resident or representative the bed-hold notice
- Notify the representative and the DON; document the time, condition, and who transported`],
  ["p-mederror", "Medication error", "Wrong drug, dose, time, resident or route — or a missed dose", [["Report medication error", 'data-act="incident" data-kind="Medication error"', "incidents"]], `- Check the resident right away and take vital signs
- Notify the provider and follow their orders; notify the representative and the DON
- Monitor for effects as directed
- Complete a medication error report with the facts only
- Tell the pharmacy. The goal is to fix the system, not to blame`],
  ["p-abuse", "Abuse, neglect or injury of unknown origin", "Any allegation, suspicion or unexplained injury", [["Document incident", 'data-act="incident"', "incidents"]], `- Protect the resident right away; keep any accused staff member away from residents
- Tell the administrator (abuse coordinator) immediately, whatever the shift
- Federal rule: the facility reports to the administrator and the state survey agency (Ohio Department of Health) immediately, and no later than 2 hours when abuse or serious bodily injury is involved, otherwise within 24 hours. Investigation results are due within 5 working days
- Don't investigate on your own or confront anyone; preserve evidence
- Document only the facts you observed and who you told, with times`],
  ["p-refusal", "Resident refuses care or medication", "A resident says no", [], `- Respect the right to refuse. Ask why: pain, fear, taste, timing, a pill too big?
- Re-approach in 15–30 minutes, or have another staff member try
- Explain the risk of refusing in plain words
- Document the refusal, what you tried and what you explained (Med Pass → Not given → Refused)
- Notify the provider if it's repeated or the medication is critical; add an approach to the care plan`],
  ["p-discharge", "Discharge home", "Planned discharge", [["Write discharge note", 'data-act="note" data-kind="Discharge documentation"', "notes"]], `- Confirm the discharge order and date with the provider and social services
- Reconcile medications; teach the resident and family each med, with a written list
- Arrange follow-up appointments, equipment and home health
- Return belongings against the inventory list; give copies of instructions
- Document condition at discharge, education given and who the resident left with`],
  ["p-survey", "State survey arrival", "Surveyors walk in", [], `## First minutes
- Greet the team, ask for identification, and bring them to the administrator or the person in charge
- Notify the administrator, DON and department heads right away, even off-hours
- Post the survey announcement signs in high-visibility areas
- Hand over the census and alphabetical resident list with rooms (Survey Ready → Survey day → Roster CSV), new admissions from the last 30 days, the floor plan and nursing schedules
## Within the hour
- Key personnel list, resident council contact, meal times and dining locations, med pass times, smoking list
- Set up a private work room for the team with secure storage for records
## On the floor
- Keep doing care the way you always do; answer what you're asked, honestly and briefly
- If you don't know, say you'll find out, and follow up
- Don't argue with a surveyor or change a record after the fact; late entries are labeled late entries
- Tell the DON about every concern a surveyor raises so it can be addressed before exit
## Within 4 and 24 hours
- PASRR, dialysis and hospice details, immunization policy, QAPI contact, abuse policy contact
- CMS-671 and CMS-672 within 24 hours`],
];
const LEARN_ORIENT = [
  ["Day 1 — Safety", [["o-fire", "Fire plan: RACE and PASS, exits, extinguishers and pull stations", "h-fire"], ["o-codes", "Emergency codes and how to call one", "h-facts"], ["o-crash", "Where the emergency cart, AED and suction are", "h-facts"], ["o-oxygen", "Oxygen safety and where tanks are stored", null], ["o-elope", "Elopement: who's at risk and the missing-resident procedure", null], ["o-hand", "Hand hygiene and when to wear PPE", "h-isolation"], ["o-ebp", "Enhanced barrier precautions: which residents, which care tasks", "h-ebp"]]],
  ["Resident rights & reporting", [["o-rights", "Resident rights, privacy and dignity", null], ["o-abuse", "Abuse and neglect: what it looks like and how fast to report", "h-abuse"], ["o-hipaa", "Privacy: what you can and can't share, and with whom", null]]],
  ["Clinical must-knows", [["o-codestatus", "Code status: Full Code, DNR-CC, DNR-CCA — and where to find it", "h-code"], ["o-medpass", "Med pass workflow, the rights, and the pass window", "h-rights"], ["o-narc", "Controlled substance counts and sign-out", null], ["o-insulin", "Insulin, sliding scales and the low blood sugar protocol", "h-hypo"], ["o-coc", "Change in condition and SBAR calls", "h-sbar"], ["o-fall", "Fall response and post-fall follow-up", "p-fall"], ["o-skin", "Skin checks and pressure injury prevention", "h-pressure"], ["o-diet", "Diets and liquid consistencies (IDDSI)", "h-iddsi"]]],
  ["Systems & people", [["o-app", "Facet Care: Med Pass, Notes, Check-off and Handoff", null], ["o-afterhours", "How to reach the provider after hours", "h-facts"], ["o-pharmacy", "Ordering from pharmacy and using the emergency med kit", "h-facts"], ["o-lab", "Lab draws and getting results", null], ["o-staffing", "Call-offs, breaks, and who your supervisor is", "h-facts"]]],
];
const HUB_CATS = ["Clinical quick reference", "Medications", "Safety & infection control", "Documentation & communication", "Rules & reporting"];
const LEARN_HUB = [
  ["h-vitals", "Clinical quick reference", "Vital sign ranges for older adults", `- **Blood pressure:** follow the resident's ordered parameters; flag readings outside them
- **Pulse:** 60–100 bpm at rest
- **Breathing:** 12–20 breaths/min
- **Temperature:** older adults often run lower; a temp of 100°F or higher, or 2°F above their usual, can mean infection
- **Oxygen:** usually 92% or higher; residents with COPD often have an ordered goal of 88–92%
- **Blood sugar:** follow the resident's orders and sliding scale; under 70 is low
- Always compare with the resident's own baseline, not just the textbook range`],
  ["h-hypo", "Clinical quick reference", "Low blood sugar (rule of 15)", `- **BG under 70 and the resident can swallow:** give 15 g of fast sugar (4 oz juice or glucose gel), recheck in 15 minutes, repeat until above 70, then give a snack or meal
- **Can't swallow or unresponsive:** glucagon per order, call 911 per code status, then the provider
- **Under 54** is serious low blood sugar even if the resident seems fine
- Notify the provider and document times, readings and treatment`],
  ["h-code", "Clinical quick reference", "Ohio code status: Full Code, DNR-CC, DNR-CCA", `- **Full Code:** all resuscitation, including CPR
- **DNR Comfort Care (DNR-CC):** comfort care only, at all times. No CPR or resuscitation measures
- **DNR Comfort Care–Arrest (DNR-CCA):** full treatment until the heart or breathing stops; then comfort care only, no CPR
- Check the signed form on the chart. The chip on the resident page should match it`],
  ["h-stroke", "Clinical quick reference", "Stroke signs (BE FAST)", `- **B**alance loss, **E**yes (vision change), **F**ace drooping, **A**rm weakness, **S**peech trouble, **T**ime to call 911
- Note the time the resident was last known well`],
  ["h-sepsis", "Clinical quick reference", "Infection and sepsis warning signs", `- New confusion or sleepiness, fever or low temperature, fast heart rate, fast breathing, low blood pressure, low oxygen
- In residents with dementia a UTI often shows up as new confusion, falls or new incontinence. Cloudy or smelly urine alone isn't a sign of UTI
- Call the provider with vital signs, symptoms and intake`],
  ["h-pressure", "Clinical quick reference", "Pressure injury stages", `- **Stage 1:** intact skin, redness that doesn't blanch
- **Stage 2:** partial-thickness loss, shallow open area or blister
- **Stage 3:** full-thickness loss, fat may show
- **Stage 4:** full-thickness loss with bone, tendon or muscle exposed
- **Unstageable:** base covered by slough or eschar
- **Deep tissue injury:** purple or maroon area, or a blood-filled blister
- Prevention: reposition at least every 2 hours, float heels, keep skin clean and dry, nutrition and fluids`],
  ["h-pain", "Clinical quick reference", "Pain scales (0–10 and PAINAD)", `- **0–10 scale** for residents who can rate their pain
- **PAINAD** for residents with dementia: score breathing, vocalization, facial expression, body language and consolability 0–2 each, total 0–10
- Reassess after every PRN and document the result`],
  ["h-rights", "Medications", "Rights of medication administration", `- Right resident (two identifiers), right drug, right dose, right route, right time
- Right documentation, right reason, right response, and the resident's right to refuse
- Don't crush extended-release, enteric-coated or sublingual meds; check the Do Not Crush list
- Never pre-pour or document a dose before it's given`],
  ["h-highalert", "Medications", "High-alert medications in long-term care", `- **Insulin:** check BG first; know the hold parameters and the hypoglycemia protocol
- **Blood thinners (warfarin, apixaban):** watch for bleeding and bruising; a head strike is an emergency call; warfarin needs INR monitoring
- **Opioids:** check sedation and breathing first; watch for constipation and falls
- **Antipsychotics:** extra risk in dementia; document behaviors and side effects
- **Digoxin:** check the apical pulse for a full minute; report nausea, vision changes or slow pulse
- **Blood pressure meds:** check BP and pulse before giving; watch for dizziness and falls`],
  ["h-donotuse", "Documentation & communication", "Do-not-use abbreviations", `- **U** or **IU** → write "unit" or "international unit"
- **Q.D.** / **Q.O.D.** → write "daily" / "every other day"
- **Trailing zero (5.0 mg)** → write 5 mg
- **Missing leading zero (.5 mg)** → write 0.5 mg
- **MS, MSO4, MgSO4** → write morphine sulfate or magnesium sulfate`],
  ["h-sbar", "Documentation & communication", "SBAR call template", `- **S — Situation:** who you are, which resident and room, and what's happening now
- **B — Background:** diagnoses, code status, allergies, relevant meds, what's changed
- **A — Assessment:** vital signs, oxygen, blood sugar, pain, mental status vs baseline, what you see
- **R — Request:** what you need: an evaluation, orders, a transfer, when to call back
- Read back any orders you receive and document the call`],
  ["h-charting", "Documentation & communication", "Charting basics", `- Chart what you saw, heard, measured and did, not opinions
- Write the time of the event, not just the time you charted it; label late entries as late entries
- Never chart for someone else or before the care is done
- Correct errors per policy; never delete or obscure an entry
- If it isn't documented, it wasn't done`],
  ["h-iddsi", "Safety & infection control", "Diet and liquid consistencies (IDDSI)", `- **Drinks:** 0 thin · 1 slightly thick · 2 mildly thick · 3 moderately thick · 4 extremely thick
- **Foods:** 3 liquidized · 4 pureed · 5 minced & moist · 6 soft & bite-sized · 7 regular
- Check the tray against the diet order every time. Wrong consistency is a choking risk`],
  ["h-ebp", "Safety & infection control", "Enhanced barrier precautions", `- **Who:** residents with chronic wounds, indwelling devices (urinary catheter, feeding tube, trach, central line), or an MDRO infection or colonization
- **When:** gown and gloves during high-contact care: dressing, bathing, transfers, hygiene, changing linens or briefs, device care, wound care
- A private room isn't required; follow the sign on the door`],
  ["h-isolation", "Safety & infection control", "Isolation precautions", `- **Contact** (e.g. C. diff, scabies): gown and gloves to enter; soap and water for C. diff
- **Droplet** (e.g. flu): surgical mask within close range
- **Airborne** (e.g. TB, measles): N95 and a negative-pressure room
- Hand hygiene before and after every resident contact`],
  ["h-fire", "Safety & infection control", "Fire: RACE and PASS", `- **RACE:** Rescue, Alarm, Contain (close doors), Extinguish or Evacuate
- **PASS:** Pull the pin, Aim at the base, Squeeze, Sweep
- Know your nearest exits and the meeting point (see Facility quick facts)`],
  ["h-abuse", "Rules & reporting", "Abuse and neglect reporting", `- Types: physical, sexual, verbal, mental, neglect, exploitation, misappropriation of property, involuntary seclusion
- Every staff member must report suspected abuse immediately, on any shift
- The facility reports to the administrator and the state survey agency immediately: no later than 2 hours when abuse or serious bodily injury is involved, otherwise within 24 hours; results of the investigation within 5 working days
- Protect the resident first. Retaliating against someone who reports is prohibited`],
  ["h-careplan", "Rules & reporting", "Care plan timelines", `- **Baseline care plan:** within 48 hours of admission
- **Admission MDS assessment:** completed by day 14
- **Comprehensive care plan:** within 7 days after the comprehensive assessment
- Update the care plan whenever the resident's condition or needs change`],
];
const FACTS = [["afterHours", "After-hours provider line"], ["supervisor", "House supervisor"], ["don", "DON phone"], ["pharmacy", "Pharmacy (24 h)"], ["lab", "Lab"], ["crashCart", "Emergency cart & AED location"], ["eKit", "Emergency med kit location"], ["meetPoint", "Fire evacuation meeting point"], ["codeCall", "How to call a code"]];

const canEditHub = () => S.session && ["Administrator", "DON", "ADON"].includes(S.session.role);
const hubText = (id, def) => { const o = S.hub[id]; return o && typeof o.body === "string" ? o.body : def; };
const hubEdited = id => { const o = S.hub[id]; return o && typeof o.body === "string" ? o : null; };
const editBtn = (id, title) => canEditHub() ? `<button class="btn sm ghost" data-act="hubedit" data-id="${id}" data-title="${esc(title)}">Edit</button>` : "";
const askBtn = (title) => can("ai") ? `<button class="btn sm ghost" data-act="askhub" data-q="${esc(title)}">${I.chat} Ask</button>` : "";
const editedNote = id => { const o = hubEdited(id); return o ? `<span class="tag ok">Facility version · ${esc(o.updatedBy || "")}</span>` : ""; };
function allHubCards() { const custom = Object.entries(S.hub).filter(([id, o]) => o && o.custom && !o.deleted).map(([id, o]) => [id, o.cat || HUB_CATS[0], o.title, o.body]); return [...LEARN_HUB, ...custom]; }
const learnBanner = () => `<div class="ai-box" style="background:var(--attn-soft);border-color:var(--attn-soft)"><div class="small"><b style="color:var(--attn)">Starter content.</b> Written as general best practice for an Ohio skilled nursing facility. ${canEditHub() ? "Review each section and tap Edit to replace it with your facility's policy." : "Your DON is reviewing it against facility policy."} When this and facility policy differ, follow facility policy.</div></div>`;

function dutiesView(kind) {
  const d = LEARN_DUTIES[kind];
  return `<div class="page"><div class="page-head"><div><h1>${esc(d.title)}</h1><div class="sub">${esc(d.sub)}</div></div><div class="actions"><a class="btn" href="#${kind === "nurse" ? "duties-stna" : "duties-nurse"}">${kind === "nurse" ? "STNA duties" : "RN / LPN duties"}</a><a class="btn" href="#processes">Processes</a></div></div>
    ${learnBanner()}
    <div class="grid g2">${d.sections.map(([id, title, body]) => panel(esc(title), `<div class="panel-b learn-md">${md(hubText(id, body))}</div>`, `${editedNote(id)}${askBtn(d.title + ": " + title)}${editBtn(id, title)}`)).join("")}</div></div>`;
}
function stepsHTML(pid, text) { let n = 0; const done = S.steps[pid] || {};
  return text.split("\n").map(l => { l = l.trim(); if (!l) return "";
    if (l.startsWith("## ")) return `<div class="label" style="margin:14px 0 4px">${esc(l.slice(3))}</div>`;
    if (l.startsWith("- ")) { const k = n++; const on = !!done[k]; return `<div class="step ${on ? "done" : ""}"><button class="checkbtn ${on ? "on" : ""}" data-act="step" data-p="${pid}" data-k="${k}" aria-pressed="${on}" aria-label="Mark step done">${on ? I.tick : ""}</button><div class="ct">${md(l.slice(2)).replace(/^<p>|<\/p>$/g, "")}</div></div>`; }
    return `<p class="small">${md(l).replace(/^<p>|<\/p>$/g, "")}</p>`; }).join(""); }
function processesView() {
  const open = S.procOpen || "p-admit"; const p = LEARN_PROCESSES.find(x => x[0] === open) || LEARN_PROCESSES[0];
  const [id, title, when, actions, body] = p; const text = hubText(id, body);
  const total = (text.match(/^\s*- /gm) || []).length; const done = Object.values(S.steps[id] || {}).filter(Boolean).length;
  return `<div class="page"><div class="page-head"><div><h1>Processes</h1><div class="sub">Step-by-step: what to do, in what order, and where to document it</div></div></div>
    ${learnBanner()}
    <div class="grid" style="grid-template-columns:minmax(0,280px) minmax(0,1fr);align-items:start" id="proc-grid">
      <nav class="panel" aria-label="Processes" style="padding:6px">${LEARN_PROCESSES.map(([pid, t, w]) => `<button class="proc-link" data-act="proc" data-id="${pid}" aria-current="${pid === id}"><b>${esc(t)}</b><span class="faint tiny">${esc(w)}</span></button>`).join("")}</nav>
      <section class="panel"><div class="panel-h"><div><h2 style="font-size:1.25rem">${esc(title)}</h2><div class="faint small">${esc(when)}</div></div><div class="r">${editedNote(id)}${askBtn("Process: " + title)}${editBtn(id, title)}</div></div>
        ${actions.filter(a => can(a[2]) || (a[2] === "notes" && noteKindsAllowed().length)).length ? `<div class="panel-b" style="display:flex;gap:8px;flex-wrap:wrap;padding-bottom:4px">${actions.filter(a => can(a[2]) || (a[2] === "notes" && noteKindsAllowed().length)).map(([l, attrs], i) => `<button class="btn ${i ? "" : "pri"}" ${attrs}>${esc(l)}</button>`).join("")}</div>` : ""}
        <div class="panel-b"><div class="progress small muted" style="margin:6px 0 4px"><span>${done} of ${total} steps</span><div class="bar"><i style="width:${total ? Math.round(done / total * 100) : 0}%"></i></div>${done ? `<button class="btn sm ghost" data-act="stepreset" data-p="${id}">Clear</button>` : ""}</div>${stepsHTML(id, text)}
        <p class="hint" style="margin-top:14px">Step checkmarks are a personal walk-through aid and clear when you reload. Document the actual care in Notes, Incidents or the MAR.</p></div></section>
    </div></div>`;
}
function orientationView() {
  const me = S.orient[S.session.sid] || { items: {} }; const items = me.items || {};
  const all = LEARN_ORIENT.flatMap(g => g[1]); const done = all.filter(x => items[x[0]]).length; const pct = Math.round(done / all.length * 100);
  const team = canEditHub() ? Object.values(S.staff).filter(s => s.active && s.role !== "Administrator").map(s => { const it = (S.orient[s.id] || {}).items || {}; const n = all.filter(x => it[x[0]]).length; return { s, n }; }).sort((a, b) => a.n - b.n) : [];
  const linkFor = ref => !ref ? "" : ref === "h-facts" ? `<a class="btn sm ghost" href="#hub" data-act="hubjump" data-id="facts">Facts</a>` : ref.startsWith("p-") ? `<a class="btn sm ghost" href="#processes" data-act="proc" data-id="${ref}">Process</a>` : `<a class="btn sm ghost" href="#hub" data-act="hubjump" data-id="${ref}">Read</a>`;
  return `<div class="page"><div class="page-head"><div><h1>New nurse orientation</h1><div class="sub">The must-knows for your first weeks. Check each one off once you've reviewed it with your preceptor.</div></div></div>
    <section class="panel"><div class="panel-h" style="padding-block:16px"><div class="ring" style="--p:${pct}"><span>${pct}%</span></div><div><h2>${done} of ${all.length} reviewed</h2><div class="muted small">Your progress is saved to your staff account${canEditHub() ? " and visible to nursing leadership" : " and visible to the DON"}.</div></div></div></section>
    ${factsPanel()}
    <div class="grid g2">${LEARN_ORIENT.map(([g, list]) => panel(esc(g), `<ul class="checks">${list.map(([id, t, ref]) => { const it = items[id]; return `<li class="${it ? "done" : ""}"><button class="checkbtn ${it ? "on" : ""}" data-act="orient" data-id="${id}" aria-pressed="${!!it}" aria-label="${esc(t)}">${it ? I.tick : ""}</button><div class="grow"><div class="ct">${esc(t)}</div>${it ? `<div class="faint tiny">Reviewed ${fmtD(todayKey(it.ts))}</div>` : ""}</div>${linkFor(ref)}</li>`; }).join("")}</ul>`)).join("")}</div>
    ${team.length ? panel("Team orientation progress", `<div class="tbl-wrap"><table><thead><tr><th>Staff</th><th>Role</th><th>Progress</th></tr></thead><tbody>${team.map(({ s, n }) => `<tr><td><b>${esc(s.name)}</b></td><td class="small">${esc(s.role)}</td><td><div class="progress small"><div class="bar"><i style="width:${Math.round(n / all.length * 100)}%"></i></div><span class="mono">${n}/${all.length}</span></div></td></tr>`).join("")}</tbody></table></div>`) : ""}
  </div>`;
}
function factsPanel() { const f = S.hub.facts || {};
  return panel("Facility quick facts", `<div class="panel-b"><div class="kv">${FACTS.map(([k, l]) => `<div><span class="label">${esc(l)}</span><b class="${f[k] ? "" : "faint"}">${esc(f[k] || "Not set yet — ask your DON")}</b></div>`).join("")}</div></div>`, canEditHub() ? `<button class="btn sm" data-act="factsedit">Edit facts</button>` : "", "") .replace('<section class="panel ', '<section id="hub-facts" class="panel '); }
function hubView() {
  const q = (($("#hub-q") || {}).value || "").trim().toLowerCase(); const cat = S.hubCat || "all";
  const cards = allHubCards().map(([id, c, t, b]) => ({ id, c, t: (S.hub[id] && S.hub[id].title) || t, b: hubText(id, b) }));
  const extra = q ? [...Object.entries(LEARN_DUTIES).flatMap(([k, d]) => d.sections.map(([id, t, b]) => ({ id, t: d.title + " — " + t, b: hubText(id, b), href: "#duties-" + k }))), ...LEARN_PROCESSES.map(([id, t, w, a, b]) => ({ id, t: "Process — " + t, b: hubText(id, b), href: "#processes", proc: id }))].filter(x => (x.t + " " + x.b).toLowerCase().includes(q)) : [];
  const shown = cards.filter(x => (cat === "all" || x.c === cat) && (!q || (x.t + " " + x.b).toLowerCase().includes(q)));
  const openId = S.hubOpen;
  return `<div class="page"><div class="page-head"><div><h1>Knowledge Hub</h1><div class="sub">Quick references for the floor: ranges, protocols, scales and rules</div></div>
      <div class="actions">${canEditHub() ? `<button class="btn" data-act="hubnew">${I.plus} Add a card</button>` : ""}${can("ai") ? `<a class="btn pri" href="#ask">${I.chat} Ask AI</a>` : ""}</div></div>
    <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center"><input type="search" id="hub-q" placeholder="Search everything: e.g. fall, insulin, DNR" style="max-width:360px" data-live="1">
      <div class="seg" role="group" aria-label="Category">${[["all", "All"], ...HUB_CATS.map(c => [c, c])].map(([k, l]) => `<button aria-pressed="${cat === k}" data-act="hubcat" data-c="${esc(k)}">${esc(l)}</button>`).join("")}</div></div>
    ${!q && cat === "all" ? factsPanel() : ""}
    ${extra.length ? panel("Also in duties and processes", listOr(extra.map(x => `<li><div class="grow"><a href="${x.href}" ${x.proc ? `data-act="proc" data-id="${x.proc}"` : ""} style="font-weight:700">${esc(x.t)}</a><div class="small muted">${esc(x.b.replace(/[#*-]/g, " ").slice(0, 140))}…</div></div></li>`), "")) : ""}
    <div class="hub-cards">${shown.map(x => `<details class="more hub-card" id="hc-${x.id}" ${S.open["hc-" + x.id] || openId === x.id || q ? "open" : ""}><summary><span class="tag">${esc(x.c)}</span> ${esc(x.t)}</summary><div class="panel-b learn-md">${md(x.b)}<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">${editedNote(x.id)}${askBtn(x.t)}${editBtn(x.id, x.t)}${canEditHub() && S.hub[x.id] && S.hub[x.id].custom ? `<button class="btn sm ghost" data-act="hubdel" data-id="${x.id}">Remove</button>` : ""}</div></div></details>`).join("") || `<div class="empty">Nothing matches “${esc(q)}”. ${can("ai") ? "Try Ask AI." : ""}</div>`}</div>
  </div>`;
}
function hubEditModal(id, title) {
  const def = [...Object.values(LEARN_DUTIES).flatMap(d => d.sections), ...LEARN_PROCESSES.map(p => [p[0], p[1], p[4]]), ...LEARN_HUB.map(h => [h[0], h[2], h[3]])].find(x => x[0] === id);
  const cur = hubText(id, def ? def[2] : (S.hub[id] || {}).body || "");
  const custom = S.hub[id] && S.hub[id].custom;
  openModal("Edit: " + title, `<form class="form" data-form="hubedit" id="hef" data-id="${id}">${custom ? `<label class="field"><span>Title</span><input type="text" id="he-title" value="${esc(S.hub[id].title)}"></label>` : ""}
    <label class="field"><span>Content</span><textarea id="he-body" style="min-height:320px;font-family:var(--f-mono);font-size:.88rem">${esc(cur)}</textarea></label>
    <div class="hint">Start a line with "- " for a bullet or step, "## " for a heading, and wrap words in **double stars** for bold. Saved changes show to all staff and are logged.</div>
    ${def && hubEdited(id) ? `<label class="check"><input type="checkbox" id="he-reset"> Restore the original starter content</label>` : ""}</form>`, `<button class="btn" data-act="close">Cancel</button><button class="btn pri" type="submit" form="hef">Save for all staff</button>`, true);
}

// ======================================================================
// Note templates — copy/paste starters with [bracketed] blanks.
// Defaults live here; edits and new templates live in the "templates"
// collection. DON/ADON/Administrator edit facility templates; any nurse can
// save their own version.
// ======================================================================
const TPL_CATS = ["Routine & assessment", "Change in condition", "Falls & incidents", "Pain", "Skin & wounds", "Medications", "Behavior & refusals", "Admission, transfer & discharge", "Communication"];
const TPL = [
  ["t-routine", "Routine & assessment", "Routine shift note", "Routine nursing note", `Resident [alert / lethargic], oriented x[ ], [at / not at] cognitive baseline. VS: BP [ ]/[ ], HR [ ], RR [ ], T [ ]°F, SpO₂ [ ]% on [room air / ___ L O₂ via NC].
Respiratory: lungs [clear / diminished / crackles / wheezes] [bilaterally / location]; respirations [even and unlabored / labored]; no cough noted [or describe].
Cardiac: [regular / irregular] rate; edema [none / +_ to location].
GI/GU: abdomen [soft, non-tender]; last BM [date]; voiding [continent / incontinent / via catheter], urine [clear yellow / describe].
Skin: [intact / see skin assessment]. Pain: [ ]/10 [location]; [denies pain].
Intake: ate [ ]% of meals; fluids encouraged.
Mobility: [ambulates with walker / transfers with assist x1 / bed-bound]; fall precautions in place: bed low, call light in reach, non-skid footwear.
Medications given as ordered. Will continue to monitor.`],
  ["t-h2t", "Routine & assessment", "Head-to-toe assessment", "Head-to-toe assessment", `Neuro: [alert / lethargic], oriented x[ ]; speech [clear / slurred]; follows commands [yes / no]; pupils [PERRLA]; grips [equal / unequal]; moves all extremities [yes / describe].
HEENT: [no drainage / describe]; dentures [upper / lower / none]; hearing aids [yes / no]; glasses [yes / no].
Respiratory: RR [ ], SpO₂ [ ]% on [RA / O₂]; lung sounds [ ]; cough [none / productive / non-productive].
Cardiac: HR [ ] [regular / irregular]; BP [ ]/[ ]; peripheral pulses [present / weak]; edema [ ]; cap refill [< 3 sec].
GI: abdomen [soft / distended / firm], bowel sounds [present x4]; last BM [date]; diet [ ], intake [ ]%.
GU: [continent / incontinent / catheter]; urine [color, clarity]; [no] complaints of burning or frequency.
Skin: [warm, dry, intact / see wound documentation]; Braden [ ].
Musculoskeletal: ROM [full / limited — describe]; gait [steady / unsteady]; assistive device [ ].
Pain: [ ]/10 [location, character].
Psychosocial: mood [ ]; behaviors [none / describe].
Safety: fall risk [ ]; precautions in place.`],
  ["t-resp", "Routine & assessment", "Focus: respiratory", "Focus assessment", `Focused respiratory assessment completed due to [reason]. RR [ ], SpO₂ [ ]% on [RA / ___ L O₂], HR [ ], T [ ]°F.
Lung sounds [clear / diminished / crackles / wheezes / rhonchi] in [location]. Respirations [even / labored], [no / mild / moderate] accessory muscle use. Cough [none / productive of ___ sputum].
Resident [denies / reports] shortness of breath. Positioned with HOB elevated [ ]°. [Nebulizer given per order / O₂ applied per order].
[Provider notified at ___ / No provider notification needed]. Will continue to monitor respiratory status every [ ].`],
  ["t-coc", "Change in condition", "Change in condition (SBAR)", "Change in condition", `S: At [time], resident noted with [describe change: new confusion, decreased intake, SOB, etc.].
B: [Diagnoses]. Code status [ ]. Baseline: [usual mental status / mobility / intake]. Allergies: [ ].
A: VS: BP [ ]/[ ], HR [ ], RR [ ], T [ ]°F, SpO₂ [ ]% on [ ], BG [ ]. Findings: [assessment findings]. Pain [ ]/10.
R: [Provider name] notified at [time] via [phone / fax]; orders received: [orders / none]. Representative [name] notified at [time].
Interventions: [what was done]. Resident [response]. Will monitor [frequency] and report changes. Change added to shift report.`],
  ["t-fever", "Change in condition", "Elevated temperature", "Change in condition", `At [time] resident's temperature [ ]°F [route]. Other VS: BP [ ]/[ ], HR [ ], RR [ ], SpO₂ [ ]%.
Associated symptoms: [none / chills / cough / urinary changes / new confusion / decreased intake].
[Acetaminophen ___ mg PO given per PRN order at ___]. Fluids encouraged; [ ] mL taken.
[Provider] notified at [time]; orders: [ ]. Representative notified [yes / no — reason].
Will recheck temperature at [time] and monitor for further changes.`],
  ["t-bp", "Change in condition", "Blood pressure out of range", "Change in condition", `At [time] BP [ ]/[ ] [arm, position], rechecked after [ ] minutes: [ ]/[ ]. HR [ ].
Resident [asymptomatic / reports headache, dizziness, vision changes, chest pain].
[Scheduled ___ held per hold parameter / given as ordered].
[Provider] notified at [time]; orders: [ ]. Will recheck BP at [time].`],
  ["t-hypo", "Change in condition", "Low blood sugar event", "Change in condition", `At [time] resident's BG [ ] mg/dL. Resident was [alert and able to swallow / drowsy / unresponsive]. Symptoms: [shaky, diaphoretic, confused / none].
Given [4 oz juice / 15 g glucose gel / glucagon ___ mg per order] at [time]. BG rechecked at [time]: [ ]. [Repeated treatment at ___].
Resident then given [snack / meal]. Mealtime insulin [held / given per provider].
[Provider] notified at [time]; orders: [ ]. Representative notified at [time]. Will monitor BG per order.`],
  ["t-fall-w", "Falls & incidents", "Fall — witnessed", "Fall documentation", `At [time] staff witnessed resident [slide / lowered to floor / fall] in [location] while [activity]. [Did / did not] strike head.
Assessment: [no visible injury / describe]; ROM [at baseline / limited — location]; pain [ ]/10; mental status [at baseline / changed].
VS: BP [ ]/[ ], HR [ ], RR [ ], T [ ]°F, SpO₂ [ ]%[, BG ___].
Resident assisted to [bed / chair] with [mechanical lift / assist x2].
Provider [name] notified at [time]: [orders]. Representative [name] notified at [time]. DON / supervisor notified at [time].
Intervention added: [ ]. Incident report completed per policy. Will monitor every shift x 72 hours.`],
  ["t-fall-u", "Falls & incidents", "Fall — unwitnessed", "Fall documentation", `At [time] resident found [sitting / lying] on the floor in [location]. Resident states "[quote]" / unable to state what happened.
Head strike [unknown / suspected / denied]. Neuro checks initiated per protocol. Anticoagulant: [yes / no].
Assessment: [injuries or none]; ROM [ ]; pain [ ]/10; mental status [ ].
VS: BP [ ]/[ ], HR [ ], RR [ ], T [ ]°F, SpO₂ [ ]%[, BG ___]. Pupils [PERRLA].
Resident returned to [bed / chair] with [assist x2 / mechanical lift].
Provider [name] notified at [time]: [orders]. Representative notified at [time]. DON / supervisor notified at [time].
Environment: [footwear, lighting, call light in reach, bed height]. New intervention: [ ]. Will continue neuro checks and post-fall monitoring x 72 hours.`],
  ["t-postfall", "Falls & incidents", "Post-fall follow-up", "Fall documentation", `Post-fall follow-up, shift [ ] of 72 hours, fall on [date].
Resident [denies / reports] pain: [ ]/10 [location]. [No new bruising / bruise noted to ___ measuring ___]. ROM [at baseline].
Mental status [at baseline / changed]. VS: BP [ ]/[ ], HR [ ], RR [ ], SpO₂ [ ]%. Neuro checks [within normal limits / completed per protocol].
Interventions in place: [ ]. [No further falls this shift]. Will continue monitoring.`],
  ["t-skintear", "Skin & wounds", "Skin tear", "Skin assessment", `At [time] skin tear noted to [location], measuring [ ] cm x [ ] cm, [flap present / no flap]. Cause: [known — describe / unknown].
Area cleansed with [normal saline], [flap approximated], [steri-strips / non-adherent dressing] applied.
Provider notified at [time]; treatment order: [ ]. Representative notified at [time].
[If unknown cause: reported to supervisor per abuse policy.] Will monitor every shift.`],
  ["t-skin", "Skin & wounds", "Weekly skin assessment", "Skin assessment", `Weekly skin assessment completed. Skin [warm, dry, intact / see findings].
Findings: [no new areas / location, size L x W x D cm, appearance, drainage].
Pressure points checked: sacrum, coccyx, hips, heels, elbows, ears — [intact / describe].
Braden score [ ]. Prevention in place: [turning schedule, pressure-redistribution mattress, heel protectors, barrier cream].`],
  ["t-wound", "Skin & wounds", "Wound care performed", "Wound documentation", `Wound care to [location] performed per order. Wound type [pressure injury stage ___ / venous / arterial / surgical / diabetic].
Measures [ ] x [ ] x [ ] cm. Wound bed [ ]% granulation, [ ]% slough, [ ]% eschar. Drainage [none / scant / moderate] [serous / serosanguineous / purulent]. Odor [none / present]. Periwound [intact / macerated / red].
Cleansed with [ ]; applied [ ]; covered with [ ]. Resident tolerated [well / with pain ___/10, premedicated with ___].
[No signs of infection / provider notified of ___].`],
  ["t-pain", "Pain", "Pain assessment", "Pain assessment", `Pain assessment: resident reports pain [ ]/10 [or PAINAD ___/10] to [location], described as [aching / sharp / burning]. Onset [ ], aggravated by [ ], relieved by [ ].
Non-drug interventions: [repositioning, warm/cold pack, rest, distraction].
[PRN ___ given at ___ per order / scheduled analgesic given].
Will reassess within [30–60] minutes.`],
  ["t-prn", "Pain", "PRN effectiveness", "PRN effectiveness", `[Medication, dose, route] given at [time] for [reason, pain ___/10].
Reassessed at [time]: resident reports pain [ ]/10 [or describe effect for non-pain PRN]. PRN [effective / partially effective / not effective].
[Provider notified of ineffective PRN at ___ / no further action needed].`],
  ["t-refuse-med", "Medications", "Medication refusal", "Resident refusal", `At [time] resident refused [medication, dose]. Reason given: "[quote]" / [reason].
Education provided on purpose and risk of refusing. Re-approached at [time] [by another staff member]: [accepted / refused again].
[Provider notified at ___ / will notify if refusal continues]. Documented on MAR.`],
  ["t-held", "Medications", "Medication held (hold parameter)", "Medication-related note", `[Medication, dose] held at [time] per order parameters: [BP ___ / HR ___ / BG ___].
Resident [asymptomatic / describe symptoms]. [Provider notified at ___; orders: ___ / per standing order, provider to be notified per facility policy].
Will recheck [vital] at [time].`],
  ["t-na", "Medications", "Medication not available", "Medication-related note", `[Medication, dose] scheduled at [time] not available. Pharmacy contacted at [time]; expected delivery [ ]. [Emergency kit checked — available / not available].
Provider notified at [time]; orders: [ ]. Will administer when received per order.`],
  ["t-mederr", "Medications", "Medication error", "Medication-related note", `At [time], [describe objectively: e.g. ___ mg given instead of ___ mg].
Resident assessed: VS BP [ ]/[ ], HR [ ], RR [ ], SpO₂ [ ]%; [no adverse effects noted / describe].
Provider [name] notified at [time]; orders: [monitoring ___]. Representative notified at [time]. DON notified at [time].
Will monitor per orders. Medication error report completed per policy.`],
  ["t-behavior", "Behavior & refusals", "Behavior episode", "Behavior documentation", `At [time] resident [describe behavior objectively: e.g. yelling, striking at staff, exit-seeking] in [location]. Possible trigger: [noise, pain, toileting, unfamiliar staff].
Interventions: [redirected, offered snack/toileting, reduced stimulation, 1:1, music]. Effect: [calmed within ___ minutes / continued].
Other residents [safe / separated]. [Provider notified at ___ / care plan approach followed]. Will continue to monitor.`],
  ["t-refuse-care", "Behavior & refusals", "Refusal of care", "Resident refusal", `At [time] resident refused [shower / ADL care / treatment / assessment]. Reason: "[quote]".
Explained [benefit and risk]. Re-approached at [time] by [staff]: [accepted / refused]. Alternative offered: [ ].
Resident's right to refuse respected. [Provider / representative notified] if repeated. Care plan approach: [ ].`],
  ["t-admit", "Admission, transfer & discharge", "Admission note", "Admission assessment", `Resident admitted at [time] from [hospital / home] via [transport], accompanied by [ ]. Admitting diagnosis: [ ].
Alert, oriented x[ ]. VS: BP [ ]/[ ], HR [ ], RR [ ], T [ ]°F, SpO₂ [ ]% on [ ]. Weight [ ] lb. Pain [ ]/10.
Code status: [ ], form [on chart / to be obtained]. Allergies: [ ].
Skin assessment with [second nurse]: [intact / findings]. Mobility: [ ]. Diet: [ ].
Admission orders verified with [provider] at [time]; medications reconciled and sent to pharmacy.
Oriented to room, call light and facility. Representative [name] informed. Belongings inventory completed.`],
  ["t-transfer", "Admission, transfer & discharge", "Hospital transfer", "Discharge documentation", `At [time] resident transferred to [hospital] via [EMS / non-emergency transport] for [reason] per order from [provider].
Condition at transfer: [VS BP ___/___, HR ___, RR ___, SpO₂ ___%, mental status].
Sent: face sheet, med list, code status form, recent vitals, [ ]. Report called to [ER nurse name] at [time].
Representative [name] notified at [time]. Bed-hold notice given to [ ]. DON notified.`],
  ["t-return", "Admission, transfer & discharge", "Return from hospital", "Admission assessment", `Resident returned from [hospital] at [time] via [transport]. Hospital diagnosis: [ ].
VS: BP [ ]/[ ], HR [ ], RR [ ], T [ ]°F, SpO₂ [ ]%. Mental status [at / not at] baseline. Skin assessment: [ ].
New orders reviewed and verified with [provider] at [time]; medications reconciled. [Changes: ___].
Representative notified. Care plan updated.`],
  ["t-discharge", "Admission, transfer & discharge", "Discharge home", "Discharge documentation", `Resident discharged at [time] to [home / assisted living / other] with [family member / transport].
Condition: [ ]. VS: BP [ ]/[ ], HR [ ], RR [ ], T [ ]°F, SpO₂ [ ]%.
Discharge instructions and medication list reviewed with [resident / representative]; verbalized understanding. Follow-up appointments: [ ]. Home health / equipment: [ ].
Belongings returned per inventory. [Medications sent / prescriptions given].`],
  ["t-md", "Communication", "Provider notification", "Provider notification", `[Provider name] notified at [time] via [phone / fax / in person] regarding [reason].
Information given: [VS, findings, relevant history].
Response / orders received: [orders / no new orders]. Orders read back and verified. [Representative notified at ___].`],
  ["t-family", "Communication", "Family notification", "Family notification", `[Name, relationship] notified at [time] via [phone / in person] regarding [reason / change / incident / new order].
[Questions answered / will follow up on ___]. [Voicemail left at ___ requesting call back].`],
  ["t-to", "Communication", "Telephone order received", "Provider notification", `Telephone order received from [provider] at [time]: [order exactly as given]. Order read back and confirmed. Sent to pharmacy at [time]. [Representative notified of change].`],
  ["t-late", "Communication", "Late entry", "Routine nursing note", `Late entry for [date, time of care]: [describe care or observation].`],
];
const canEditTplFacility = () => S.session && ["Administrator", "DON", "ADON"].includes(S.session.role);
function allTemplates() {
  const out = TPL.filter(t => !(S.tpl[t[0]] && S.tpl[t[0]].deleted)).map(([id, cat, title, kind, body]) => { const o = S.tpl[id] || {}; return { id, cat: o.cat || cat, title: o.title || title, kind: o.kind || kind, body: typeof o.body === "string" ? o.body : body, edited: typeof o.body === "string" ? o : null, def: true }; });
  for (const [id, o] of Object.entries(S.tpl)) if (o && o.custom && !o.deleted && (!o.owner || o.shared || o.owner === S.session.sid || canEditTplFacility())) out.push({ id, cat: o.cat, title: o.title, kind: o.kind, body: o.body, custom: true, owner: o.owner, ownerName: o.ownerName, shared: o.shared });
  return out;
}
const canEditTpl = t => canEditTplFacility() || (t.custom && t.owner === S.session.sid);
function templatesView() {
  const q = (($("#tpl-q") || {}).value || "").trim().toLowerCase(); const cat = S.tplCat || "all";
  const list = allTemplates().filter(t => (cat === "all" || (cat === "mine" ? t.owner === S.session.sid : t.cat === cat)) && (!q || (t.title + " " + t.body + " " + t.cat).toLowerCase().includes(q)));
  const canUse = noteKindsAllowed().length;
  return `<div class="page"><div class="page-head"><div><h1>Note Templates</h1><div class="sub">Ready-made notes. Copy and paste, or start a charted note from one, then fill in the [brackets]</div></div>
    <div class="actions">${canUse ? `<button class="btn pri" data-act="tplnew">${I.plus} New template</button>` : ""}<a class="btn" href="#docs">${I.doc} Notes</a></div></div>
    <div class="ai-box" style="background:var(--surface-2);border-color:var(--line)"><div class="small"><b>How to use:</b> every [bracket] is a blank to fill in or delete. Only chart what you actually assessed and did. Notes saved in the app won't save while [brackets] remain. ${canEditTplFacility() ? "As nursing leadership you can edit any template for the whole facility." : "Tap Make my version to save your own copy; leadership updates the facility versions."}</div></div>
    <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center"><input type="search" id="tpl-q" placeholder="Search templates: fall, refusal, fever…" style="max-width:340px" data-live="1">
      <div class="seg" role="group" aria-label="Category">${[["all", "All"], ...TPL_CATS.map(c => [c, c]), ["mine", "Mine"]].map(([k, l]) => `<button aria-pressed="${cat === k}" data-act="tplcat" data-c="${esc(k)}">${esc(l)}</button>`).join("")}</div></div>
    <div class="hub-cards">${list.map(t => `<details class="more hub-card" id="tp-${t.id}" ${S.open["tp-" + t.id] || q ? "open" : ""}><summary><span class="tag">${esc(t.cat)}</span> ${esc(t.title)}${t.custom ? ` <span class="tag ai">${t.owner === S.session.sid ? "Mine" : esc(t.ownerName || "Staff")}</span>` : ""}${t.edited ? ' <span class="tag ok">Updated</span>' : ""}</summary>
      <div class="panel-b"><pre class="tpl-body" id="tb-${t.id}">${esc(t.body)}</pre>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px;align-items:center"><button class="btn sm pri" data-act="tplcopy" data-id="${t.id}">Copy</button>${canUse ? `<button class="btn sm" data-act="tpluse" data-id="${t.id}">${I.doc} Use in a note</button>` : ""}${canUse ? `<button class="btn sm ghost" data-act="tpldup" data-id="${t.id}">Make my version</button>` : ""}${canEditTpl(t) ? `<button class="btn sm ghost" data-act="tpledit" data-id="${t.id}">Edit</button>` : ""}${canEditTpl(t) && (t.custom || canEditTplFacility()) ? `<button class="btn sm ghost" data-act="tpldel" data-id="${t.id}">${t.custom ? "Delete" : "Hide"}</button>` : ""}
      <span class="faint tiny" style="margin-left:auto">${t.edited ? `Updated by ${esc(t.edited.updatedBy || "")} ${fmtD(todayKey(t.edited.updatedAt || Date.now()))}` : t.custom ? `Saved by ${esc(t.ownerName || "")}` : "Starter template"}</span></div></div></details>`).join("") || `<div class="empty">No templates match.</div>`}</div>
    ${canEditTplFacility() && TPL.some(t => S.tpl[t[0]] && S.tpl[t[0]].deleted) ? `<div><button class="btn sm ghost" data-act="tplunhide">Show hidden starter templates again</button></div>` : ""}
  </div>`;
}
function tplEditModal(t, dup) {
  const title = dup ? "Make my version" : t ? "Edit template" : "New template";
  openModal(title, `<form class="form" data-form="tplsave" id="tsf" data-id="${t && !dup ? t.id : ""}" data-dup="${dup ? 1 : 0}">
    <div class="fgrid"><label class="field"><span>Title</span><input type="text" id="ts-title" required value="${esc(t ? (dup ? t.title + " (my version)" : t.title) : "")}"></label>
    <label class="field"><span>Category</span><select id="ts-cat">${TPL_CATS.map(c => `<option ${t && t.cat === c ? "selected" : ""}>${esc(c)}</option>`).join("")}</select></label>
    <label class="field"><span>Note type when charted</span><select id="ts-kind">${NOTE_KINDS.map(k => `<option ${t && t.kind === k ? "selected" : ""}>${esc(k)}</option>`).join("")}</select></label></div>
    <label class="field"><span>Template text</span><textarea id="ts-body" style="min-height:300px;font-family:var(--f-mono);font-size:.88rem" required>${esc(t ? t.body : "")}</textarea></label>
    <div class="hint">Put [square brackets] around anything the nurse should fill in.</div>
    ${!canEditTplFacility() || dup || !t || t.custom ? `<label class="check"><input type="checkbox" id="ts-share" ${t && t.shared ? "checked" : ""}> Share with all staff</label>` : ""}
    ${t && t.edited && !dup ? `<label class="check"><input type="checkbox" id="ts-reset"> Restore the original starter template</label>` : ""}</form>`, `<button class="btn" data-act="close">Cancel</button><button class="btn pri" type="submit" form="tsf">Save template</button>`, true);
}
async function copyText(text, preEl) {
  try { await navigator.clipboard.writeText(text); toast("Copied — paste it into your note"); }
  catch { if (preEl) { const r = document.createRange(); r.selectNodeContents(preEl); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); } toast("Text selected — press Ctrl+C or long-press Copy"); }
}

// ======================================================================
// Survey Ready — continuous compliance checks mapped to CMS F-tags,
// daily rounds, med pass observation (F759), and survey-day binder.
// The rules flag records a surveyor is likely to question; they don't
// replace the facility's QAPI program or legal/regulatory review.
// ======================================================================
const SURV_AREAS = [
  ["notify", "Notification of changes", "F580", "Provider and representative told promptly about falls, injuries, significant changes and new treatments"],
  ["falls", "Accidents & falls", "F689", "Falls followed up, interventions added, supervision matches risk"],
  ["careplan", "Care plans", "F655 · F656 · F657", "Baseline plan in 48 h; plan revised when the resident's condition changes"],
  ["skin", "Pressure injury & wound care", "F686 · F684", "Weekly skin and wound documentation; treatments done as ordered"],
  ["meds", "Pharmacy & medication records", "F755 · F760 · F842", "Every dose documented; no allergy conflicts, expired orders or unverified orders"],
  ["psych", "Psychotropics & unnecessary drugs", "F757 · F758", "PRN psychotropics limited to 14 days; dose-reduction reviews; no duplicate therapy"],
  ["abuse", "Abuse reporting & investigation", "F609 · F610", "Allegations and injuries of unknown origin reported within 2 h / 24 h; investigations closed"],
  ["pain", "Pain management", "F697", "PRN effectiveness reassessed and documented"],
  ["labs", "Lab results & orders", "F773 · F755", "Labs followed up; new orders verified"],
  ["medpass", "Med pass error rate", "F759 · F761", "Observed error rate under 5%; carts and med rooms audited"],
  ["infection", "Infection control", "F880", "Daily infection control rounds completed"],
  ["staff", "Staffing & competency", "F732 · F726 · F947", "Staffing posted daily; staff orientation and competencies complete"],
];
const SURV_SEV = ["", "Review", "Fix today", "High risk"];
const PSYCH_RX = /antipsychotic|benzodiazepine|hypnotic|anxiolytic/i;
const ROUNDS = [
  ["staffing", "Posted nurse staffing", "F732", "Start of each shift", ["Today's staffing posted where residents and visitors can see it: facility name, date, census, and RN, LPN and STNA numbers and hours for each shift", "Yesterday's posting filed (keep postings at least 18 months)"]],
  ["medroom", "Med carts & med room", "F761", "Once per shift", ["Med carts locked whenever out of sight", "Opened insulin pens, multi-dose vials, eye drops and inhalers dated when opened", "No expired or discontinued medications in carts or the med room", "Medication refrigerator temperature logged and in range (36–46°F)", "Controlled substances double-locked; count sheets signed both shifts", "Topical and internal medications stored separately"]],
  ["infection", "Infection control rounds", "F880", "Daily", ["Hand hygiene seen before and after resident care", "Isolation and enhanced barrier precaution signs posted; PPE stocked at the door", "Glucometers cleaned and disinfected between residents", "Clean and dirty linen kept apart; linen carts covered", "Oxygen tubing and nebulizer sets dated and bagged when not in use"]],
  ["environment", "Safety & environment rounds", "F689 · F584", "Daily", ["Call lights within reach and working", "Beds low and wheels locked where care-planned", "Hallways clear of equipment and spills", "Oxygen cylinders secured in racks; oxygen signs posted", "Chemicals, sharps and razors locked away", "Residents dressed, groomed, clean and dry"]],
];
const BINDER = [
  ["Immediately on entrance", [["census", "Census and alphabetical resident list with room numbers (note anyone out of the building)", "roster"], ["newadm", "New admissions in the last 30 days still in the facility", "admissions"], ["signs", "Survey announcement signs posted in high-visibility areas"], ["floor", "Facility floor plan"], ["sched", "Licensed and registered nursing staff schedules for the survey period"]]],
  ["Within 1 hour", [["keyppl", "Key personnel list and where to find them"], ["council", "Resident council president or active member name"], ["meals", "Meal times and dining room locations"], ["medtimes", "Medication administration times", "medtimes"], ["closed", "Closed records requested by the team, with secure storage"], ["smoke", "Residents who smoke, with smoking times and locations"], ["feed", "Paid feeding assistant training and names (if used)"]]],
  ["Within 4 hours", [["pasrr", "PASRR Level II, ventilator, dialysis and hospice/end-of-life residents and where their information is"], ["immun", "Influenza and pneumococcal immunization policy"], ["variance", "Rooms needing a variance (size, occupancy, window, exit access)"], ["qaa", "QAA/QAPI committee contact, members and meeting frequency"], ["research", "Any experimental research in the facility"], ["abusec", "Contact for abuse prohibition policy, complaints and grievances"]]],
  ["Within 24 hours", [["671", "Medicare/Medicaid application (CMS-671)"], ["672", "Resident census and conditions (CMS-672)"], ["demand", "Medicare beneficiaries who requested a demand bill in the last 6 months"]]],
];
const OBS_ERR = ["Wrong dose", "Wrong drug", "Wrong route", "Omission", "Wrong time (outside window)", "Crushed a do-not-crush med", "Vital sign check missed before dose", "Wrong technique (e.g. no water, eye drop or inhaler technique)", "Given without food/fluid as ordered"];

function noteKindsSince(rid, kinds, ms) { return S.events.some(e => e.rid === rid && e.type === "note" && kinds.includes(e.data.kind) && Date.now() - e.ts < ms); }
function notifiedSince(rid, ts, to = "Provider") { return S.events.some(e => e.rid === rid && e.type === "notify" && e.data.to === to && e.ts >= ts - 30 * MIN); }
function lastCarePlanTs(r) { return Math.max(0, ...(r.carePlan || []).map(c => c.ts || 0)); }
const roundDoc = (id, day = todayKey()) => S.audits[`${day}_${id}`] || { items: {} };
const lastObs = () => Object.values(S.audits).filter(a => a.type === "medobs").sort((a, b) => b.ts - a.ts);
const obsRate = o => { const n = (+o.doses || 0) + (+o.notGiven || 0); return n ? Math.round((+o.errors || 0) / n * 1000) / 10 : 0; };
function complianceFindings() {
  const F = []; const now = Date.now();
  const add = (area, tag, sev, r, title, detail, fix) => F.push({ area, tag, sev, rid: r ? r.id : null, title, detail, fix });
  const fixBtn = (label, attrs, perm) => ({ label, attrs, perm });
  // F580 — notifications
  for (const e of S.events.filter(e => e.type === "notify" && e.data.status === "pending")) { const r = S.res[e.rid]; if (!r) continue; const age = now - e.ts;
    if (e.data.to === "Provider" && age > 2 * H) add("notify", "F580", 2, r, "Provider call not closed", `${e.data.reason} — opened ${ago(e.ts)}, no response documented`, fixBtn("Record response", `data-act="notifyresp" data-id="${e.id}"`, "notify"));
    if (e.data.to === "Family" && age > 24 * H) add("notify", "F580", 1, r, "Representative not reached", `${e.data.reason} — pending ${ago(e.ts)}`, fixBtn("Record response", `data-act="notifyresp" data-id="${e.id}"`, "notify")); }
  for (const r of residents()) { const al = alertsFor(r);
    const sig = al.find(a => a.tier >= 2 && a.label !== "Medication allergy conflict");
    if (sig && !notifiedSince(r.id, sig.ts) && now - sig.ts > 30 * MIN) add("notify", "F580", 2, r, "Significant change not reported to provider", `${sig.label}: ${sig.detail} (${ago(sig.ts)})`, fixBtn("Notify provider", `data-act="notify" data-rid="${r.id}" data-reason="${esc(sig.label + ": " + sig.detail)}"`, "notify"));
    const wt = al.find(a => a.label === "Weight change"); if (wt && !notifiedSince(r.id, wt.ts)) add("notify", "F580 · F692", 1, r, "Weight change not reported", wt.detail, fixBtn("Notify provider", `data-act="notify" data-rid="${r.id}" data-reason="${esc("Weight change: " + wt.detail)}"`, "notify"));
    // F689 / F657 — falls and care plan revision
    const falls = incidentsFor(r.id, 30 * DAY).filter(e => e.data.kind === "Fall");
    if (falls.length && lastCarePlanTs(r) < falls[0].ts) add("falls", "F689 · F657", 2, r, "Care plan not revised after fall", `Fall ${fmtDT(falls[0].ts)}${falls.length > 1 ? ` · ${falls.length} falls in 30 days` : ""} — no new intervention added`, fixBtn("Update care plan", `data-act="careplan" data-rid="${r.id}" data-reason="${esc("Fall " + fmtD(todayKey(falls[0].ts)))}"`, "notes"));
    // F655 — baseline care plan
    const adm = r.admit ? new Date(r.admit + "T12:00").getTime() : 0;
    if (!(r.carePlan || []).length) add("careplan", "F655", now - adm > 48 * H ? 3 : 1, r, now - adm > 48 * H ? "Baseline care plan overdue" : "Baseline care plan due", `Admitted ${fmtD(r.admit)} — due within 48 hours`, fixBtn("Start care plan", `data-act="careplan" data-rid="${r.id}" data-reason="Baseline care plan"`, "notes"));
    // F686 — skin / wound
    const wound = (r.treatments || []).filter(t => t.active && /pressure|ulcer|wound|incision|skin tear|stage/i.test(t.text));
    if (wound.length && !noteKindsSince(r.id, ["Wound documentation", "Skin assessment"], 7 * DAY)) add("skin", "F686", 1, r, "Weekly wound documentation missing", `${wound[0].text.split(":")[0]} — no wound or skin note in 7 days`, fixBtn("Document wound", `data-act="note" data-rid="${r.id}" data-kind="Wound documentation"`, "notes"));
    // F760 / F755 / F757 / F758 — orders
    for (const m of (r.meds || []).filter(m => m.status === "active")) { const fl = medFlags(r, m);
      const al2 = fl.find(f => f.code === "allergy"); if (al2) add("meds", "F760", 3, r, "Active order conflicts with allergy", `${m.name} ${m.dose} — ${(r.allergies || []).join(", ")} allergy`, fixBtn("Call provider", `data-act="notify" data-rid="${r.id}" data-reason="${esc(m.name + " ordered with documented " + r.allergies.join(", ") + " allergy")}"`, "notify"));
      const ex = fl.find(f => f.code === "expired"); if (ex) add("meds", "F755", 2, r, "Expired order still on the MAR", `${m.name} ${m.dose} expired ${fmtD(m.expires)}`, fixBtn("Call provider", `data-act="notify" data-rid="${r.id}" data-reason="${esc("Renewal needed: " + m.name + " expired " + m.expires)}"`, "notify"));
      if (fl.some(f => f.code === "dup") && m.prn) add("psych", "F757", 1, r, "Possible duplicate therapy", `${m.name} PRN overlaps another active order — check the total daily dose`, fixBtn("Ask pharmacy/provider", `data-act="notify" data-rid="${r.id}" data-reason="${esc("Duplicate therapy review: " + m.name)}"`, "notify"));
      if (PSYCH_RX.test(m.cls) || /psych/i.test(m.cls)) { const rv = m.review || {}; const anti = /antipsychotic/i.test(m.cls);
        if (m.prn) { const since = Math.max(new Date(m.start + "T12:00").getTime(), rv.ts || 0); const until = rv.until ? new Date(rv.until + "T23:59").getTime() : since + 14 * DAY;
          if (now > until) add("psych", "F758", anti ? 3 : 2, r, anti ? "PRN antipsychotic past 14 days" : "PRN psychotropic past 14 days", `${m.name} ${m.dose} PRN since ${fmtD(m.start)}${rv.ts ? ` · last review ${fmtD(todayKey(rv.ts))}` : ""} — ${anti ? "needs prescriber evaluation before renewal" : "needs prescriber rationale and duration to continue"}`, fixBtn("Record prescriber review", `data-act="psychreview" data-rid="${r.id}" data-mid="${m.id}"`, "orders")); }
        else if (anti && (!rv.ts || now - rv.ts > 90 * DAY)) add("psych", "F758", 1, r, "Dose reduction review not documented", `${m.name} ${m.dose} — no gradual dose reduction review or contraindication in 90 days`, fixBtn("Record GDR review", `data-act="psychreview" data-rid="${r.id}" data-mid="${m.id}"`, "orders")); } }
    for (const o of (r.orders || []).filter(o => !o.verified && now - o.ts > 4 * H)) add("labs", "F755", 1, r, "New order not verified", `${o.text.slice(0, 90)} — received ${ago(o.ts)}`, fixBtn("Verify", `data-act="verify" data-rid="${r.id}" data-id="${o.id}"`, "orders"));
    for (const l of (r.labs || []).filter(l => l.status === "Pending" && now - l.ordered > 24 * H)) add("labs", "F773", 1, r, "Lab not followed up", `${l.test} — ordered ${ago(l.ordered)}`, fixBtn("Enter result", `data-act="labresult" data-rid="${r.id}" data-id="${l.id}"`, "orders"));
  }
  // F609 / F610 — incidents
  for (const e of S.events.filter(e => e.type === "incident")) { const r = S.res[e.rid]; if (!r) continue; const d = e.data;
    if ((d.possibleAbuse || d.kind === "Injury") && !d.stateReport) { const due = e.ts + (d.possibleAbuse || d.severity !== "attention" ? 2 : 24) * H; add("abuse", "F609", 3, r, "Reporting decision not documented", `${d.kind}: ${d.title} — if reportable, the state report is due by ${fmtDT(due)}${now > due ? " (past due)" : ""}`, fixBtn("Document reporting", `data-act="statereport" data-id="${e.id}"`, "incidents")); }
    if ((d.outcome || "").toLowerCase() === "pending" && now - e.ts > 24 * H) add("abuse", "F610", 1, r, "Incident investigation not closed", `${d.kind} ${fmtDT(e.ts)} — outcome still pending${d.stateReport && d.stateReport.reported ? " · 5-working-day report due" : ""}`, fixBtn("Close it out", `data-act="incidentview" data-id="${e.id}"`, "incidents")); }
  // F689 / F684 / F697 — tasks and PRNs
  for (const t of tasksList().filter(t => taskState(t) === "overdue")) { const r = S.res[t.rid]; if (!r) continue;
    if (t.type === "Fall follow-up") add("falls", "F689", 1, r, "Post-fall follow-up overdue", `${t.title} — due ${fmtT(taskDue(t))}`, fixBtn("Complete", `data-act="complete" data-id="${t.id}"`, "tasks"));
    else if (["Treatment", "Wound care", "Dressing change"].includes(t.type)) add("skin", "F684", 1, r, "Treatment overdue", `${t.title} — due ${fmtT(taskDue(t))}`, fixBtn("Complete", `data-act="complete" data-id="${t.id}"`, "tasks")); }
  for (const p of prnPending().filter(p => now - p.ts > 2 * H)) { const r = S.res[p.rid]; if (r) add("pain", "F697", 1, r, "PRN effectiveness not documented", `${p.med} given ${fmtDT(p.ts)}`, fixBtn("Document effect", `data-act="prneffect" data-id="${esc(p.id)}"`, "mar")); }
  // F755 / F842 — MAR holes from passes whose window has closed (grouped by hall + pass)
  for (const h of halls()) for (const T of passTimes()) { const it = passItems(h.id, T).filter(x => !x.rec && now > slotTs(T) + doseDue(x.m, T).window * MIN); if (!it.length) continue;
    F.push({ area: "meds", tag: "F755 · F842", sev: 2, rid: null, hall: h.id, title: `${h.name} ${T} pass: ${it.length} dose${it.length > 1 ? "s" : ""} not documented`, detail: `${new Set(it.map(x => x.r.id)).size} residents · the MAR shows blanks after the window closed`, fix: { label: "Open pass", attrs: `href="#medpass" data-act="gopass" data-hall="${h.id}" data-t="${T}"`, perm: "mar", link: true } }); }
  // Facility-level
  const hr = new Date().getHours();
  for (const [id, title, tag, when, items] of ROUNDS) { const d = roundDoc(id); const done = items.filter((_, i) => d.items[i]).length;
    if (done < items.length && hr >= 10) F.push({ area: id === "infection" ? "infection" : id === "staffing" ? "staff" : id === "medroom" ? "medpass" : "falls", tag, sev: id === "staffing" ? 2 : 1, rid: null, title: `Today's ${title.toLowerCase()} not complete`, detail: `${done} of ${items.length} checks done`, fix: { label: "Do rounds", attrs: `data-act="survtab" data-t="rounds"`, perm: null } }); }
  const lo = lastObs()[0];
  if (!lo || now - lo.ts > 30 * DAY) F.push({ area: "medpass", tag: "F759", sev: 1, rid: null, title: "No med pass observation this month", detail: lo ? `Last observation ${fmtD(lo.date)}` : "None recorded yet", fix: { label: "Observe a pass", attrs: `data-act="survtab" data-t="obs"`, perm: null } });
  else if (obsRate(lo) >= 5) F.push({ area: "medpass", tag: "F759", sev: 2, rid: null, title: `Last observed error rate ${obsRate(lo)}%`, detail: `${lo.nurse} on ${fmtD(lo.date)} — 5% or more is cited. Re-educate and re-observe.`, fix: { label: "Re-observe", attrs: `data-act="survtab" data-t="obs"`, perm: null } });
  const all = LEARN_ORIENT.flatMap(g => g[1]).length; const behind = Object.values(S.staff).filter(s => s.active && !["Administrator"].includes(s.role)).filter(s => Object.values(((S.orient[s.id] || {}).items) || {}).filter(Boolean).length < all);
  if (behind.length) F.push({ area: "staff", tag: "F726 · F947", sev: 1, rid: null, title: `${behind.length} staff with incomplete orientation`, detail: behind.slice(0, 4).map(s => s.name.split(",")[0]).join(", ") + (behind.length > 4 ? "…" : ""), fix: { label: "View progress", attrs: `href="#orientation"`, perm: null, link: true } });
  return F.sort((a, b) => b.sev - a.sev);
}
function fixHTML(f) { if (!f.fix) return ""; const x = f.fix; if (x.perm && !(x.perm === "tasks" ? can("tasks") || can("tasks.cna") : x.perm === "notes" ? noteKindsAllowed().length : can(x.perm))) return ""; return x.link ? `<a class="btn sm" ${x.attrs}>${esc(x.label)}</a>` : `<button class="btn sm" ${x.attrs}>${esc(x.label)}</button>`; }
function findingRow(f, showRes = true) { const r = S.res[f.rid];
  return `<li class="stripe s${f.sev}"><div class="grow"><div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center"><span class="tag code mono">${esc(f.tag)}</span>${sevChip(f.sev, SURV_SEV[f.sev])}<b>${esc(f.title)}</b></div>
    <div class="small muted" style="margin-top:3px">${showRes && r ? resLink(r) + " · " : ""}${esc(f.detail)}</div></div>${fixHTML(f)}</li>`; }
function surveyView() {
  const tab = S.survTab || "findings"; const F = complianceFindings();
  const byArea = {}; F.forEach(f => (byArea[f.area] = byArea[f.area] || []).push(f));
  const clear = SURV_AREAS.filter(a => !(byArea[a[0]] || []).some(f => f.sev >= 2)).length; const pct = Math.round(clear / SURV_AREAS.length * 100);
  const tabs = [["findings", "What to fix"], ["trace", "Mock tracer"], ["rounds", "Daily rounds"], ["obs", "Med pass observation"], ["day", "Survey day"]];
  let body = "";
  if (tab === "findings") { const area = S.survArea || "all"; const list = F.filter(f => area === "all" || f.area === area);
    body = `<div class="grid g4">${SURV_AREAS.map(([id, t, tag, desc]) => { const fs = byArea[id] || []; const top = Math.max(0, ...fs.map(f => f.sev));
      return `<button class="hall stripe s${top}" data-act="survarea" data-a="${id}" aria-pressed="${area === id}" style="${area === id ? "border-color:var(--accent)" : ""}"><div class="hall-top"><b>${esc(t)}</b></div><span class="tag code mono" style="align-self:flex-start">${esc(tag)}</span><span class="small muted">${esc(desc)}</span><span>${fs.length ? sevChip(top, `${fs.length} to fix`) : '<span class="tag ok">Clear</span>'}</span></button>`; }).join("")}</div>
      ${panel(area === "all" ? "Everything to fix, most serious first" : esc(SURV_AREAS.find(a => a[0] === area)[1]), listOr(list.map(f => findingRow(f)), "Nothing to fix here right now."), area !== "all" ? `<button class="btn sm ghost" data-act="survarea" data-a="all">Show all</button>` : `<span class="faint small">${list.length} items</span>`)}`; }
  if (tab === "trace") body = tracerBody();
  if (tab === "rounds") body = `<div class="grid g2">${ROUNDS.map(([id, title, tag, when, items]) => { const d = roundDoc(id); const done = items.filter((_, i) => d.items[i]).length;
    return panel(`${esc(title)} <span class="tag code mono">${esc(tag)}</span>`, `<div class="panel-b" style="padding-bottom:0"><div class="progress small muted"><span>${esc(when)}</span><div class="bar"><i style="width:${Math.round(done / items.length * 100)}%"></i></div><span class="mono">${done}/${items.length}</span></div></div><ul class="checks">${items.map((t, i) => { const it = d.items[i]; return `<li class="${it ? "done" : ""}"><button class="checkbtn ${it ? "on" : ""}" data-act="roundtoggle" data-r="${id}" data-i="${i}" aria-pressed="${!!it}" aria-label="${esc(t)}">${it ? I.tick : ""}</button><div class="grow"><div class="ct">${esc(t)}</div>${it ? `<div class="faint tiny">${esc(it.by)} · ${fmtT(it.ts)}</div>` : ""}</div></li>`; }).join("")}</ul>`); }).join("")}</div>
    <div class="hint">Rounds reset each day and are kept as a dated log a surveyor can review. Found a problem? Fix it first, then check the box.</div>`;
  if (tab === "obs") { const obs = lastObs(); const canObs = can("audit") || can("params");
    body = `<div class="grid g2">${canObs ? panel("Observe a med pass", `<form class="form panel-b" data-form="medobs"><div class="fgrid"><label class="field"><span>Nurse observed</span><select id="mo-nurse">${Object.values(S.staff).filter(s => s.active && ["RN", "LPN", "Med Tech"].includes(s.role)).map(s => `<option>${esc(s.name)}</option>`).join("")}</select></label><label class="field"><span>Hall</span><select id="mo-hall">${halls().map(h => `<option value="${h.id}">${esc(h.name)}</option>`).join("")}</select></label></div>
      <div class="fgrid"><label class="field"><span>Doses observed given</span><input type="number" id="mo-doses" min="1" required></label><label class="field"><span>Ordered but not given</span><input type="number" id="mo-ng" min="0" value="0"></label><label class="field"><span>Errors seen</span><input type="number" id="mo-err" min="0" value="0"></label></div>
      <div class="field"><span>Error types</span><div class="fgrid">${OBS_ERR.map((e, i) => `<label class="check"><input type="checkbox" id="mo-t${i}" data-val="${esc(e)}"> ${esc(e)}</label>`).join("")}</div></div>
      <label class="field"><span>Notes and education given</span><textarea id="mo-notes"></textarea></label><div class="hint">Error rate = errors ÷ (doses given + doses ordered but not given). A rate of 5% or more is cited under F759; any significant error is cited under F760.</div><div><button class="btn pri">Save observation</button></div></form>`) : ""}
      ${panel("Observation log", obs.length ? `<div class="tbl-wrap"><table><thead><tr><th>Date</th><th>Nurse</th><th>Hall</th><th class="num">Opportunities</th><th class="num">Errors</th><th class="num">Rate</th></tr></thead><tbody>${obs.slice(0, 30).map(o => `<tr><td class="mono small">${fmtD(o.date)}</td><td class="small">${esc(o.nurse)}<div class="faint tiny">by ${esc(o.observer)}</div></td><td class="small">${esc(hallName(o.hall))}</td><td class="num mono">${(+o.doses) + (+o.notGiven || 0)}</td><td class="num mono">${o.errors}</td><td class="num"><span class="status ${obsRate(o) >= 5 ? "st-Overdue" : "st-Administered"}">${obsRate(o)}%</span>${(o.types || []).length ? `<div class="faint tiny">${esc(o.types.join(", "))}</div>` : ""}</td></tr>`).join("")}</tbody></table></div>` : `<div class="empty">No observations yet. Surveyors observe at least 25 doses across several nurses; do the same here monthly.</div>`)}</div>`; }
  if (tab === "day") { const b = S.binder.items || {}; const all = BINDER.flatMap(g => g[1]); const ready = all.filter(x => b[x[0]]).length;
    const extra = k => k === "roster" ? `<button class="btn sm" data-act="dlroster">${I.download} Roster CSV</button>` : k === "admissions" ? `<button class="btn sm" data-act="dladmits">${I.download} Admissions CSV</button>` : k === "medtimes" ? `<span class="small mono">${passTimes().join(" · ")}</span>` : "";
    body = `<div class="grid" style="grid-template-columns:minmax(0,1fr) minmax(0,1.3fr);align-items:start" id="surv-day">
      ${panel("When surveyors arrive", `<div class="panel-b">${stepsHTML("p-survey", hubText("p-survey", LEARN_PROCESSES.find(p => p[0] === "p-survey")[4]))}</div>`, editBtn("p-survey", "When surveyors arrive"))}
      ${panel(`Entrance conference binder <span class="faint small" style="font-weight:400">${ready}/${all.length} ready</span>`, BINDER.map(([g, items]) => `<div class="plan-sec"><span class="label">${esc(g)}</span></div><ul class="checks">${items.map(([k, t, x]) => { const it = b[k]; return `<li class="${it ? "done" : ""}">${canEditHub() ? `<button class="checkbtn ${it ? "on" : ""}" data-act="bindertoggle" data-k="${k}" aria-pressed="${!!it}" aria-label="${esc(t)}">${it ? I.tick : ""}</button>` : tick(!!it)}<div class="grow"><div class="ct">${esc(t)}</div>${it ? `<div class="faint tiny">Ready · ${esc(it.by)} ${fmtD(todayKey(it.ts))}</div>` : ""}</div>${extra(x)}</li>`; }).join("")}</ul>`).join(""), "")}
    </div>`; }
  return `<div class="page">
    <div class="page-head"><div><h1>Survey Ready</h1><div class="sub">Live checks of the chart against what state surveyors cite, with a fix button on each item</div></div>
      <div class="actions"><button class="btn" data-act="dlreport">${I.download} Readiness report</button>${can("ai") && S.sample ? `<button class="btn pri" data-act="mocksurvey">${I.spark} Mock survey</button>` : ""}</div></div>
    <section class="panel"><div class="panel-h" style="padding-block:16px"><div class="ring" style="--p:${pct}"><span>${clear}/${SURV_AREAS.length}</span></div><div style="flex:1;min-width:200px"><h2>${clear} of ${SURV_AREAS.length} areas clear</h2><div class="muted small">${F.filter(f => f.sev === 3).length} high risk · ${F.filter(f => f.sev === 2).length} fix today · ${F.filter(f => f.sev === 1).length} to review. An area is clear when nothing in it is rated fix-today or high-risk.</div></div></div></section>
    ${S.mockAI ? `<div class="ai-box"><h3>${I.spark.replace("<svg", '<svg width="18" height="18"')} Mock survey${S.mockRid ? " — " + esc(rname(S.res[S.mockRid])) : ""}</h3>${S.mockAI === "loading" ? `<div><span class="spin"></span> Reviewing the record the way a surveyor would…</div>` : `<div class="small">${md(S.mockAI)}</div><div style="display:flex;gap:6px"><button class="btn sm" data-act="mockclose">Close</button></div>`}</div>` : ""}
    <div class="tabs" role="tablist">${tabs.map(([k, l]) => `<button role="tab" aria-selected="${tab === k}" data-act="survtab" data-t="${k}">${l}</button>`).join("")}</div>
    ${body}
    <div class="hint">These checks flag records a surveyor is likely to question. They don't guarantee compliance and don't replace your QAPI program, pharmacy consultant or regulatory advisors.</div>
  </div>`;
}
function carePlanModal(rid, reason) { const r = S.res[rid];
  openModal("Update care plan", `<form class="form" data-form="careplan" id="cpf" data-rid="${rid}"><div><b>${esc(rname(r))}</b> <span class="mono faint">${esc(rloc(r))}</span>${reason ? ` · <span class="tag warn">${esc(reason)}</span>` : ""}</div>
    <label class="field"><span>Problem</span><select id="cp-prob"><option value="__new">New problem…</option>${(r.carePlan || []).map((c, i) => `<option value="${i}" ${/fall/i.test(reason || "") && /fall/i.test(c.problem) ? "selected" : ""}>${esc(c.problem)}</option>`).join("")}</select></label>
    <label class="field" id="cp-newwrap"><span>New problem</span><input type="text" id="cp-new" placeholder="e.g. Risk for falls related to unsteady gait"></label>
    <label class="field"><span>Goal</span><input type="text" id="cp-goal" placeholder="Measurable, with a target date"></label>
    <label class="field"><span>New or revised interventions</span><textarea id="cp-int" required placeholder="e.g. Toileting offered before and after meals and at bedtime; bed alarm; PT screen"></textarea></label>
    <label class="field"><span>Reason for update</span><input type="text" id="cp-why" value="${esc(reason || "")}"></label><div class="err" id="cp-err"></div></form>`, `<button class="btn" data-act="close">Cancel</button><button class="btn pri" type="submit" form="cpf">Save to care plan</button>`, true);
  const sync = () => { $("#cp-newwrap").hidden = $("#cp-prob").value !== "__new"; }; $("#cp-prob").addEventListener("change", sync); sync(); }
function psychModal(rid, mid) { const r = S.res[rid]; const m = r.meds.find(x => x.id === mid); const anti = /antipsychotic/i.test(m.cls);
  openModal(m.prn ? "PRN psychotropic review" : "Gradual dose reduction review", `<form class="form" data-form="psych" id="psf" data-rid="${rid}" data-mid="${mid}"><div><b>${esc(m.name)} ${esc(m.dose)} ${m.prn ? "PRN" : esc(m.freq)}</b> · ${esc(rname(r))}<div class="faint small">Started ${fmtD(m.start)} · ${esc(m.indication)}</div></div>
    <div class="hint">${m.prn ? (anti ? "PRN antipsychotic orders are limited to 14 days. Renewal needs the prescriber to evaluate the resident first." : "PRN psychotropic orders are limited to 14 days unless the prescriber documents a rationale and how long to continue.") : "Residents on psychotropics need gradual dose reductions and behavioral interventions unless clinically contraindicated."} Record what the prescriber decided; order changes still come through the prescriber and pharmacy.</div>
    <div class="fgrid"><label class="field"><span>Prescriber</span><input type="text" id="ps-who" value="${esc(r.physician.name)}"></label><label class="field"><span>Date of review</span><input type="date" id="ps-date" value="${todayKey()}"></label></div>
    <label class="field"><span>Decision</span><select id="ps-dec">${(m.prn ? ["Continue — rationale and duration documented", "Resident evaluated; new order written", "Discontinue — awaiting d/c order"] : ["Dose reduction attempted", "GDR clinically contraindicated — rationale documented", "Discontinue — awaiting d/c order"]).map(x => `<option>${x}</option>`).join("")}</select></label>
    ${m.prn ? `<label class="field"><span>Continue until</span><input type="date" id="ps-until" value="${todayKey(Date.now() + 14 * DAY)}"></label>` : ""}
    <label class="field"><span>Rationale / target behaviors</span><textarea id="ps-why" required></textarea></label></form>`, `<button class="btn" data-act="close">Cancel</button><button class="btn pri" type="submit" form="psf">Save review</button>`, true); }
function stateReportModal(eid) { const e = S.events.find(x => x.id === eid); const r = S.res[e.rid];
  openModal("Abuse / injury reporting decision", `<form class="form" data-form="statereport" id="srf" data-id="${eid}"><div><b>${esc(e.data.kind)}: ${esc(e.data.title)}</b> · ${esc(rname(r))} · ${fmtDT(e.ts)}</div>
    <div class="hint">Allegations of abuse, neglect, exploitation or mistreatment, and injuries of unknown origin, go to the administrator and the state survey agency (Ohio Department of Health) immediately: within 2 hours if abuse or serious bodily injury is involved, otherwise within 24 hours. Investigation results are due within 5 working days.</div>
    <label class="field"><span>Decision</span><select id="sr-dec"><option value="reported">Reported to the state agency</option><option value="not">Not reportable — rationale documented</option></select></label>
    <div class="fgrid"><label class="field"><span>Administrator notified at</span><input type="datetime-local" id="sr-adm"></label><label class="field"><span>State report made at</span><input type="datetime-local" id="sr-state"></label><label class="field"><span>Report / intake number</span><input type="text" id="sr-num"></label></div>
    <label class="field"><span>Rationale and protective steps taken</span><textarea id="sr-why" required></textarea></label></form>`, `<button class="btn" data-act="close">Cancel</button><button class="btn pri" type="submit" form="srf">Save</button>`, true); }
function csvCell(x) { x = String(x ?? ""); return /[",\n]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x; }
async function saveFile(filename, data, okMsg) {
  if (!S.downloads) return toast("Downloading isn't available in this browser.", true);
  try { const res = await S.downloads.save({ filename, data }); audit("Downloaded " + filename, ""); if (res && res.status === "saved") toast(okMsg || "Saved"); }
  catch (e) { if (!(e && e.code === "declined")) toast("The file couldn't be saved. Try again.", true); } }
function rosterCSV(onlyRecent) {
  const rows = residents().filter(r => !onlyRecent || (Date.now() - new Date(r.admit + "T12:00").getTime() < 30 * DAY)).sort((a, b) => a.last.localeCompare(b.last));
  const has = (r, re) => (r.meds || []).some(m => m.status === "active" && re.test(m.cls)) ? "Y" : "";
  const head = ["Last name", "First name", "Room", "Hall", "Admitted", "Payer", "Code status", "Wound/pressure injury", "Fall last 30 days", "Anticoagulant", "Insulin", "Antipsychotic", "Anxiolytic/hypnotic", "Antidepressant", "Dementia", "Diabetes", "COPD/oxygen", "Allergies"];
  const lines = rows.map(r => [r.last, r.first, rloc(r), hallName(r.hall), r.admit, r.payer, r.code, (r.treatments || []).some(t => /pressure|ulcer|wound|stage/i.test(t.text)) ? "Y" : "", incidentsFor(r.id, 30 * DAY).some(e => e.data.kind === "Fall") ? "Y" : "", has(r, /anticoagulant/i), has(r, /insulin/i), has(r, /antipsychotic/i), has(r, /benzodiazepine|hypnotic|anxiolytic/i), has(r, /ssri|antidepress/i), (r.dx || []).some(d => /dementia|alzheimer/i.test(d)) ? "Y" : "", (r.dx || []).some(d => /diabetes/i.test(d)) ? "Y" : "", (r.dx || []).some(d => /copd/i.test(d)) ? "Y" : "", (r.allergies || []).join("; ")].map(csvCell).join(","));
  return ["FICTIONAL DEMONSTRATION DATA — " + S.cfg.name + " — generated " + fmtDT(Date.now()), head.join(","), ...lines].join("\r\n");
}
function reportPDF() { const J = window.jspdf && window.jspdf.jsPDF; if (!J) throw new Error("pdf");
  const d = new J({ unit: "pt", format: "letter" }); const M = 44, W = 612, CW = W - 2 * M; let y = M; const F = complianceFindings();
  const line = (s, size = 10, bold = false, color = [27, 42, 46], x = M, w = CW) => { d.setFont("helvetica", bold ? "bold" : "normal"); d.setFontSize(size); d.setTextColor(...color); const ls = d.splitTextToSize(pdfSafe(s), w); for (const l of ls) { if (y > 748) { d.addPage(); y = M; } d.text(l, x, y); y += size * 1.35; } };
  line(S.cfg.name, 10, true, [79, 97, 102]); y += 12; line("Survey readiness report", 20, true); line(`Generated ${fmtDT(Date.now())} by ${by()} · census ${residents().length} · FICTIONAL DEMONSTRATION DATA`, 9, false, [123, 139, 143]); y += 8;
  line(`${F.filter(f => f.sev === 3).length} high risk · ${F.filter(f => f.sev === 2).length} fix today · ${F.filter(f => f.sev === 1).length} to review`, 11, true); y += 6;
  for (const [id, t, tag] of SURV_AREAS) { const fs = F.filter(f => f.area === id); if (y > 700) { d.addPage(); y = M; } d.setDrawColor(225, 232, 234); d.line(M, y - 4, W - M, y - 4); y += 8;
    line(`${t}  (${tag})  —  ${fs.length ? fs.length + " to fix" : "clear"}`, 11, true, fs.some(f => f.sev >= 2) ? [194, 65, 12] : [29, 122, 71]);
    for (const f of fs) { const r = S.res[f.rid]; line(`• [${SURV_SEV[f.sev]}] ${f.title}${r ? " — " + rloc(r) + " " + rname(r) : ""}`, 9.5, false, [27, 42, 46], M + 8, CW - 8); line(f.detail, 8.5, false, [79, 97, 102], M + 18, CW - 18); } y += 4; }
  y += 8; line("Rounds today: " + ROUNDS.map(([id, t, tag, w, items]) => `${t} ${items.filter((_, i) => roundDoc(id).items[i]).length}/${items.length}`).join(" · "), 9); const lo = lastObs()[0]; line("Last med pass observation: " + (lo ? `${fmtD(lo.date)} ${lo.nurse} — ${obsRate(lo)}%` : "none"), 9);
  line("These automated checks flag likely survey concerns from charted data. They do not guarantee regulatory compliance.", 8, false, [123, 139, 143]);
  return d.output("arraybuffer"); }

// ======================================================================
// Demo-ready additions: NEWS2, barcode/5-rights, role switcher, demo guide,
// AI Command Center, analytics, command bar, refresh demo data.
// ======================================================================
const toC = f => (f - 32) * 5 / 9;
function news2(r) {
  const L = latestV(r); if (!L.hr && !L.rr && !L.spo2 && !L.sbp && !L.temp) return null;
  let s = 0, red = false; const add = n => { s += n; if (n === 3) red = true; };
  if (L.rr) { const v = +L.rr.v; add(v <= 8 ? 3 : v <= 11 ? 1 : v <= 20 ? 0 : v <= 24 ? 2 : 3); }
  if (L.spo2) { const v = +L.spo2.v; add(v <= 91 ? 3 : v <= 93 ? 2 : v <= 95 ? 1 : 0); }
  if (L.temp) { const c = toC(+L.temp.v); add(c <= 35 ? 3 : c <= 36 ? 1 : c <= 38 ? 0 : c <= 39 ? 1 : 2); }
  if (L.sbp) { const v = +L.sbp.v; add(v <= 90 ? 3 : v <= 100 ? 2 : v <= 110 ? 1 : v <= 219 ? 0 : 3); }
  if (L.hr) { const v = +L.hr.v; add(v <= 40 ? 3 : v <= 50 ? 1 : v <= 90 ? 0 : v <= 110 ? 1 : v <= 130 ? 2 : 3); }
  if (L.loc && r.baseline && r.baseline.loc && L.loc.v !== r.baseline.loc) add(3);
  const risk = s >= 7 ? "High" : s >= 5 ? "Medium" : red ? "Low–medium" : "Low";
  return { score: s, risk, tier: s >= 7 ? 3 : s >= 5 ? 2 : red ? 1 : 0 };
}
const newsChip = r => { const n = news2(r); return n ? `<span class="sev sev-${n.tier}" title="NEWS2 from the latest charted vitals (room-air scale). Supports, doesn't replace, nursing judgment.">NEWS2 ${n.score} · ${esc(n.risk)}</span>` : ""; };

// ---------- barcode / 5 rights ----------
const HIGH_ALERT = /insulin|anticoagulant|opioid|benzodiazepine|antipsychotic/i;
const wristCode = r => "WR-" + r.id.toUpperCase();
const medCode = (r, m) => "MED-" + r.id.toUpperCase() + "-" + m.id.toUpperCase();

// ---------- demo guide ----------
const DEMO_STEPS = [
  ["Command Center", "Facet Care greets the nurse by voice, shows the facility at a glance, says whether the shift is on track and ranks what to do next. Tap a chip like \u201cAm I behind?\u201d or the mic.", "myshift", null],
  ["Plan the med pass", "The planner orders the pass by clinical priority: assess-first residents, time-critical doses, and doses to clarify before starting.", "planner", "100"],
  ["Barcode med pass", "Tap Give: scan the wristband and the med and confirm the 5 rights. High-alert drugs need a witness. An allergy conflict blocks a dose.", "medpass", "200"],
  ["New admission", "One guided flow: face sheet, allergy-checked medication reconciliation, risks, a suggested baseline care plan, then admission tasks created automatically.", "admit", null],
  ["Clinical Insights", "Predicted rehospitalization and fall risk, infection surveillance with cluster detection, and weight watch, each with the reasons why.", "insights", null],
  ["Wound Care", "Every wound with measurements and a healing trend. Worsening wounds are flagged automatically.", "wounds", null],
  ["Assessments (UDAs)", "Due dates, what each assessment is for, and what the chart already says. The nurse answers every item; nothing is pre-filled.", "udas", null],
  ["Vitals and early warning", "Record vitals and watch the NEWS2 score and alerts update before saving.", "r-r003", "vitals"],
  ["Charting by voice", "Speak or type plainly, then turn it into a charted note. AI never adds findings and nothing saves until the nurse signs.", "docs", null],
  ["Morning Meeting", "The stand-up report builds itself from the last 24 hours: falls, changes in condition, new orders, refusals, infections, wounds and staffing. One click to download.", "standup", null],
  ["MDS & PDPM", "Assessment calendar from admission dates, plus a readiness check that pulls supporting documentation from the chart for the MDS coordinator.", "mds", null],
  ["Messages", "Announcements that need acknowledgment, plus channels for the facility, nursing and each hall.", "messages", null],
  ["DON & ADON Desk", "A direct line to leadership for questions, supplies, staffing and safety concerns, with replies and status.", "desk", null],
  ["Open Shifts", "Coverage for the next two weeks. Staff request shifts or offer swaps; the DON or ADON approves.", "shifts", null],
  ["Recognition", "Kudos tied to values, a monthly spotlight and cheers from teammates.", "kudos", null],
  ["Training", "Annual in-services with quick checks, contact hours and a team compliance grid for leadership.", "training", null],
  ["Quality (QAPI)", "Improvement projects tracked against live numbers from the chart.", "quality", null],
  ["Shift handoff", "The handoff compiles itself from the shift's charting; the incoming nurse acknowledges it.", "handoff", null],
  ["My Performance", "Private coaching from saved shift reviews, with patterns the nurse can correct.", "performance", null],
];
const demoSteps = () => DEMO_STEPS.filter(st => (!["myshift", "performance", "udas"].includes(st[2]) || myShiftAllowed()) && (!["planner", "medpass"].includes(st[2]) || can("meds")) && (st[2] !== "docs" || can("notes") || can("notes.med")) && (st[2] !== "handoff" || can("handoff")));
function demoPanel() {
  if (!S.session || !S.cfg || !S.cfg.demo) return "";
  if (S.demoStep == null) return "";
  const steps = demoSteps(), i = Math.min(S.demoStep, steps.length - 1), st = steps[i];
  return `<aside class="demo-card" aria-label="Demo guide"><div style="display:flex;align-items:center;gap:8px"><span class="label">Demo guide · ${i + 1} of ${steps.length}</span><button class="btn ghost sm" style="margin-left:auto" data-act="demoend" aria-label="Close demo guide">${I.x}</button></div>
    <h3 style="margin:4px 0">${esc(st[0])}</h3><p class="small" style="margin:0">${esc(st[1])}</p>
    <div class="bar" style="margin:10px 0"><i style="width:${Math.round((i + 1) / steps.length * 100)}%"></i></div>
    <div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn sm" data-act="demostep" data-d="-1" ${i ? "" : "disabled"}>Back</button><button class="btn sm pri" data-act="demogo">Show me</button><button class="btn sm" data-act="demostep" data-d="1" ${i < steps.length - 1 ? "" : "disabled"}>Next</button></div></aside>`;
}
function demoGo() {
  const st = demoSteps()[S.demoStep]; if (!st) return;
  if (st[3] && /^\d+$/.test(st[3])) { S.hall = st[3]; S.passTime = null; S.planTime = null; }
  if (location.hash.slice(1) !== st[2]) location.hash = st[2]; else render();
  if (st[3] === "vitals") setTimeout(() => can("vitals") && vitalsModal(st[2].slice(2)), 150);
  if (st[2] === "ask" && !S.chat.length) S.askRid = "";
}

// ---------- command bar ----------
function cmdItems(q) {
  q = q.trim().toLowerCase(); const out = [];
  try { const sm = q.length > 2 && smartMatch(q); if (sm) { out.push({ kind: "Smart search", label: `${sm.list.length} resident${sm.list.length === 1 ? "" : "s"} ${sm.label}`, href: "#monitor" }); sm.list.slice(0, 12).forEach(r => out.push({ kind: "Match", label: `${rname(r)} · ${rloc(r)} · ${hallName(r.hall)}`, href: "#r-" + r.id })); if (sm.list.length) return out; } } catch (e) { console.warn(e); }
  const pages = [["myshift", "Command Center"], ["insights", "Clinical Insights"], ["wounds", "Wound Care"], ["mds", "MDS & PDPM"], ["standup", "Morning Meeting"], ["messages", "Messages"], ["shifts", "Open Shifts"], ["training", "Training"], ["processes", "Processes"], ["orientation", "Orientation"], ["duties-nurse", "RN / LPN Duties"], ["duties-stna", "STNA Duties"], ["dashboard", "Home"], ["ai", "AI Command Center"], ["planner", "Pass Planner"], ["medpass", "Med Pass"], ["checkoff", "Check-off"], ["ask", "Ask AI"], ["monitor", "Alerts"], ["docs", "Notes"], ["templates", "Note Templates"], ["tasks", "Tasks"], ["handoff", "Handoff"], ["incidents", "Incidents"], ["survey", "Survey Ready"], ["analytics", "Analytics"], ["duties-nurse", "RN / LPN Duties"], ["duties-stna", "STNA Duties"], ["processes", "Processes"], ["orientation", "Orientation"], ["hub", "Knowledge Hub"], ["admin", "Staff & audit"], ...halls().map(h => ["hall-" + h.id, h.name])];
  for (const r of residents()) if (!q || (rname(r) + " " + rloc(r) + " " + hallName(r.hall)).toLowerCase().includes(q)) out.push({ kind: "Resident", label: `${rname(r)} · ${rloc(r)} · ${hallName(r.hall)}`, href: "#r-" + r.id });
  for (const [h, l] of pages) if (!q || l.toLowerCase().includes(q)) out.push({ kind: "Page", label: l, href: "#" + h });
  const acts = [["Record vitals", "vitals"], ["Report an incident", "incident"], ["Write a note", "note"], ["New task", "newtask"]];
  for (const [l, a] of acts) if (!q || l.toLowerCase().includes(q)) out.push({ kind: "Action", label: l, act: a });
  return q ? out.slice(0, 12) : [...out.filter(o => o.kind !== "Resident"), ...out.filter(o => o.kind === "Resident").slice(0, 5)].slice(0, 14);
}
function cmdOpen() {
  $("#modal").innerHTML = `<div class="scrim" data-act="scrim"><div class="modal" role="dialog" aria-modal="true" aria-label="Search"><div class="modal-b"><input type="search" id="cmd-q" placeholder="Search residents, rooms, pages or actions…" autocomplete="off"><div id="cmd-list"></div><div class="hint">Enter opens the first result · Esc closes · ⌘K or Ctrl+K anywhere</div></div></div></div>`;
  const draw = () => { const items = cmdItems($("#cmd-q").value); $("#cmd-list").innerHTML = items.length ? `<ul class="list">${items.map((o, i) => `<li><span class="tag">${o.kind}</span><div class="grow">${o.href ? `<a href="${o.href}" data-act="close" ${i === 0 ? 'id="cmd-first"' : ""}>${esc(o.label)}</a>` : `<button class="btn sm ghost" data-act="${o.act}" ${i === 0 ? 'id="cmd-first"' : ""} style="padding:0">${esc(o.label)}</button>`}</div></li>`).join("")}</ul>` : `<div class="empty">No matches.</div>`; };
  $("#cmd-q").addEventListener("input", draw);
  $("#cmd-q").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); const f = $("#cmd-first"); if (f) f.click(); } });
  draw(); $("#cmd-q").focus();
}

// ---------- AI Command Center ----------
function ccFacts() {
  const al = allAlerts().slice(0, 30).map(a => `${sevName[a.tier]}: ${rname(S.res[a.rid])} ${rloc(S.res[a.rid])} (${hallName(S.res[a.rid].hall)}) — ${a.label} ${a.detail}`);
  const inc = S.events.filter(e => e.type === "incident" && Date.now() - e.ts < 3 * DAY).map(e => `${fmtDT(e.ts)} ${rname(S.res[e.rid])}: ${e.data.kind} — ${e.data.title}; outcome ${e.data.outcome}`);
  const notif = S.events.filter(e => e.type === "notify" && e.data.status === "pending").map(e => `${rname(S.res[e.rid])}: ${e.data.to} — ${e.data.reason} (open ${ago(e.ts)})`);
  const tasks = tasksList().filter(t => !taskDoneRec(t)).slice(0, 30).map(t => `${fmtT(taskDue(t))} ${t.title} — ${rname(S.res[t.rid])} [${t.priority}${taskState(t) === "overdue" ? ", OVERDUE" : ""}] ${t.assignee}`);
  const T = currentPass(); const pass = halls().map(h => { const it = passItems(h.id, T); return `${h.name} ${T} pass: ${it.filter(x => x.rec).length}/${it.length} documented`; });
  const staff = Object.values(S.staff).filter(s => s.active).map(s => `${s.name} (${s.role}${s.hall ? ", home " + hallName(s.hall) : ""})`);
  const hallsInfo = halls().map(h => { const rs = residents(h.id); return `${h.name} (${h.unit}): ${rs.length}/${h.capacity} residents, ${rs.filter(r => r.fallRisk === "High").length} high fall risk, ${new Set(allAlerts(h.id).filter(a => a.tier >= 2).map(a => a.rid)).size} need review, ${rs.reduce((n, r) => n + (r.meds || []).filter(m => m.status === "active" && HIGH_ALERT.test(m.cls)).length, 0)} high-alert med orders`; });
  let survey = []; try { survey = complianceFindings().slice(0, 25).map(f => `${f.tag} [${SURV_SEV[f.sev]}] ${f.title} — ${f.rid ? rname(S.res[f.rid]) + " " + rloc(S.res[f.rid]) : "facility"}: ${f.detail}`); } catch {}
  return JSON.stringify({ now: fmtDT(Date.now()), shift: shiftNow().name, halls: hallsInfo, alerts: al, incidents72h: inc, pendingNotifications: notif, openTasks: tasks, medPass: pass, prnFollowUpsDue: prnPending().length, staff, surveyFindings: survey });
}
const CC_TABS = [
  ["brief", "Daily brief", "Generate today's brief", "Write a start-of-shift brief for the charge nurse: 1) what changed (incidents, new alerts, open calls), 2) residents at risk and why, with rooms, 3) med pass and tasks due next, 4) a suggested order for the first hour. Under 220 words, short bullets."],
  ["staffing", "Census & staffing", "Suggest assignments", "Suggest hall assignments for the staff listed, weighted by acuity (residents needing review, high fall risk, high-alert meds, open tasks). One line per hall with who and why, then coverage gaps. Suggestions only; the charge nurse decides. Under 200 words."],
  ["survey", "Survey copilot", "Review survey risk", "Act as a state survey team lead after a walk-through. From the survey findings and alerts, list the 5 issues most likely to be cited (F-tag, why, room), which residents a surveyor would sample, and a fix plan for today. Mark everything as potential. Under 250 words."],
];
function ccFallback(tab) {
  if (tab === "brief") { const al = allAlerts().filter(a => a.tier >= 2).slice(0, 6); const ov = tasksList().filter(t => taskState(t) === "overdue"); const n = S.events.filter(e => e.type === "notify" && e.data.status === "pending");
    return [`**Brief — ${fmtDT(Date.now())}**`, "**Needs review now**", ...(al.length ? al.map(a => `- ${rname(S.res[a.rid])} ${rloc(S.res[a.rid])}: ${a.label} ${a.detail}`) : ["- No urgent flags"]), `**Open calls:** ${n.length}${n.length ? " — " + n.slice(0, 3).map(e => rname(S.res[e.rid]) + " (" + e.data.to + ")").join(", ") : ""}`, `**Overdue tasks:** ${ov.length}${ov[0] ? " — first: " + ov[0].title + ", " + rname(S.res[ov[0].rid]) : ""}`, `**Next pass:** ${currentPass()} — open the Pass Planner for the priority order.`].join("\n"); }
  if (tab === "staffing") return halls().map(h => { const rs = residents(h.id); return `- **${h.name}** (${h.unit}): ${rs.length} residents · ${new Set(allAlerts(h.id).filter(a => a.tier >= 2).map(a => a.rid)).size} need review · ${rs.filter(r => r.fallRisk === "High").length} high fall risk · home staff: ${Object.values(S.staff).filter(s => s.active && s.hall === h.id).map(s => s.name).join(", ") || "none assigned"}`; }).join("\n");
  let F = []; try { F = complianceFindings(); } catch {}
  return ["**Top survey risks (built-in)**", ...F.slice(0, 6).map(f => `- ${f.tag} · ${SURV_SEV[f.sev]}: ${f.title}${f.rid ? " — " + rname(S.res[f.rid]) + " " + rloc(S.res[f.rid]) : ""}`)].join("\n");
}
function ccView() {
  const tab = S.ccTab || "brief"; const t = CC_TABS.find(x => x[0] === tab); const out = S.cc[tab];
  return `<div class="page"><div class="page-head"><div><h1>AI Command Center</h1><div class="sub">${S.sample ? "Live AI from the current chart" : "Built-in summaries from the chart — live AI works in claude.ai"} · drafts only, nothing saves on its own</div></div></div>
    <div class="tabs" role="tablist">${CC_TABS.map(([k, l]) => `<button role="tab" aria-selected="${tab === k}" data-act="cctab" data-t="${k}">${l}</button>`).join("")}</div>
    <section class="panel"><div class="panel-h"><h2>${esc(t[1])}</h2><div class="r"><button class="btn pri" data-act="ccgen" ${out === "loading" ? "disabled" : ""}>${I.spark} ${out && out !== "loading" ? "Regenerate" : esc(t[2])}</button></div></div>
      <div class="panel-b">${out === "loading" ? `<div><span class="spin"></span> Reading the chart…</div>` : out ? `<div class="small">${md(out.text)}</div><div class="hint" style="margin-top:8px">${out.ai ? "AI draft" : "Built-in summary"} · ${fmtT(out.at)} · review against the chart before acting.</div>` : `<div class="empty" style="padding:0">Nothing generated yet. It reads alerts, incidents, calls, tasks, the MAR and survey findings across all ${halls().length} halls.</div>`}</div></section>
    <div class="grid g3">${[["ask", "Ask AI", "Medication, condition or resident questions", I.chat], ["handoff", "Smart handoff", "SBAR from the shift's charting", I.swap], ["planner", "Pass planner", "Priority order for the next pass", I.sort]].map(([h, l, d, ic]) => `<a class="tile" href="#${h}"><span class="ic">${ic}</span><span>${l}<small>${d}</small></span></a>`).join("")}</div></div>`;
}

// ---------- analytics ----------
function hbar(rows, unit) {
  const max = Math.max(1, ...rows.map(r => r.v)); const W = 640, lh = 34, H = rows.length * lh + 16;
  return `<div class="tbl-wrap"><svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${esc(unit)}" style="max-width:${W}px">${rows.map((r, i) => { const y = 8 + i * lh, w = Math.round(r.v / max * 380);
    return `<text x="150" y="${y + 19}" text-anchor="end" font-size="13" fill="var(--ink)">${esc(r.l)}</text><rect x="162" y="${y + 6}" width="${Math.max(2, w)}" height="18" rx="4" fill="${r.c || "var(--c1)"}"/><text x="${170 + Math.max(2, w)}" y="${y + 19}" font-size="13" fill="var(--ink-2)" font-family="var(--f-mono)">${r.v}${r.s ? " " + esc(r.s) : ""}</text>`; }).join("")}</svg></div>`;
}
function analyticsView() {
  queueSnapshot();
  const rs = residents(); const cap = halls().reduce((a, h) => a + (+h.capacity || 0), 0);
  const passes = passTimes().filter(T => slotTs(T) <= Date.now()); let due = 0, doc = 0; passes.forEach(T => halls().forEach(h => { const it = passItems(h.id, T); due += it.length; doc += it.filter(x => x.rec).length; }));
  let F = []; try { F = complianceFindings(); } catch {}
  const falls = S.events.filter(e => e.type === "incident" && e.data.kind === "Fall" && Date.now() - e.ts < 30 * DAY).length;
  const aiNotes = S.events.filter(e => e.type === "note" && e.data.ai).length;
  const stat = (l, v, s, tier = 0) => `<div class="stat ${tier ? "s" + tier : ""}"><span class="label">${l}</span><span class="v">${v}${s ? ` <small>${s}</small>` : ""}</span></div>`;
  return `<div class="page"><div class="page-head"><div><h1>Analytics</h1><div class="sub">Calculated live from the records in this app · fictional demo census</div></div></div>
    <div class="stats">${stat("Census", rs.length, `/ ${cap} beds · ${cap ? Math.round(rs.length / cap * 100) : 0}%`)}${stat("Doses documented today", due ? Math.round(doc / due * 100) + "%" : "—", `${doc} of ${due} due so far`, due && doc / due < 0.8 ? 2 : 0)}${stat("Falls, 30 days", falls, "", falls ? 1 : 0)}${stat("Survey items open", F.length, `${F.filter(f => f.sev === 3).length} high risk`, F.some(f => f.sev === 3) ? 3 : F.length ? 1 : 0)}${stat("AI-assisted notes", aiNotes, "nurse-approved")}</div>
    <div class="grid g2">
      ${panel("Residents needing review, by hall", `<div class="panel-b">${hbar(halls().map(h => ({ l: h.name, v: new Set(allAlerts(h.id).filter(a => a.tier >= 2).map(a => a.rid)).size, c: h.color || "var(--c1)" })), "Residents needing urgent review by hall")}</div>`)}
      ${panel("Overdue tasks, by hall", `<div class="panel-b">${hbar(halls().map(h => ({ l: h.name, v: tasksList(h.id).filter(t => taskState(t) === "overdue").length, c: h.color || "var(--c1)" })), "Overdue tasks by hall")}</div>`)}
      ${panel("Survey findings, by area", `<div class="panel-b">${hbar(SURV_AREAS.map(([id, t]) => ({ l: t.length > 20 ? t.slice(0, 19) + "…" : t, v: F.filter(f => f.area === id).length })).filter(x => x.v).sort((a, b) => b.v - a.v).slice(0, 8), "Survey findings by area")}</div>`, `<a class="btn sm ghost" href="#survey">Survey Ready</a>`)}
      ${panel("Doses documented, by pass today", `<div class="panel-b">${hbar(passTimes().map(T => { let a = 0, b = 0; halls().forEach(h => { const it = passItems(h.id, T); a += it.length; b += it.filter(x => x.rec).length; }); return { l: T + " pass", v: b, s: "of " + a }; }), "Doses documented by pass")}</div>`)}
    </div>
    ${trendCharts()}
    ${performanceCharts()}</div>`;
}

// ---------- refresh demo data ----------
function seedData() { try { return JSON.parse(document.getElementById("demo-seed").textContent); } catch { return null; } }
function rebaseSeed(seed) {
  const SEED_NOW = seed.__now; const off = Date.now() - SEED_NOW, from = seed.__day, to = todayKey();
  const rb = o => Array.isArray(o) ? o.map(rb) : o && typeof o === "object" ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k.includes(from) ? k.split(from).join(to) : k, typeof v === "number" && v > 1.7e12 && v < 2.2e12 ? v + off : rb(v)])) : typeof o === "string" && o.includes(from) ? o.split(from).join(to) : o;
  const out = {}; for (const c of Object.keys(seed)) { if (c.startsWith("__")) continue; out[c] = {}; for (const id of Object.keys(seed[c])) out[c][id.split(from).join(to)] = rb(seed[c][id]); } return out;
}
async function refreshDemo(btn) {
  if (window.__resetDemo) return window.__resetDemo();
  const seed = seedData(); if (!seed || !S.db) return toast("Demo data isn't available in this view.", true);
  if (S.session.role !== "DON") return toast("Only the Director of Nursing account can reload the demo facility. Switch to don@facet.demo first.", true);
  if (btn) { btn.disabled = true; btn.innerHTML = '<span class="spin"></span> Refreshing…'; }
  try {
    const data = rebaseSeed(seed);
    for (const c of ["tasks", "events", "mar", "udas", "wounds", "residents", "checkoff", "audits"]) { const snap = await S.db.collection(c).get(); for (const d of snap.docs) await S.db.doc(c + "/" + d.id).delete(); }
    for (const c of ["config", "staff", "residents", "tasks", "events", "mar"]) for (const [id, doc] of Object.entries(data[c] || {})) await S.db.doc(c + "/" + id).set(doc);
    await S.db.doc("config/facility").update({ seededAt: Date.now() });
    await nosSeed(true, data.staff);
    audit("Refreshed demo data", "All halls"); toast("Demo data refreshed — dated today");
  } catch (e) { console.warn(e); toast(e && e.code === "not_granted" ? "Refresh stopped: this account is not allowed to replace some records. Use the Director of Nursing account." : "Refresh did not finish. Try again.", true); }
  if (btn) { btn.disabled = false; btn.textContent = "Refresh demo data"; }
}
const staleDays = () => S.cfg && S.cfg.demo && S.cfg.seededAt ? Math.floor((Date.now() - S.cfg.seededAt) / DAY) : 0;

function openModal(title, body, foot = "", wide = false) {
  $("#modal").innerHTML = `<div class="scrim" data-act="scrim"><div class="modal ${wide ? "wide" : ""}" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="modal-h"><h2>${esc(title)}</h2><button class="btn ghost sm x" data-act="close" aria-label="Close">${I.x}</button></div><div class="modal-b">${body}</div>${foot ? `<div class="modal-f">${foot}</div>` : ""}</div></div>`;
  const f = $("#modal input:not([type=checkbox]),#modal select,#modal textarea"); if (f) f.focus();
}
function closeModal() { $("#modal").innerHTML = ""; }
function vitalsModal(rid) {
  const r = S.res[rid];
  openModal("Record vital signs", `<form class="form" data-form="vitals" id="vf">
    ${r ? `<div><b>${esc(rname(r))}</b> <span class="mono faint">${esc(rloc(r))}</span><input type="hidden" id="v-rid" value="${r.id}"></div>` : `<label class="field"><span>Resident</span><select id="v-rid" required><option value="">Select resident…</option>${resOptions("")}</select></label>`}
    <div class="fgrid">${[["sbp", "Systolic", "mmHg"], ["dbp", "Diastolic", "mmHg"], ["hr", "Heart rate", "bpm"], ["rr", "Resp rate", "/min"], ["temp", "Temp", "°F", "0.1"], ["spo2", "SpO₂", "%"], ["bg", "Blood glucose", "mg/dL"], ["pain", "Pain", "0–10"], ["wt", "Weight", "lb", "0.1"]].map(([k, l, u, st]) => `<label class="field"><span>${l} <span class="faint">${u}</span></span><input type="number" inputmode="decimal" id="v-${k}" ${st ? `step="${st}"` : ""} min="0"></label>`).join("")}</div>
    <label class="field"><span>Level of consciousness / mental status</span><select id="v-loc"><option value="">Not assessed</option>${r ? `<option>${esc(r.baseline.loc)}</option>` : ""}<option>Alert, oriented x3</option><option>Alert, oriented x1 (baseline confusion)</option><option>More confused than baseline</option><option>Lethargic, more confused than baseline</option><option>Responds to voice only</option><option>Responds to pain only</option><option>Unresponsive</option></select></label>
    <div id="v-preview"></div><div class="err" id="v-err"></div></form>`,
    `<button class="btn" data-act="close">Cancel</button><button class="btn pri" type="submit" form="vf">Save vitals</button>`);
  const upd = () => { const id = $("#v-rid").value; const rr = S.res[id]; if (!rr) return; const v = readVitals(); const T0 = Date.now(); const fake = { ...rr, vitals: [...(rr.vitals || []), { ts: T0, ...v }] }; const al = alertsFor(fake).filter(a => a.ts === T0);
    const nw = news2(fake); $("#v-preview").innerHTML = (nw && Object.keys(v).length ? `<div class="small" style="margin-bottom:6px">${newsChip(fake)} <span class="faint">updates as you type</span></div>` : "") + (Object.keys(v).length ? (al.length ? `<div class="ai-box" style="border-color:var(--urgent);background:var(--urgent-soft)"><b>These readings will flag:</b>${al.map(a => `<div class="small">${sevChip(a.tier)} ${esc(a.label)} — ${esc(a.detail)} <span class="faint">(${esc(a.rule)})</span></div>`).join("")}</div>` : `<div class="tag ok">Within configured parameters</div>`) : ""); };
  $("#vf").addEventListener("input", upd); $("#vf").addEventListener("change", upd);
}
function readVitals() { const v = {}; ["sbp", "dbp", "hr", "rr", "temp", "spo2", "bg", "pain", "wt"].forEach(k => { const x = $("#v-" + k); if (x && x.value !== "") v[k] = +x.value; }); const l = $("#v-loc"); if (l && l.value) v.loc = l.value; return v; }

function noteModal(rid, kind, raw, final, tplId) {
  S.noteDraft = { p: "nm", rid, kind, final: null };
  openModal("Nursing note", noteComposer("nm", rid, kind || noteKindsAllowed()[0]).replace('class="form panel-b"', 'class="form"'), "", true);
  if (raw) $("#nm-raw").value = raw;
  if (final) { $("#nm-final").value = final; if (tplId && $("#nm-tpl")) $("#nm-tpl").value = tplId; }
}
function notifyModal(rid, reason) {
  const r = S.res[rid];
  openModal("Provider or family notification", `<form class="form" data-form="notify" id="nf"><input type="hidden" id="n-rid" value="${rid}">
    <div><b>${esc(rname(r))}</b> <span class="mono faint">${esc(rloc(r))}</span></div>
    <div class="fgrid"><label class="field"><span>Notify</span><select id="n-to"><option>Provider</option><option>Family</option><option>DON</option></select></label>
    <label class="field"><span>Contact</span><select id="n-name"><option>${esc(r.physician.name)}</option>${(r.contacts || []).map(c => `<option>${esc(c.name)} (${esc(c.rel)})</option>`).join("")}<option>${esc(Object.values(S.staff).find(s => s.role === "DON")?.name || "DON")}</option></select></label>
    <label class="field"><span>Status</span><select id="n-status"><option value="pending">Called — awaiting response</option><option value="acknowledged">Spoke with — response received</option></select></label></div>
    <label class="field"><span>Reason</span><input type="text" id="n-reason" value="${esc(reason || "")}" required></label>
    <label class="field"><span>SBAR</span><textarea id="n-sbar" style="min-height:150px"></textarea></label>
    ${S.sample ? `<button type="button" class="btn" data-act="aisbar" data-rid="${rid}">${I.spark} Draft SBAR from chart</button>` : ""}
    <label class="field"><span>Response / new orders (if received)</span><input type="text" id="n-resp"></label>
    <div class="hint">Phone and contact details are shown on the resident profile; this records that the notification happened.</div></form>`,
    `<button class="btn" data-act="close">Cancel</button><button class="btn pri" type="submit" form="nf">Save notification</button>`);
}
function incidentModal(rid, kind) {
  openModal("Report incident / change in condition", `<form class="form" data-form="incident" id="if">
    <div class="fgrid"><label class="field"><span>Resident</span><select id="i-rid" required><option value="">Select resident…</option>${resOptions(rid || "")}</select></label>
    <label class="field"><span>Type</span><select id="i-kind">${INCIDENT_KINDS.map(k => `<option ${k === kind ? "selected" : ""}>${esc(k)}</option>`).join("")}</select></label>
    <label class="field"><span>Date & time</span><input type="datetime-local" id="i-when" value="${new Date(Date.now() - new Date().getTimezoneOffset() * MIN).toISOString().slice(0, 16)}"></label></div>
    <label class="field"><span>Short title</span><input type="text" id="i-title" placeholder="e.g. Unwitnessed fall in bathroom" required></label>
    <label class="field"><span>Assessment findings</span><textarea id="i-find" placeholder="What you observed and assessed"></textarea></label>
    <div><span class="label">Vital signs at time of event</span><div class="fgrid" style="margin-top:6px">${[["sbp", "SBP"], ["dbp", "DBP"], ["hr", "HR"], ["rr", "RR"], ["temp", "Temp"], ["spo2", "SpO₂"], ["bg", "BG"], ["pain", "Pain"]].map(([k, l]) => `<label class="field"><span>${l}</span><input type="number" step="0.1" id="iv-${k}"></label>`).join("")}</div></div>
    <label class="field"><span>Immediate interventions</span><textarea id="i-int"></textarea></label>
    <div><span class="label">Notifications made</span><div style="display:flex;gap:16px;flex-wrap:wrap;margin-top:6px"><label class="check"><input type="checkbox" id="i-np"> Provider</label><label class="check"><input type="checkbox" id="i-nf"> Family / representative</label><label class="check"><input type="checkbox" id="i-nd"> DON / supervisor</label></div><div class="hint">Unchecked notifications are added to the outstanding list.</div></div>
    <label class="field"><span>Follow-up assessments planned</span><input type="text" id="i-fu" placeholder="e.g. Neuro checks per protocol x 72 h"></label>
    <label class="field"><span>Outcome</span><input type="text" id="i-out" placeholder="Leave blank or write Pending if not yet known"></label>
    <label class="check"><input type="checkbox" id="i-abuse"> Possible abuse, neglect, mistreatment or injury of unknown origin — starts the 2-hour / 24-hour reporting clock</label>
    <label class="field"><span>Severity</span><select id="i-sev"><option value="attention">Attention required</option><option value="urgent">Urgent clinical review</option><option value="emergency">Emergency escalation (911 / transfer)</option></select></label>
    ${S.sample ? `<button type="button" class="btn" data-act="aiincident">${I.spark} Organize narrative & check for gaps</button>` : ""}<div id="i-ai"></div>
    <label class="check"><input type="checkbox" id="i-verify"> I verified every entry above.</label><div class="err" id="i-err"></div></form>`,
    `<button class="btn" data-act="close">Cancel</button><button class="btn pri" type="submit" form="if">Save report</button>`, true);
}
function giveModal(r, m, T) {
  const L = latestV(r); const ins = m.key === "lisp";
  openModal(ins ? "Sliding-scale insulin" : "Confirm administration", `<form class="form" data-form="give" id="gf" data-rid="${r.id}" data-mid="${m.id}" data-t="${T}">
    <div><b>${esc(m.name)} ${esc(m.dose)} ${esc(m.route)}</b> · ${T} · ${esc(rname(r))} <span class="mono faint">${esc(rloc(r))}</span></div>
    ${medFlags(r, m).map(f => `<div class="flag ${f.lvl}">⚠ ${esc(f.text)}</div>`).join("")}
    ${ins ? `<div class="fgrid"><label class="field"><span>Blood glucose (mg/dL)</span><input type="number" id="g-bg" value="${L.bg && Date.now() - L.bg.ts < 2 * H ? L.bg.v : ""}" required></label><label class="field"><span>Units given per scale</span><input type="number" id="g-units" min="0" required></label></div><div class="hint">Use the prescriber's scale on the order. The app doesn't calculate doses.</div>` : ""}
    <div class="wscan"><label class="field"><span>Scan wristband</span><input type="text" id="g-wrist" placeholder="Scan or type ${esc(wristCode(r))}" autocomplete="off"></label><button type="button" class="btn" data-act="scanfill" data-f="g-wrist" data-v="${esc(wristCode(r))}">📷 Demo scan</button></div>
    <div class="wscan"><label class="field"><span>Scan medication</span><input type="text" id="g-code" placeholder="Scan or type ${esc(medCode(r, m))}" autocomplete="off"></label><button type="button" class="btn" data-act="scanfill" data-f="g-code" data-v="${esc(medCode(r, m))}">📷 Demo scan</button></div>
    <div class="hint">A handheld barcode scanner types into these boxes like a keyboard. Demo scan fills the codes on file.</div>
    <div class="field"><span>5 rights</span><div style="display:flex;gap:6px 16px;flex-wrap:wrap">${["Resident", "Drug", "Dose", "Route", "Time"].map(x => `<label class="check"><input type="checkbox" id="g-r-${x.toLowerCase()}"> ${x}</label>`).join("")}</div></div>
    ${HIGH_ALERT.test(m.cls) ? `<div class="ai-box" style="background:var(--attn-soft);border-color:var(--attn-soft)"><b style="color:var(--attn)">High-alert medication — second nurse verifies</b><div class="fgrid"><label class="field"><span>Witness</span><select id="g-wit"><option value="">Choose…</option>${Object.values(S.staff).filter(x => x.active && x.id !== S.session.sid && ["RN", "LPN", "DON", "ADON", "Med Tech"].includes(x.role)).map(x => `<option>${esc(x.name)}</option>`).join("")}</select></label><label class="field"><span>Witness PIN (demo: any 4 digits)</span><input type="password" id="g-pin" inputmode="numeric" maxlength="4" autocomplete="off"></label></div></div>` : ""}
    <input type="hidden" id="g-ok" value="1"></form>`,
    `<button class="btn" data-act="close">Cancel</button><button class="btn pri" type="submit" form="gf">Document administered</button>`);
}
const MAR_REASONS = { Refused: ["Resident declined after explanation", "Resident asleep, refused when awakened", "Spat out medication"], Held: ["Hold parameter met", "Provider order to hold", "NPO for procedure", "Allergy conflict — awaiting clarification", "Order expired — awaiting renewal"], "Not available": ["Awaiting pharmacy delivery", "Not in cart — reordered"], Omitted: ["Resident out of facility", "Hospital transfer", "Other — see note"], Correction: ["Documented in error", "Wrong status selected"] };
function marDocModal(r, m, T, st) {
  if (st === "Not given") { openModal("Dose not given", `<form class="form" data-form="mardoc" id="mf" data-rid="${r.id}" data-mid="${m.id}" data-t="${T}">
    <div><b>${esc(m.name)} ${esc(m.dose)}</b> · ${T} · ${esc(rname(r))}</div>
    <label class="field"><span>What happened?</span><select id="md-st">${["Refused", "Held", "Not available", "Omitted"].map(s => `<option>${s}</option>`).join("")}</select></label>
    <label class="field"><span>Reason</span><select id="md-r">${MAR_REASONS.Refused.map(x => `<option>${esc(x)}</option>`).join("")}</select></label>
    <label class="field"><span>Details (optional)</span><textarea id="md-d" placeholder="What you tried, who you told"></textarea></label>
    <label class="check"><input type="checkbox" id="md-notify"> Add a provider call to the follow-up list</label></form>`, `<button class="btn" data-act="close">Cancel</button><button class="btn pri" type="submit" form="mf">Save</button>`);
    $("#md-st").addEventListener("change", e => { $("#md-r").innerHTML = MAR_REASONS[e.target.value].map(x => `<option>${esc(x)}</option>`).join(""); }); return; }
  const reasons = { Refused: ["Resident declined after explanation", "Resident asleep, refused when awakened", "Spat out medication"], Held: ["Hold parameter met", "Provider order to hold", "NPO for procedure", "Allergy conflict — awaiting clarification", "Order expired — awaiting renewal"], "Not available": ["Awaiting pharmacy delivery", "Not in cart — reordered"], Omitted: ["Resident out of facility", "Hospital transfer", "Other — see note"], Correction: ["Documented in error", "Wrong status selected"] }[st] || [];
  openModal(st === "Correction" ? "Correct documentation" : `Document: ${st}`, `<form class="form" data-form="mardoc" id="mf" data-rid="${r.id}" data-mid="${m.id}" data-t="${T}">
    <div><b>${esc(m.name)} ${esc(m.dose)}</b> · ${T} · ${esc(rname(r))}</div>
    ${st === "Correction" ? `<label class="field"><span>Corrected status</span><select id="md-st">${["Administered", "Refused", "Held", "Not available", "Omitted"].map(s => `<option>${s}</option>`).join("")}</select></label>` : `<input type="hidden" id="md-st" value="${st}">`}
    <label class="field"><span>Reason (required)</span><select id="md-r">${reasons.map(x => `<option>${esc(x)}</option>`).join("")}</select></label>
    <label class="field"><span>Details</span><textarea id="md-d" placeholder="Add specifics, e.g. interventions tried, who was notified"></textarea></label>
    ${st !== "Correction" ? `<label class="check"><input type="checkbox" id="md-notify"> Add provider notification to the outstanding list</label>` : ""}</form>`,
    `<button class="btn" data-act="close">Cancel</button><button class="btn pri" type="submit" form="mf">Save</button>`);
}
function prnModal(rid) {
  const r = S.res[rid]; const prns = (r.meds || []).filter(m => m.prn && m.status === "active");
  openModal("Give PRN medication", `<form class="form" data-form="prn" id="pf" data-rid="${rid}"><div><b>${esc(rname(r))}</b> <span class="mono faint">${esc(rloc(r))}</span></div>
    <label class="field"><span>PRN order</span><select id="p-mid">${prns.map(m => `<option value="${m.id}">${esc(m.name)} ${esc(m.dose)} ${esc(m.route)} — ${esc(m.indication)}</option>`).join("")}</select></label>
    <div id="p-flags"></div>
    <div class="fgrid"><label class="field"><span>Reason / indication</span><input type="text" id="p-reason" required placeholder="e.g. pain R hip"></label><label class="field"><span>Pain score (if for pain)</span><input type="number" id="p-pain" min="0" max="10"></label></div>
    <label class="check"><input type="checkbox" id="p-ok"> Checked last dose time and that the indication matches the order.</label>
    <div class="hint">A PRN effectiveness reassessment task is created for 60 minutes from now.</div></form>`,
    `<button class="btn" data-act="close">Cancel</button><button class="btn pri" type="submit" form="pf">Document PRN given</button>`);
  const upd = () => { const m = r.meds.find(x => x.id === $("#p-mid").value); const last = Object.values(S.mar).filter(x => x.rid === rid && x.medId === m.id).sort((a, b) => b.ts - a.ts)[0];
    $("#p-flags").innerHTML = medFlags(r, m).map(f => `<div class="flag ${f.lvl}">⚠ ${esc(f.text)}</div>`).join("") + (last ? `<div class="flag warn">Last given ${fmtT(last.ts)} (${ago(last.ts)}) by ${esc(last.by)}</div>` : ""); };
  $("#p-mid").addEventListener("change", upd); upd();
}
function completeModal(t) {
  const r = S.res[t.rid];
  openModal("Complete task", `<form class="form" data-form="complete" id="cf" data-id="${t.id}"><div><b>${esc(t.title)}</b><div class="small muted">${esc(rname(r))} · ${esc(t.type)} · due ${fmtT(taskDue(t))}</div></div>
    <label class="field"><span>What happened</span><select id="c-out">${TASK_OUTCOMES.map(o => `<option>${o}</option>`).join("")}</select></label>
    <label class="field" id="c-why-wrap" hidden><span>Reason (required)</span><select id="c-why"></select></label>
    <label class="field"><span id="c-doc-l">Documentation (required)</span><textarea id="c-doc" placeholder="What was done and what you found"></textarea></label>
    <div class="hint" id="c-rev" hidden>This goes to the nurse review list. The task is not marked as completed.</div>
    ${t.type === "Vital signs" || t.type === "Blood glucose" ? `<div class="hint">Record the actual readings with <button type="button" class="btn sm" data-act="vitals" data-rid="${t.rid}">Record vitals</button> so trends and alerts update.</div>` : ""}
    <div class="err" id="c-err"></div></form>`, `<button class="btn" data-act="close">Cancel</button><button class="btn pri" type="submit" form="cf" id="c-go">Mark complete</button>`);
  const sync = () => { const o = $("#c-out").value, other = o !== "Completed"; $("#c-why-wrap").hidden = !other; $("#c-rev").hidden = !other; $("#c-why").innerHTML = (TASK_REASONS[o] || []).map(x => `<option>${esc(x)}</option>`).join(""); $("#c-doc-l").textContent = other ? "Details (optional)" : "Documentation (required)"; $("#c-go").textContent = other ? "Save and send for review" : "Mark complete"; };
  $("#c-out").addEventListener("change", sync); sync();
}
function taskMoreModal(t) {
  const r = S.res[t.rid], mg = canManageTask(); const staff = Object.values(S.staff).filter(x => x.active && x.role !== "Administrator").sort((a, b) => a.name.localeCompare(b.name));
  const acts = [...(taskOcc(t, "started") ? [] : [["start", "Start now (in progress)"]]), ["escalate", "Escalate to the nurse"], ...(mg ? [["defer", "Defer to a later time today"], ["transfer", "Transfer to someone else"], ["cancel", "Cancel this task"]] : [])];
  openModal("Task actions", `<form class="form" data-form="taskact" id="taf" data-id="${t.id}"><div><b>${esc(t.title)}</b><div class="small muted">${esc(rname(r))} · ${esc(taskStatus(t))} · due ${fmtT(taskDue(t))} · ${esc(t.assignee || "Unassigned")}</div></div>
    <label class="field"><span>Action</span><select id="ta-act">${acts.map(([k, l]) => `<option value="${k}">${l}</option>`).join("")}</select></label>
    <label class="field" id="ta-time-w" hidden><span>New time today</span><input type="time" id="ta-time"></label>
    <label class="field" id="ta-to-w" hidden><span>Transfer to</span><select id="ta-to">${staff.map(x => `<option>${esc(x.name)}</option>`).join("")}</select></label>
    <label class="field" id="ta-why-w"><span>Reason (required)</span><textarea id="ta-why" rows="2" maxlength="300"></textarea></label>
    ${mg ? "" : `<div class="hint">Deferring, transferring or cancelling a task is done by the nurse. Escalate if this task cannot be done as planned.</div>`}
    <div class="err" id="ta-err"></div></form>`, `<button class="btn" data-act="close">Close</button><button class="btn pri" type="submit" form="taf">Save</button>`);
  const sync = () => { const a = $("#ta-act").value; $("#ta-time-w").hidden = a !== "defer"; $("#ta-to-w").hidden = a !== "transfer"; $("#ta-why-w").hidden = a === "start"; };
  $("#ta-act").addEventListener("change", sync); sync();
}
function taskReviewModal(t) {
  const r = S.res[t.rid], d = taskDoneRec(t), e = taskOcc(t, "escalated");
  openModal("Nurse review", `<form class="form" data-form="taskreview" id="trf" data-id="${t.id}"><div><b>${esc(t.title)}</b><div class="small muted">${esc(rname(r))} · ${esc(t.type)} · due ${fmtT(taskDue(t))}</div></div>
    <div class="ai-box">${d && d.status && d.status !== "Completed" ? `<div><b>${esc(d.status)}</b> · ${esc(d.reason || "")}</div><div class="small muted">${esc(d.by)} · ${fmtT(d.ts)}${d.doc ? " · “" + esc(d.doc) + "”" : ""}</div>` : ""}${e && !e.resolved ? `<div><b>Escalated</b> · ${esc(e.reason)}</div><div class="small muted">${esc(e.by)} · ${fmtT(e.ts)}</div>` : ""}</div>
    <label class="field"><span>Your review and what happens next (required)</span><textarea id="tr-note" rows="3" maxlength="400" placeholder="e.g. Re-offered at 2 p.m. and accepted. Care plan approach still fits."></textarea></label>
    <div class="err" id="tr-err"></div></form>`, `<button class="btn" data-act="close">Cancel</button><button class="btn pri" type="submit" form="trf">Mark reviewed</button>`);
}
function newTaskModal(rid) {
  const nurses = Object.values(S.staff).filter(s => s.active && !["Administrator"].includes(s.role));
  openModal("New task", `<form class="form" data-form="newtask" id="tf"><label class="field"><span>Resident</span><select id="t-rid" required><option value="">Select resident…</option>${resOptions(rid || "")}</select></label>
    <div class="fgrid"><label class="field"><span>Type</span><select id="t-type">${TASK_TYPES.map(t => `<option>${t}</option>`).join("")}</select></label>
    <label class="field"><span>Due</span><input type="time" id="t-due" value="${hhmm(Date.now() + H)}" required></label>
    <label class="field"><span>Priority</span><select id="t-pri"><option>Routine</option><option>High</option><option>Urgent</option></select></label></div>
    <label class="field"><span>Task</span><input type="text" id="t-title" required placeholder="e.g. Recheck BP in 1 hour"></label>
    <div class="fgrid"><label class="field"><span>Assign to</span><select id="t-as">${nurses.map(s => `<option ${s.name === S.session.name ? "selected" : ""}>${esc(s.name)}</option>`).join("")}</select></label>
    <label class="field"><span>Repeat</span><select id="t-rec"><option value="0">Today only</option><option value="1">Every day</option></select></label></div></form>`,
    `<button class="btn" data-act="close">Cancel</button><button class="btn pri" type="submit" form="tf">Create task</button>`);
}

// ======================================================================
// AI
// ======================================================================
const AI_RULES = `You support licensed nurses in a skilled nursing facility. All resident data is FICTIONAL demonstration data.
Hard rules: use only facts provided. Never invent assessments, vital signs, findings, interventions, doses, times, or outcomes. Never diagnose, prescribe, change, or discontinue medications or orders. Frame concerns as observations for nursing judgment and provider evaluation.`;
async function aiCall(input, opts = {}) {
  if (!S.sample) throw { code: "not_granted" };
  try { audit("Used AI assistant", opts.target || "", opts.purpose || ""); return await (opts.json ? S.sample.json(input, opts.o || {}) : S.sample(input, opts.o || {})); }
  catch (e) { const c = e && e.code; toast(c === "rate_limited" ? "The AI assistant is busy. Wait a moment and try again." : c === "not_granted" ? "AI isn't enabled for this page view." : "The AI draft couldn't be completed. Write it directly or try again.", true); throw e; }
}
function resSummary(r, full = true) { const L = latestV(r);
  return { id: r.id, name: rname(r), room: rloc(r), hall: hallName(r.hall), age: age(r.dob), code: r.code, allergies: r.allergies, diagnoses: r.dx, diet: r.diet, mobility: r.mobility, fallRisk: r.fallRisk, cognition: r.cognition, behavior: r.behavior, baselineLOC: r.baseline.loc,
    latestVitals: Object.fromEntries(Object.entries(L).map(([k, v]) => [k, `${v.v} (${fmtDT(v.ts)})`])), flags: alertsFor(r).map(a => `${sevName[a.tier]}: ${a.label} ${a.detail}`),
    meds: full && can("meds") ? (r.meds || []).filter(m => m.status === "active").map(m => `${m.name} ${m.dose} ${m.route} ${m.prn ? "PRN " + m.indication : m.freq + " " + (m.times || []).join("/")}`) : "not available to this role",
    treatments: (r.treatments || []).map(t => t.text), pendingOrders: (r.orders || []).filter(o => !o.verified).map(o => o.text), pendingLabs: (r.labs || []).filter(l => l.status === "Pending").map(l => l.test) }; }
function recentActivity(r, hours = 24) { const from = Date.now() - hours * H;
  return { notes: S.events.filter(e => e.rid === r.id && e.ts > from && e.type === "note").map(e => `${fmtDT(e.ts)} ${e.data.kind}: ${e.data.text}`), incidents: S.events.filter(e => e.rid === r.id && e.ts > from && e.type === "incident").map(e => `${fmtDT(e.ts)} ${e.data.kind}: ${e.data.title}. Findings: ${e.data.findings}. Interventions: ${e.data.interventions}. Outcome: ${e.data.outcome}`),
    notifications: S.events.filter(e => e.rid === r.id && e.ts > from && e.type === "notify").map(e => `${fmtDT(e.ts)} ${e.data.to} — ${e.data.reason} (${e.data.status}${e.data.response ? ": " + e.data.response : ""})`),
    medsToday: can("meds") ? Object.values(S.mar).filter(m => m.rid === r.id).map(m => `${m.slot} ${m.med}: ${m.status}${m.reason ? " (" + m.reason + ")" : ""}${m.effect ? " effect: " + m.effect : ""}`) : "not available to this role",
    vitals: vitalsSorted(r).filter(v => v.ts > from).map(v => `${fmtDT(v.ts)} ` + VK.filter(k => v[k] != null).map(k => `${k}=${v[k]}`).join(", ")),
    tasks: tasksList().filter(t => t.rid === r.id).map(t => `${t.title} due ${fmtT(taskDue(t))}: ${taskDoneRec(t) ? "done — " + taskDoneRec(t).doc : taskState(t)}`) }; }
function aiTools() {
  const findRes = id => { const r = S.res[String(id)] || Object.values(S.res).find(x => rname(x).toLowerCase() === String(id).toLowerCase() || rloc(x) === String(id)); if (!r) throw new Error("No resident with that id, name or room."); return r; };
  const hallArg = h => resolveHall(h);
  return [
    { name: "list_residents", description: "List residents (id, name, room, hall, code status, highest flag). Optional hall like '100'.", inputSchema: { type: "object", properties: { hall: { type: "string" } } }, execute: i => residents(hallArg(i.hall)).map(r => ({ id: r.id, name: rname(r), room: rloc(r), hall: r.hall, code: r.code, topFlag: alertsFor(r)[0] ? `${sevName[alertsFor(r)[0].tier]}: ${alertsFor(r)[0].label} ${alertsFor(r)[0].detail}` : "none" })) },
    { name: "get_resident", description: "Full chart summary for one resident: diagnoses, allergies, latest vitals, flags, meds (if permitted), orders, labs. Accepts id (r001), full name, or room (101-A).", inputSchema: { type: "object", properties: { resident: { type: "string" } }, required: ["resident"] }, execute: i => resSummary(findRes(i.resident)) },
    { name: "recent_activity", description: "Notes, incidents, notifications, today's meds, vitals and tasks for one resident over the past N hours (default 12).", inputSchema: { type: "object", properties: { resident: { type: "string" }, hours: { type: "number" } }, required: ["resident"] }, execute: i => recentActivity(findRes(i.resident), Math.min(72, +i.hours || 12)) },
    { name: "list_alerts", description: "Active rule-based clinical flags (tier, resident, finding, rule). Optional hall.", inputSchema: { type: "object", properties: { hall: { type: "string" } } }, execute: i => allAlerts(hallArg(i.hall)).slice(0, 60).map(a => ({ level: sevName[a.tier], resident: rname(S.res[a.rid]), room: rloc(S.res[a.rid]), finding: `${a.label}: ${a.detail}`, rule: a.rule, when: fmtDT(a.ts) })) },
    { name: "list_tasks", description: "Today's tasks with due time, status (open/soon/overdue/done), assignee. Optional hall and status filter.", inputSchema: { type: "object", properties: { hall: { type: "string" }, status: { type: "string", enum: ["outstanding", "overdue", "done", "all"] } } }, execute: i => tasksList(hallArg(i.hall)).filter(t => i.status === "all" ? true : i.status === "done" ? taskDoneRec(t) : i.status === "overdue" ? taskState(t) === "overdue" : !taskDoneRec(t)).slice(0, 80).map(t => ({ task: t.title, resident: rname(S.res[t.rid]), room: rloc(S.res[t.rid]), due: fmtT(taskDue(t)), status: taskState(t), priority: t.priority, assignee: t.assignee })) },
    ...(can("meds") ? [{ name: "medpass_status", description: "Medication pass for a hall at a pass time (HH:MM, default current): each dose with status and safety flags.", inputSchema: { type: "object", properties: { hall: { type: "string" }, time: { type: "string" } }, required: ["hall"] }, execute: i => { const T = passTimes().includes(i.time) ? i.time : currentPass(); return { passTime: T, doses: passItems(hallArg(i.hall), T).map(x => ({ resident: rname(x.r), room: rloc(x.r), med: `${x.m.name} ${x.m.dose} ${x.m.route}`, status: x.st, flags: medFlags(x.r, x.m).map(f => f.text) })) }; } }] : []),
    { name: "survey_readiness", description: "Current survey-readiness findings mapped to CMS F-tags (notification of changes, falls, care plans, wounds, pharmacy/MAR, psychotropics, abuse reporting, pain, labs, med pass observation, infection control rounds, staffing). Optional resident id/name/room to filter. Use for any compliance, survey, 'what would a surveyor find' or F-tag question.", inputSchema: { type: "object", properties: { resident: { type: "string" } } }, execute: i => { let F = complianceFindings(); if (i.resident) { const r = S.res[String(i.resident)] || Object.values(S.res).find(x => rname(x).toLowerCase() === String(i.resident).toLowerCase() || rloc(x) === String(i.resident)); if (r) F = F.filter(f => f.rid === r.id); }
      return { counts: { highRisk: F.filter(f => f.sev === 3).length, fixToday: F.filter(f => f.sev === 2).length, review: F.filter(f => f.sev === 1).length }, findings: F.slice(0, 50).map(f => ({ tag: f.tag, level: SURV_SEV[f.sev], issue: f.title, detail: f.detail, resident: f.rid ? `${rname(S.res[f.rid])} ${rloc(S.res[f.rid])}` : "facility" })) }; } },
    { name: "search_knowledge_hub", description: "Search the facility's Knowledge Hub, RN/LPN and STNA duty guides, step-by-step processes (admission, fall, incident report, change in condition, transfer, med error, abuse reporting, refusal, discharge) and facility quick facts. Returns matching entries with full text. Use it for any policy, process or 'how do we' question.", inputSchema: { type: "object", properties: { query: { type: "string" } }, required: ["query"] }, execute: i => { const words = String(i.query || "").toLowerCase().split(/\W+/).filter(w => w.length > 2);
      const docs = [...allHubCards().map(([id, c, t, b]) => ({ type: "Knowledge Hub", title: (S.hub[id] && S.hub[id].title) || t, text: hubText(id, b) })), ...Object.values(LEARN_DUTIES).flatMap(d => d.sections.map(([id, t, b]) => ({ type: d.title, title: t, text: hubText(id, b) }))), ...LEARN_PROCESSES.map(([id, t, w, a, b]) => ({ type: "Process", title: t, text: hubText(id, b) })), ...allTemplates().map(t => ({ type: "Note template", title: t.title, text: t.body })), { type: "Facility quick facts", title: "Phone numbers and locations", text: FACTS.map(([k, l]) => `${l}: ${(S.hub.facts || {})[k] || "not set"}`).join("\n") }];
      const scored = docs.map(d => ({ d, n: words.filter(w => (d.title + " " + d.text).toLowerCase().includes(w)).length + (words.some(w => d.title.toLowerCase().includes(w)) ? 2 : 0) })).filter(x => x.n).sort((a, b) => b.n - a.n).slice(0, 4);
      return { note: "Facility starter content; facility policy wins where it differs.", results: scored.map(x => x.d) }; } },
    ...(can("meds") ? [{ name: "plan_med_pass", description: "Builds the prioritized order for a med pass: numbered stops (assess-first residents, time-critical doses, check-vitals-first, meal-timed, routine), give-by times, doses to clarify before giving, supplies to bring, and missed doses from earlier passes. Use for any 'organize / prioritize / plan my med pass' request.", inputSchema: { type: "object", properties: { hall: { type: "string" }, time: { type: "string" } }, required: ["hall"] }, execute: i => { const h = resolveHall(i.hall || S.hall); const T = passTimes().includes(i.time) ? i.time : currentPass(); const P = buildPlan(h, T); const mu = missedAndUpcoming(h);
      return { hall: hallName(h), pass: T, estimatedMinutes: P.minutes, stops: P.stops.map(st => ({ stop: st.n, group: PLAN_SECTIONS[st.section], room: rloc(st.r), resident: rname(st.r), assessFirst: st.urgent ? st.urgent.label + ": " + st.urgent.detail : null, doses: st.doses.map(d => ({ med: `${d.m.name} ${d.m.dose} ${d.m.route}`, priority: d.p.badges.map(b => b.t + ": " + b.d), giveBy: d.p.tc ? fmtT(d.p.giveBy) : null, doNotGive: d.fl.filter(f => f.lvl === "block").map(f => f.text) })) })), bring: P.prep.map(x => `${x[0]} ${x[1]} (${x[2]})`), missedEarlier: mu.missed.map(d => `${d.T} ${d.m.name} — ${rloc(d.r)} ${rname(d.r)}`), laterTimeCritical: mu.later.map(d => `${d.T} ${d.m.name} — ${rloc(d.r)}`) }; } }] : []),
    { name: "pending_items", description: "Outstanding provider/family notifications, unverified orders, pending labs, PRN effectiveness due.", execute: () => ({ notifications: S.events.filter(e => e.type === "notify" && e.data.status === "pending").map(e => `${rname(S.res[e.rid])} ${rloc(S.res[e.rid])}: ${e.data.to} — ${e.data.reason}`), orders: residents().flatMap(r => (r.orders || []).filter(o => !o.verified).map(o => `${rname(r)}: ${o.text}`)), labs: residents().flatMap(r => (r.labs || []).filter(l => l.status === "Pending").map(l => `${rname(r)}: ${l.test}`)), prnEffect: can("meds") ? prnPending().map(p => `${rname(S.res[p.rid])}: ${p.med} at ${fmtT(p.ts)}`) : [] }) },
  ];
}
async function sendChat(text) {
  if (!text.trim() || S.chatBusy) return;
  S.chat.push({ role: "user", content: text.trim() }); S.chatBusy = true; refreshChats();
  if (!S.sample) { let ans; try { ans = copilotLocal(text); } catch (e) { console.warn(e); ans = "I could not read the records for that just now."; } S.chat.push({ role: "assistant", content: ans }); S.chatBusy = false; refreshChats(); return; }
  const ctxR = S.view === "ask" ? S.res[S.askRid] : S.view.startsWith("r-") ? S.res[S.view.slice(2)] : null;
  const ctx = ctxR ? `The nurse is asking in the context of ${rname(ctxR)} (${ctxR.id}, room ${rloc(ctxR)}) — check this resident's chart with the tools when relevant.` : S.view.startsWith("hall-") ? `The nurse is viewing ${hallName(S.view.slice(5))}.` : S.view === "medpass" ? `The nurse is in the middle of the ${S.passTime || currentPass()} med pass on ${hallName(S.hall)}.` : "";
  const sys = `${AI_RULES}\nYou are "Ask AI" inside Facet Care, a quick-reference helper for nurses on the floor. Signed-in user: ${S.session.name}, ${S.session.role}; tools return only what this role may see. ${ctx} Now: ${fmtDT(Date.now())}, ${shiftNow().name} shift.
Two kinds of questions:
1) Medications and conditions (general knowledge): give concise nursing reference information — what it's for, what to check before giving (e.g. apical pulse, BP, blood sugar, INR, swallowing), common and serious side effects, key interactions, administration tips (with food, crush or not, timing), signs to report. Start that part with "General reference:" and end with one short line: "Confirm with your drug reference, pharmacist or provider."
2) Residents, tasks, alerts, med pass: always look up the chart with the tools first and answer only from it. If a resident is in context, check their allergies, latest relevant vitals and hold parameters for medication questions.
3) Facility processes, duties and "how do we…" questions: search the Knowledge Hub with the search_knowledge_hub tool and answer from it, naming the hub entry.
Never recommend starting, stopping, changing or holding a dose beyond what the existing order's parameters say; suggest calling the provider instead. When drafting a note, SBAR or handoff, label it a draft to review and save in Notes, Notify or Handoff. Write for a busy nurse: plain words, short bullets, no long intros.`;
  const msgs = S.chat.slice(-12).filter(m => m.content).map(m => ({ role: m.role, content: m.content }));
  while (msgs.length && msgs[0].role !== "user") msgs.shift();
  msgs[0] = { role: "user", content: sys + "\n\nNurse: " + msgs[0].content };
  const live = { role: "assistant", content: "", live: true }; S.chat.push(live); refreshChats();
  try { const res = await aiCall(msgs, { purpose: "Ask AI", o: { tools: aiTools(), onText: ({ text }) => { live.content = text; refreshChats(); } } }); live.content = res.text; }
  catch (e) { live.content = "I couldn't complete that request. " + (e && e.code === "tools_unavailable" ? "This view can't run the assistant's data tools." : "Please try again."); }
  live.live = false; S.chatBusy = false; refreshChats();
}
function renderDrawer() {
  if (!S.drawerOpen) { $("#drawer").innerHTML = ""; return; }
  const prev = $("#chat-in-d") ? $("#chat-in-d").value : "";
  $("#drawer").innerHTML = `<aside class="drawer" aria-label="Ask AI"><div class="drawer-h">${I.chat.replace("<svg", '<svg width="22" height="22" style="color:var(--accent)"')}<div><b>Ask AI</b><div class="faint tiny">Meds, conditions and your residents</div></div><div style="margin-left:auto;display:flex;gap:4px">${S.chat.length ? `<button class="btn ghost sm" data-act="newchat">New</button>` : ""}<button class="btn ghost sm" data-act="drawer" aria-label="Close">${I.x}</button></div></div>${chatBox("d")}</aside>`;
  const ta = $("#chat-in-d"); if (ta) { ta.value = prev; ta.focus(); }
  const lg = $("#chatlog-d"); if (lg) lg.scrollTop = 1e9;
}
function closeDrawer() { S.drawerOpen = false; renderDrawer(); }

// ======================================================================
// Actions (delegated)
// ======================================================================
const ACT = {
  copilotq: el => sendChat(el.dataset.q),
  beginshift: async () => { const sh = shiftNow(), id = S.session.sid + "_" + shiftKeyNow(); if (await write(db => db.doc("shiftstart/" + id).set({ sid: S.session.sid, by: S.session.name, role: S.session.role, hall: myHall(), shift: sh.name, day: todayKey(sh.start), ts: Date.now() }), "Shift begun. Have a good one.")) audit("Began shift after the briefing", hallName(myHall()), sh.name); },
  concernnew: el => concernModal(el.dataset.rid || (S.view.startsWith("r-") ? S.view.slice(2) : "")),
  concernack: async el => { const c = (S.concerns || {})[el.dataset.id]; if (!c || !canTriage()) return; if (await write(db => db.doc("concerns/" + el.dataset.id).update({ status: c.status === "New" ? "Acknowledged" : c.status, ackBy: S.session.name, ackAt: Date.now(), history: [...(c.history || []), { what: "Acknowledged", by: S.session.name, ts: Date.now() }] }), "Acknowledged. The reporter can see you have it.")) audit("Acknowledged a concern", rname(S.res[c.rid]), c.kind); },
  concernesc: async el => { const c = (S.concerns || {})[el.dataset.id]; if (!c || !canTriage()) return; if (await write(db => db.doc("concerns/" + el.dataset.id).update({ status: "Escalated to RN", history: [...(c.history || []), { what: "Escalated to RN", by: S.session.name, ts: Date.now() }] }), "Escalated to the RN")) audit("Escalated a concern to the RN", rname(S.res[c.rid]), c.kind); },
  concernres: el => { const c = (S.concerns || {})[el.dataset.id]; if (!c || !canTriage()) return; openModal("Record follow-up", `<form class="form" data-form="concernfollow" id="cff" data-id="${esc(el.dataset.id)}"><div class="small muted">${esc(c.kind)} · ${esc(rname(S.res[c.rid]))} · reported by ${esc(c.by)}</div><div class="small">${esc(c.text)}</div><label class="field"><span>What you assessed and did</span><textarea id="cf-note" rows="3" maxlength="500" required placeholder="Your own assessment and actions. Chart the clinical note in the resident record."></textarea></label><label class="chk"><input type="checkbox" id="cf-done" checked> This concern is resolved</label></form>`, `<button class="btn" data-act="close">Cancel</button><button class="btn pri" type="submit" form="cff">Save follow-up</button>`); },
  arrived: () => { try { localStorage.setItem("fc_arrived_" + S.session.sid, todayKey()); } catch {} render(); },
  anhall: el => { S.anHall = el.dataset.k; render(); },
  calweek: el => { S.calWeek = Math.max(0, Math.min(5, (S.calWeek || 0) + (+el.dataset.d))); S.calSugg = null; render(); },
  caloverlay: () => { S.calOverlay = !S.calOverlay; render(); },
  calbrush: el => { S.calBrush = el.dataset.k; render(); },
  calpaint: el => calPaint([[+el.dataset.d, +el.dataset.h]]),
  calpaintday: el => calPaint(Array.from({ length: CAL_H1 - CAL_H0 }, (_, i) => [+el.dataset.d, CAL_H0 + i])),
  calfind: () => { const start = weekStart(S.calWeek || 0), wk = todayKey(start), days = Array.from({ length: 7 }, (_, i) => todayKey(start + i * DAY)), list = calFindTime(wk, days); S.calSugg = { wk, list }; toast(list.length ? `Found ${list.length} time${list.length === 1 ? "" : "s"} when all leaders are free` : "No shared free hour left this week. Try the next week.", !list.length); render(); },
  calbook: async el => { const h = +el.dataset.h, others = leaders3().filter(p => p.id !== S.session.sid).map(p => p.id);
    if (await write(db => db.doc("calendar/" + uid("c")).set({ sid: S.session.sid, by: S.session.name, date: el.dataset.date, start: pad(h) + ":00", end: pad(h + 1) + ":00", kind: "meet", title: "Leadership sync", with: others, ts: Date.now() }), "Leadership sync booked on all three calendars")) { S.calSugg = null; audit("Booked a leadership sync", el.dataset.date, pad(h) + ":00"); render(); } },
  calnew: () => calEventModal(),
  calev: el => { const e = calEvents().find(x => x.id === el.dataset.id); if (!e) return; openModal(e.title, `<div class="kv"><div><span class="label">When</span><b>${esc(fmtD(e.date))} · ${esc(e.start)} to ${esc(e.end)}</b></div><div><span class="label">Type</span><b>${esc(CAL_KINDS[e.kind] || "Meeting")}</b></div>${e.where ? `<div><span class="label">Where</span><b>${esc(e.where)}</b></div>` : ""}<div><span class="label">Organiser</span><b>${esc(e.by || staffName(e.sid))}</b></div>${(e.with || []).length ? `<div style="grid-column:1/-1"><span class="label">With</span><b>${esc(e.with.map(staffName).join(", "))}</b></div>` : ""}</div>`, `<button class="btn" data-act="close">Close</button>${e.sid === S.session.sid ? `<button class="btn" data-act="calcancel" data-id="${esc(e.id)}">Cancel this event</button>` : ""}`); },
  calcancel: async el => { const e = calEvents().find(x => x.id === el.dataset.id); if (!e || e.sid !== S.session.sid) return; if (await write(db => db.doc("calendar/" + e.id).update({ cancelled: true }), "Event cancelled")) closeModal(); },
  goalnew: () => openModal("Add a goal", `<form class="form" data-form="goalsave" id="gof"><label class="field"><span>Goal</span><input type="text" id="go-title" maxlength="100" required placeholder="e.g. Wound care certification"></label><label class="field"><span>Note (optional)</span><input type="text" id="go-note" maxlength="140" placeholder="e.g. Course 2 of 5"></label></form>`, `<button class="btn" data-act="close">Cancel</button><button class="btn pri" type="submit" form="gof">Add goal</button>`),
  goalpct: async el => { const g = myGoals().find(x => x.id === el.dataset.id); if (g) await write(db => db.doc("goals/" + g.id).update({ pct: +el.value }), "Progress saved"); },
  goaldone: async el => { const g = myGoals().find(x => x.id === el.dataset.id); if (g) await write(db => db.doc("goals/" + g.id).update({ archived: true }), "Goal removed"); },
  pathedit: () => { const p = myGoals().find(g => g.kind === "path") || { steps: [], now: 0 }; openModal("My path", `<form class="form" data-form="pathsave" id="paf"><label class="field"><span>Steps, in order, separated by commas</span><input type="text" id="pa-steps" maxlength="200" required value="${esc((p.steps || []).join(", "))}" placeholder="STNA, LPN, RN, Charge nurse"></label><label class="field"><span>Which step are you on now? (1 for the first)</span><input type="number" id="pa-now" min="1" max="8" value="${(p.now || 0) + 1}"></label></form>`, `<button class="btn" data-act="close">Cancel</button><button class="btn pri" type="submit" form="paf">Save path</button>`); },
  briefown: async el => { if (!can("tasks")) return; const e = briefData().ex.find(x => x.key === el.dataset.k); if (!e || e.owner) return; const id = uid("k");
    if (await write(db => db.doc("tasks/" + id).set({ id, ...(e.rid ? { rid: e.rid } : {}), hall: e.hall || null, title: `${e.kind}: ${e.text}`.slice(0, 160), type: "Assessment", due: hhmm(Math.min(Date.now() + 2 * H, slotTs("23:59"))), priority: e.sev >= 2 ? "Urgent" : "High", assignee: S.session.name, recurring: false, date: todayKey(), done: {}, createdBy: by(), createdAt: Date.now(), brief: e.key }), "It's yours. A follow-up task was added to your list.")) audit("Took ownership from the morning brief", e.rid ? rname(S.res[e.rid]) : hallName(e.hall), e.kind); },
  tracer: el => { const e = S.events.find(x => x.id === el.dataset.id); if (e) tracerModal(e); },
  slashfill: el => { const i = $("#msg-text"); if (i) { i.value = el.dataset.t; i.focus(); } },
  dmstart: el => { if (!el.value) return; S.msgCh = dmId(S.session.sid, el.value); S.msgSummary = null; render(); setTimeout(() => { const i = $("#msg-text"); if (i) i.focus(); }, 60); },
  msgtask: el => { const m = (S.msgs || []).find(x => x.id === el.dataset.id); if (m && can("tasks")) msgTaskModal(m); },
  msgpin: async el => { const m = (S.msgs || []).find(x => x.id === el.dataset.id); if (!m || !(isLeader() || ["RN", "LPN"].includes(S.session.role))) return; await write(db => db.doc("msgs/" + m.id).update({ pinned: !m.pinned }), m.pinned ? "Unpinned" : "Pinned for this channel"); },
  msgesc: async el => { const m = (S.msgs || []).find(x => x.id === el.dataset.id); if (!m || isDm(m.ch)) return; const hall = String(m.ch).startsWith("hall-") ? m.ch.slice(5) : null;
    if (await write(async db => { await db.doc("desk/" + uid("d")).set({ cat: "Other", pri: "High", text: `From ${m.by}: ${m.text}`.slice(0, 2000), sid: S.session.sid, by: S.session.name, anon: false, ts: Date.now(), status: "Open", replies: [], from: "message", msg: m.id, hall }); await db.doc("msgs/" + uid("m")).set({ ch: m.ch, sid: S.session.sid, by: S.session.name, text: ("Escalated to the DON & ADON Desk: " + m.text).slice(0, 800), ts: Date.now(), urgent: true, esc: true }); }, "Escalated to the DON & ADON Desk")) audit("Escalated a message", hall ? hallName(hall) : "Facility", String(m.text).slice(0, 120)); },
  navgrp: el => { const st = navGroups(), g = el.dataset.g; st[g] = el.getAttribute("aria-expanded") !== "true"; saveNavGroups(st); render(); },
  fpfilter: el => { S.fpFilter = el.dataset.k; render(); },
  avweek: el => { S.avWeek = Math.max(0, Math.min(7, (S.avWeek || 0) + (+el.dataset.d))); render(); },
  briefcopy: async () => { try { await navigator.clipboard.writeText(briefText(briefData(), true)); toast("Brief copied"); } catch { toast("Copy isn't available in this browser. Use Print instead.", true); } },
  briefprint: () => { const w = window.open("", "_blank"); if (!w) return toast("Allow pop-ups to print the brief.", true); w.document.write(briefPrintHtml()); w.document.close(); w.focus(); w.print(); },
  briefshare: async () => { if (roleKind() !== "leader") return; const B = briefData(), day = new Date().toLocaleDateString([], { weekday: "long", month: "short", day: "numeric" });
    if (await write(db => db.doc("posts/" + uid("p")).set({ title: "Morning brief · " + day, body: briefText(B, false).split("\n").slice(3).join("\n"), by: S.session.name, role: S.session.role, ts: Date.now(), acks: {}, ack: false, pinned: false }), "Shared in Announcements (counts only)")) audit("Shared the morning brief", "All staff", "Counts only, no resident names"); },
  toapprove: async el => { if (!isLeader()) return; const id = el.dataset.id, x = (S.timeoff || {})[id]; if (!x) return; const cover = !!el.dataset.cover && ["Nurse", "Med Tech", "STNA"].includes(roleGroup(x.role)), days = dayKeys(x.from, x.to).filter(d => d >= todayKey()).slice(0, 7);
    if (await write(async db => { await db.doc("timeoff/" + id).update({ status: "Approved", decidedBy: S.session.name, decidedAt: Date.now() }); if (cover) for (const d of days) await db.doc("shifts/" + uid("s")).set({ date: d, shift: x.shift || "Day", role: roleGroup(x.role), hall: x.hall || (halls()[0] || {}).id, bonus: "", note: "Covers approved time off", status: "Open", requests: {}, postedBy: S.session.name, ts: Date.now(), timeoff: id }); }, cover ? `Approved · ${days.length} open shift${days.length === 1 ? "" : "s"} posted for cover` : el.dataset.cover ? "Approved · no cover shift needed for this role" : "Approved")) audit("Approved time off", x.by, `${x.from} to ${x.to}${cover ? " · cover posted" : ""}`); },
  todecline: async el => { if (!isLeader()) return; const x = (S.timeoff || {})[el.dataset.id]; if (!x) return; if (await write(db => db.doc("timeoff/" + el.dataset.id).update({ status: "Declined", decidedBy: S.session.name, decidedAt: Date.now() }), "Declined")) audit("Declined time off", x.by, `${x.from} to ${x.to}`); },
  towithdraw: async el => { const x = (S.timeoff || {})[el.dataset.id]; if (!x || x.sid !== S.session.sid || x.status !== "Requested") return; await write(db => db.doc("timeoff/" + el.dataset.id).update({ status: "Withdrawn" }), "Request withdrawn"); },
  incmark: async el => { const e = S.events.find(x => x.id === el.dataset.id), k = el.dataset.k; if (!e || !(canManageTask() && can("incidents")) || !["provider", "family", "don"].includes(k)) return;
    if (await write(db => db.doc("events/" + e.id).update({ data: { notified: { [k]: true }, notifiedLog: { [k]: { by: by(), ts: Date.now() } } } }), "Recorded")) { audit("Recorded incident notification", rname(S.res[e.rid]), k); setTimeout(() => ACT.incidentview({ dataset: { id: e.id } }), 300); } },
  inctasks: async el => { const e = S.events.find(x => x.id === el.dataset.id); if (!e || !(canManageTask() && can("incidents"))) return; const r = S.res[e.rid], miss = incidentSteps(e).filter(x => !x.done && x.task && !x.queued); if (!r || !miss.length) return;
    if (await write(async db => { for (const m of miss) { const id = uid("k"); await db.doc("tasks/" + id).set({ id, rid: r.id, hall: r.hall, title: m.task[1], type: m.task[0], due: hhmm(Math.min(Date.now() + H, slotTs("23:59"))), priority: "High", assignee: S.session.name, recurring: false, date: todayKey(), done: {}, createdBy: by(), createdAt: Date.now(), incident: e.id }); } }, `${miss.length} follow-up task${miss.length === 1 ? "" : "s"} created`)) { audit("Created incident follow-up tasks", rname(r), miss.map(m => m.task[1]).join("; ")); setTimeout(() => ACT.incidentview({ dataset: { id: e.id } }), 300); } },
  docfix: () => { closeModal(); },
  docsign: el => { S.docOverride = S.docText; closeModal(); const f = document.querySelector(`form[data-p="${el.dataset.p}"]`) || document.querySelector(`[data-form=note][data-p="${el.dataset.p}"]`); if (f) FORM.note(f); },
  ressum: el => summaryModal(el.dataset.rid),
  sumspeak: el => { MS.unlocked = true; speak(residentSummary(S.res[el.dataset.rid]).join(" "), true); },
  sumai: async el => { const ls = residentSummary(S.res[el.dataset.rid]); el.disabled = true; try { const r = await aiCall(`${AI_RULES}\nWrite a short narrative weekly summary for the nursing team from these chart facts (fictional). 4-6 sentences, plain language, most important first, no new facts.\n${ls.join("\n")}`, { purpose: "Weekly summary" }); $("#sum-ai").innerHTML = `<div class="tipbox small">${md((r.text || "").trim())}</div>`; } catch {} el.disabled = false; },
  cpreview: el => cpModal(el.dataset.rid),
  cpaccept: async el => { const r = S.res[el.dataset.rid], s = cpSuggest(r); const add = s.map((c, i) => $("#cp-on-" + i).checked ? { problem: c.problem, goal: $("#cp-g-" + i).value.trim(), interventions: $("#cp-i-" + i).value.trim(), addedBy: by(), addedAt: Date.now() } : null).filter(Boolean); if (!add.length) return closeModal();
    if (await write(db => db.doc("residents/" + r.id).update({ carePlan: [...(r.carePlan || []), ...add] }), `${add.length} problem${add.length > 1 ? "s" : ""} added to the care plan`)) { audit("Updated care plan", rname(r), add.map(x => x.problem).join("; ")); closeModal(); } },
  admnext: () => { const e = admCollect(); if (e) { $("#ad-err").textContent = e; return; } S.adm.step++; render(); window.scrollTo(0, 0); },
  admback: () => { admCollect(); S.adm.step = Math.max(0, S.adm.step - 1); render(); },
  admreset: () => { S.adm = null; render(); },
  admhall: el => { S.adm.d.hall = el.value; S.adm.d.bed = openBeds(el.value)[0] || null; ["first", "last", "dob", "dx"].forEach(k => { const x = $("#ad-" + k); if (x) S.adm.d[k] = x.value; }); render(); setTimeout(() => { const b = $("#ad-bed"); if (b && !b.value && b.options.length) b.selectedIndex = 0; }, 0); },
  admcp: el => { S.adm.d.cp[+el.dataset.i].on = el.checked; },
  mradd: () => { const n = $("#mr-name").value.trim(); if (!n) return toast("Type the medication name.", true); S.adm.d.allergies = ($("#ad-all").value || "").split(",").map(x => x.trim()).filter(x => x && !/nkda/i.test(x)); S.adm.d.meds.push({ name: n, dose: $("#mr-dose").value.trim() || "as listed", freq: $("#mr-freq").value, cls: $("#mr-cls").value, dec: "Continue" }); render(); setTimeout(() => { const x = $("#mr-name"); if (x) x.focus(); }, 30); },
  mrdel: el => { S.adm.d.meds.splice(+el.dataset.i, 1); render(); },
  mrdec: el => { S.adm.d.meds[+el.dataset.i].dec = el.value; },
  admsave: async el => { const d = S.adm.d, r = admitDraftResident(), id = "r" + Date.now().toString(36);
    r.carePlan = (d.cp || []).filter(c => c.on).map(c => ({ problem: c.problem, goal: c.goal, interventions: c.interventions, addedBy: by(), addedAt: Date.now() }));
    el.disabled = true; el.textContent = "Admitting…";
    if (!(await write(db => db.doc("residents/" + id).set({ ...r, id }), `${r.first} ${r.last} admitted to ${r.room}-${r.bed}`))) { el.disabled = false; el.textContent = "Admit resident"; return; }
    const R = { ...r, id }; const rn = staffList().find(x => x.hall === r.hall && x.role === "RN") || staffList().find(x => x.role === "RN");
    const T = [["Admission head-to-toe assessment and skin check", "Assessment", 60, "Urgent"], ["Morse Fall Scale (admission)", "Assessment", 120, "Routine"], ["Braden Scale (admission)", "Assessment", 120, "Routine"], ["Provider to confirm admission medication orders", "Physician call", 60, "Urgent"], ["Welcome call to family or representative", "Family notification", 240, "Routine"], ["Baseline care plan sign-off (48-hour requirement)", "Documentation", 47 * 60, "Routine"]];
    if (/dementia/i.test(r.cognition)) T.push(["PAINAD and elopement screen", "Assessment", 180, "Routine"]);
    for (const [title, type, mins, pri] of T) await write(() => addTask({ rid: id, hall: r.hall, title, type, due: hhmm(Date.now() + Math.min(mins, 600) * MIN), date: todayKey(Date.now() + mins * MIN), priority: pri, assignee: rn ? rn.name : "Admitting nurse" }));
    await write(() => addEvent("note", R, { kind: "Admission note", text: `Admitted from ${d.from || "hospital"} to ${r.room}-${r.bed}, ${hallName(r.hall)}. ${r.code}. Allergies: ${r.allergies.join(", ")}. Diagnoses: ${r.dx.join("; ") || "per transfer records"}. ${r.mobility}; ${r.cognition}; diet ${r.diet}. Medication reconciliation completed for ${d.meds.length} medications, pending provider confirmation. Baseline care plan started with ${r.carePlan.length} problems.${d.skin ? " Admission skin check: " + d.skintxt + "." : ""}`, ai: false, approvedBy: by() }));
    audit("Admitted resident", `${r.first} ${r.last}`, `${r.room}-${r.bed}`); S.adm = null; location.hash = "r-" + id; say(`${r.first} ${r.last} is admitted to ${r.room}-${r.bed}. I've created the admission tasks, including the 48-hour care plan sign-off.`, { kind: "answer" }); },
  inshall: el => { S.insHall = el.dataset.hall; render(); },
  woundmeasure: el => woundModal(el.dataset.rid, el.dataset.tid),
  woundsave: async el => { const r = S.res[el.dataset.rid], tid = el.dataset.tid, l = +$("#wd-l").value, w = +$("#wd-w").value, d = +$("#wd-d").value; if (!(l > 0 && w > 0)) return toast("Enter length and width in centimeters.", true);
    const rec = { rid: r.id, tid, l, w, d: d || 0, tissue: $("#wd-tissue").value, exudate: $("#wd-ex").value, odor: $("#wd-odor").checked, infection: $("#wd-inf").checked, ts: Date.now(), by: by() };
    if (!(await write(db => db.doc(`wounds/${r.id}_${tid}_${rec.ts}`).set(rec), "Wound measurement saved"))) return;
    await write(() => addEvent("note", r, { kind: "Wound", text: `Wound measured: ${l} x ${w} x ${d || 0} cm, wound bed ${rec.tissue.toLowerCase()}, exudate ${rec.exudate.toLowerCase()}${rec.odor ? ", odor present" : ""}${rec.infection ? ". Signs of infection noted; provider to be notified" : ""}.`, ai: false, approvedBy: by() }));
    audit("Wound measurement", rname(r)); closeModal(); },
  mdssel: el => { S.mdsR = el.dataset.rid; render(); },
  standupdl: () => saveFile(`morning-meeting-${todayKey()}.html`, standupHtml(), "Report saved"),
  standupai: async el => { el.disabled = true; el.textContent = "Summarizing…"; const secs = standupSections(standupData());
    try { const r = await aiCall(`${AI_RULES}\nSummarize this nursing home morning meeting report (fictional) in 5 short bullets a DON can read in 60 seconds. Most urgent first. Use only these facts.\n${secs.map(([t, it]) => t + ": " + (it.join("; ") || "none")).join("\n")}`, { purpose: "Morning meeting summary" }); S.standupAi = (r.text || "").trim(); } catch {} render(); },
  stnareport: async el => { const r = S.res[$("#rp-rid").value], t = +el.dataset.t, what = el.dataset.what; const nurse = staffList().find(x => x.hall === r.hall && ["RN", "LPN"].includes(x.role));
    if (!(await write(() => addTask({ rid: r.id, hall: r.hall, title: `STNA report: ${what}`, type: "Assessment", due: hhmm(Date.now() + (t >= 3 ? 0 : 30) * MIN), priority: t >= 2 ? "Urgent" : "Routine", assignee: nurse ? nurse.name : "Hall nurse" }), `Sent to ${nurse ? nurse.name : "the hall nurse"}`))) return;
    write(db => db.doc("msgs/" + uid("m")).set({ ch: "hall-" + r.hall, sid: S.session.sid, by: S.session.name, text: `Room ${rloc(r)}: ${what}. Please come assess. (Task added to your list.)`, ts: Date.now(), urgent: t >= 2 }));
    audit("STNA report to nurse", rname(r), what); say(t >= 3 ? `I've alerted ${nurse ? nurse.name.replace(/,.*/, "") : "your nurse"}. Stay with the resident and call out for help now.` : `Sent. ${nurse ? nurse.name.replace(/,.*/, "") : "Your nurse"} has a task to check room ${rloc(r)}.`, { kind: "answer", force: t >= 3 }); },
  escalate: async el => { const r = S.res[el.dataset.rid], a = alertsFor(r)[0]; const rn = staffList().find(x => x.hall === r.hall && x.role === "RN") || staffList().find(x => x.role === "RN");
    if (!(await write(() => addTask({ rid: r.id, hall: r.hall, title: `RN assessment requested: ${a ? a.label + " — " + a.detail : "change in condition"}`, type: "Assessment", due: hhmm(Date.now()), priority: "Urgent", assignee: rn ? rn.name : "RN on duty" }), `Escalated to ${rn ? rn.name : "the RN"}`))) return;
    write(db => db.doc("msgs/" + uid("m")).set({ ch: "hall-" + r.hall, sid: S.session.sid, by: S.session.name, text: `RN needed in room ${rloc(r)} for a change in condition. Task added.`, ts: Date.now(), urgent: true })); audit("Escalated to RN", rname(r)); },
  loaddemo: el => loadDemoFacility(el),
  msgch: el => { S.msgCh = el.dataset.ch; S.msgSummary = null; if (location.hash !== "#messages") location.hash = "messages"; render(); setTimeout(() => { const t = $("#thread"); if (t) t.scrollTop = t.scrollHeight; }, 30); },
  postnew: () => postModal(),
  postsave: async () => { const t = $("#po-t").value.trim(), b = $("#po-b").value.trim(); if (!t || !b) return toast("Add a title and a message.", true);
    const id = uid("p"); if (await write(db => db.doc("posts/" + id).set({ title: t, body: b, by: S.session.name, role: S.session.role, ts: Date.now(), ack: $("#po-ack").checked, pinned: $("#po-pin").checked, pri: $("#po-urg").checked ? "urgent" : "", acks: {} }), "Announcement posted")) { audit("Posted announcement", t); closeModal(); } },
  postack: async el => { const p = S.posts[el.dataset.id]; if (await write(db => db.doc("posts/" + el.dataset.id).update({ acks: { ...(p.acks || {}), [S.session.sid]: Date.now() } }), "Acknowledged")) audit("Acknowledged announcement", p.title); },
  postpin: async el => { const p = S.posts[el.dataset.id]; await write(db => db.doc("posts/" + el.dataset.id).update({ pinned: !p.pinned })); },
  msgsummary: async el => { el.disabled = true; el.textContent = "Reading…"; const since = Date.now() - 2 * DAY; const items = [...postsSorted().filter(p => p.ts > since).map(p => `Announcement by ${p.by}: ${p.title}. ${p.body}`), ...(S.msgs || []).filter(m => m.ts > since).map(m => `#${m.ch} ${m.by}: ${m.text}`)].slice(0, 60);
    try { const r = await aiCall(`Summarize these workplace messages (fictional nursing facility) for a nurse starting a shift. 3-5 bullets, most important first, flag anything that needs action. Use only what's written.\n${items.join("\n")}`, { purpose: "Message summary" }); S.msgSummary = (r.text || "").trim(); } catch {} render(); },
  deskstatus: async el => { await write(db => db.doc("desk/" + el.dataset.id).update({ status: el.value }), "Status updated"); },
  shtab: el => { S.shTab = el.dataset.k; render(); },
  shnew: () => shiftModal(false), shswap: () => shiftModal(true),
  shsave: async el => { const swap = !!el.dataset.swap, id = uid("s"); const d = { date: $("#sh-date").value, shift: $("#sh-shift").value, role: $("#sh-role").value, hall: $("#sh-hall").value, bonus: swap ? "" : ($("#sh-bonus").value || "").trim(), note: $("#sh-note").value.trim(), status: "Open", requests: {}, postedBy: S.session.name, ts: Date.now() }; if (swap) d.swapFrom = S.session.sid; if (!d.date) return toast("Pick a date.", true);
    if (await write(db => db.doc("shifts/" + id).set(d), swap ? "Shift offered to the team" : "Open shift posted")) { audit(swap ? "Offered shift" : "Posted open shift", `${d.date} ${d.shift}`); closeModal(); } },
  shrequest: async el => { const s = S.shifts[el.dataset.id]; if (await write(db => db.doc("shifts/" + el.dataset.id).update({ requests: { ...(s.requests || {}), [S.session.sid]: { ts: Date.now() } } }), "Requested. Leadership will confirm.")) say(`You requested the ${s.shift} shift on ${new Date(s.date + "T12:00").toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" })}. I'll let you know when it's approved.`, { kind: "answer" }); },
  shwithdraw: async el => { const s = S.shifts[el.dataset.id]; const r = { ...(s.requests || {}) }; delete r[S.session.sid]; await write(db => db.doc("shifts/" + el.dataset.id).set({ ...s, requests: r }), "Request withdrawn"); },
  shapprove: async el => { const s = S.shifts[el.dataset.id]; if (await write(db => db.doc("shifts/" + el.dataset.id).update({ status: "Filled", filledBy: el.dataset.sid }), `Approved: ${staffName(el.dataset.sid)}`)) audit("Approved open shift", `${s.date} ${s.shift}`, staffName(el.dataset.sid)); },
  kudonew: () => kudoModal(),
  kudoai: async el => { const t = $("#ku-text"); if (!t.value.trim()) return toast("Write a few words first, then I'll polish them.", true); el.disabled = true; try { const r = await aiCall(`Polish this workplace recognition note into 1-2 warm, specific sentences. Keep every fact; add none. No resident names.\nValue: ${document.querySelector("input[name=ku-v]:checked").value}\nNote: ${t.value}`, { purpose: "Kudos wording" }); t.value = (r.text || t.value).trim().replace(/^"|"$/g, ""); } catch {} el.disabled = false; },
  kudosave: async () => { const to = $("#ku-to").value, text = $("#ku-text").value.trim(), value = document.querySelector("input[name=ku-v]:checked").value; if (!text) return toast("Say what they did.", true);
    if (await write(db => db.doc("kudos/" + uid("k")).set({ to, from: S.session.name, value, text, ts: Date.now(), cheers: {} }), `Kudos sent to ${staffName(to)}`)) closeModal(); },
  kudocheer: async el => { const k = S.kudos[el.dataset.id]; const c = { ...(k.cheers || {}) }; if (c[S.session.sid]) delete c[S.session.sid]; else c[S.session.sid] = Date.now(); await write(db => db.doc("kudos/" + el.dataset.id).set({ ...k, cheers: c })); },
  trtab: el => { S.trTab = el.dataset.k; render(); },
  course: el => courseModal(el.dataset.id),
  coursesubmit: async el => { const c = COURSES.find(x => x[0] === el.dataset.id); const ans = c[5].map((q, i) => { const r = document.querySelector(`#q-f input[name=q${i}]:checked`); return r ? +r.value : null; });
    if (ans.some(a => a === null)) return toast("Answer all three questions.", true); const score = ans.filter((a, i) => a === c[5][i][2]).length;
    if (score < 2) { $("#q-res").innerHTML = `<span class="t-urg"><b>${score} of 3.</b> Review the key points and try again.</span>`; return; }
    if (await write(db => db.doc(`training/${S.session.sid}_${c[0]}`).set({ score, ts: Date.now(), by: S.session.name }), `Course complete: ${score} of 3`)) { audit("Completed training", c[1], `${score}/3`); closeModal(); say(`Nice work. ${c[1]} is complete, ${c[2]} contact hour${c[2] === 1 ? "" : "s"} added.`, { kind: "answer" }); } },
  qnew: () => openModal("New QAPI project", `<div class="stack"><label class="field"><span>Project title</span><input id="qn-t" maxlength="90"></label><label class="field"><span>Aim</span><textarea id="qn-a" rows="3" maxlength="400"></textarea></label><div class="fields2"><label class="field"><span>Baseline</span><input id="qn-b" type="number"></label><label class="field"><span>Goal</span><input id="qn-g" type="number"></label></div><label class="field"><span>First action</span><input id="qn-x" maxlength="160"></label></div>`, `<button class="btn" data-act="close">Cancel</button><button class="btn pri" data-act="qsave">Create project</button>`),
  qsave: async () => { const t = $("#qn-t").value.trim(); if (!t) return toast("Give the project a title.", true); const id = uid("q");
    if (await write(db => db.doc("qapi/" + id).set({ title: t, aim: $("#qn-a").value.trim(), metric: "", unit: "", baseline: +$("#qn-b").value || 0, goal: +$("#qn-g").value || 0, current: +$("#qn-b").value || 0, owner: S.session.name, status: "On track", review: todayKey(Date.now() + 30 * DAY), ts: Date.now(), actions: $("#qn-x").value.trim() ? [{ text: $("#qn-x").value.trim(), done: false }] : [], updates: [] }), "Project created")) closeModal(); },
  qact: async el => { const q = S.qapi[el.dataset.id]; const acts = (q.actions || []).map((a, i) => i === +el.dataset.i ? { ...a, done: !a.done } : a); await write(db => db.doc("qapi/" + el.dataset.id).set({ ...q, actions: acts })); },
  udahall: el => { S.udaHall = el.dataset.hall; render(); }, udaf: el => { S.udaF = el.dataset.k; render(); },
  stylefix: el => openModal("Correct this observation", `<div class="stack"><p class="small muted">${esc(workingStyle(myReviews())[+el.dataset.i] || "")}</p><label class="field"><span>What's actually going on?</span><textarea id="sf-t" rows="3" maxlength="300" placeholder="e.g. Assessments slip because I float to a different hall on Tuesdays."></textarea></label></div>`, `<button class="btn" data-act="close">Cancel</button><button class="btn pri" data-act="stylesave">Save</button>`),
  stylesave: () => { const t = $("#sf-t").value.trim(); if (t) { S.styleNotes = S.styleNotes || {}; (S.styleNotes[S.session.sid] = S.styleNotes[S.session.sid] || []).push(t); try { localStorage.setItem("nos_style", JSON.stringify(S.styleNotes)); } catch {} } closeModal(); render(); },
  myhall: el => { adaptiveHall(el.dataset.hall); render(); },
  lpnmode: el => { S.lpnMode = el.dataset.mode; render(); },
  lpnfocus: () => { S.lpnFocus = !S.lpnFocus; render(); },
  lpnnight: () => { S.lpnNight = !S.lpnNight; render(); },
  mscat: el => { S.msCat = el.dataset.k; render(); },
  msstatus: () => say(statusText(shiftModel()), { kind: "answer" }),
  voicetoggle: () => { const p = vprefs(); p.on = !p.on; setVprefs(p); if (!p.on) stopSpeaking(); else { MS.unlocked = true; speak("Voice is on. I'm here when you need me."); } render(); },
  voiceset: () => voiceSettingsModal(),
  voicetest: () => { const p = { ...vprefs(), voice: $("#vs-voice").value, rate: +$("#vs-rate").value }; const old = vprefs(); setVprefs(p); MS.unlocked = true; speak(`Hi ${firstName()}, this is how I'll sound during your shift.`, true); setVprefs(old); },
  voicesave: () => { setVprefs({ ...vprefs(), voice: $("#vs-voice").value, rate: +$("#vs-rate").value, pro: $("#vs-pro").value }); closeModal(); toast("Voice settings saved"); render(); },
  copilotmic: () => copilotListen(),
  cpchip: el => copilotAsk(el.dataset.q),
  cpbubble: () => { if (!MS.last) { MS.unlocked = true; say(statusText(shiftModel()), { kind: "answer" }); } MS.bubbleOpen = !MS.bubbleOpen; render(); },
  cpreplay: () => { MS.last && speak(MS.last.text, true); },
  cpclose: () => { MS.bubbleOpen = false; stopSpeaking(); render(); },
  udaopen: el => udaModal(el.dataset.rid, el.dataset.type),
  udasave: async el => { const r = S.res[el.dataset.rid], type = el.dataset.type, u = UDA[type], f = $("#uda-f");
    const ans = u.q.map(([q, opts], i) => { const c = f.querySelector(`input[name=q${i}]:checked`); return c ? { q, a: c.parentElement.textContent.replace(/\(\d+\)\s*$/, "").trim(), s: +c.value } : null; });
    if (ans.some(a => !a)) { toast(`Answer all ${u.q.length} items before signing.`, true); return; }
    const tot = ans.reduce((x, a) => x + a.s, 0), band = u.bands.find(([min]) => tot >= min)[1];
    const ok = await write(db => db.doc(`udas/${r.id}_${type}`).set({ rid: r.id, type, score: tot, band, answers: ans, ts: Date.now(), by: by(), date: todayKey() }), `${u.name} saved`);
    if (!ok) return; await write(() => addEvent("note", r, { kind: "Assessment", text: `${u.name} completed at the bedside: total ${tot} (${band}). ${ans.map(a => `${a.q}: ${a.a}`).join("; ")}.`, ai: false, approvedBy: by() }));
    audit("Completed assessment", rname(r), u.name); closeModal(); say(`${u.name} for ${rname(r)} is saved. Total ${tot}, ${band}.${/high|severe|at risk/i.test(band) ? " Review the care plan interventions for this risk." : ""}`, { kind: "answer" }); },
  remdone: async el => { await write(db => db.doc("reminders/" + el.dataset.id).update({ done: true }), "Reminder cleared"); },
  msreview: () => { const rv = shiftReview(shiftModel()); MS.unlocked = true; say(`Here's your shift review. Organization score ${rv.score}. What went well: ${rv.good.join(" ") || "we're still early in the shift."} What to try: ${rv.better.join(" ") || "nothing to fix right now."} For next shift: ${rv.tip}`, { kind: "answer", force: true }); },
  msreviewai: async el => { const m = shiftModel(), rv = shiftReview(m); el.disabled = true; el.textContent = "Thinking…";
    try { const res = await aiCall(`${AI_RULES}\nYou are a supportive nursing coach. Using ONLY these shift numbers (fictional demo), write 3 short bullet points of encouraging, practical coaching for the next shift. Never criticize the nurse for time spent on emergencies or sick residents. No markdown headings.\nScore ${rv.score} (raw ${rv.raw}, +${rv.credit} acuity credit). ${rv.dims.map(d => d[0] + ": " + d[1] + "% (" + d[2] + ")").join("; ")}. Notes written: ${rv.notes}. Urgent situations: ${rv.emerg}. Open items: ${m.items.filter(x => x.done < 1).map(x => x.label).slice(0, 8).join("; ")}.`, { purpose: "Shift coaching" }); MS.reviewAi = (res.text || "").trim(); } catch {}
    render(); },
  msreviewsave: async () => { const m = shiftModel(), rv = shiftReview(m), id = `${S.session.sid}_${todayKey(m.sh.start)}_${m.sh.name}`;
    if (await write(db => db.doc("shiftreviews/" + id).set({ sid: S.session.sid, ts: Date.now(), hall: m.hall, shift: m.sh.name, score: rv.score, dims: rv.dims, good: rv.good, better: rv.better, tip: rv.tip }), "Shift review saved")) audit("Saved shift review", hallName(m.hall), "Score " + rv.score); },
  menu: () => { S.menuOpen = !S.menuOpen; render(); },
  sheet: () => { S.sheetOpen = true; render(); },
  sheetclose: (el, ev) => { S.sheetOpen = false; if (el.tagName !== "A") render(); },
  newchat: () => { if (S.chatBusy) return; S.chat = []; refreshChats(); render(); renderDrawer(); },
  askmed: el => { const r = S.res[el.dataset.rid]; const m = r.meds.find(x => x.id === el.dataset.mid); S.drawerOpen = true; renderDrawer(); sendChat(`I'm about to give ${m.name} ${m.dose} ${m.route} (${m.prn ? "PRN" : m.freq}) to ${rname(r)}, room ${rloc(r)} (${r.id}). What should I check first, what side effects should I watch for, and is there anything in this resident's chart I should know (allergies, latest vitals, hold parameters)?`); },
  qedit: el => qeditModal(el.dataset.rid, el.dataset.f),
  cohall: el => { S.coHall = el.dataset.hall; render(); },
  gopass: el => { S.hall = el.dataset.hall; S.passTime = el.dataset.t; },
  cotoggle: async el => { const m = checkoffModel(el.dataset.hall); const k = el.dataset.k; const on = !m.items[k]; const sh = m.sh;
    const val = on ? { by: by(), ts: Date.now() } : null;
    const ok = await write(db => S.checkoff[m.id] ? db.doc("checkoff/" + m.id).update({ items: { [k]: val } }) : db.doc("checkoff/" + m.id).set({ date: todayKey(sh.start), hall: el.dataset.hall, shift: sh.name, items: { [k]: val } }));
    if (ok) audit(on ? "Checked off" : "Unchecked", hallName(el.dataset.hall) + " " + sh.name + " shift", k); },
  facesheet: el => faceSheetModal(el.dataset.rid),
  fspdf: async el => { const r = S.res[el.dataset.rid];
    if (!S.downloads) return toast("Downloading isn't available in this view. Open the page in claude.ai to save the PDF.", true);
    let data; try { data = faceSheetPDF(r); } catch { return toast("The PDF builder didn't load. Check your connection and try again.", true); }
    el.disabled = true;
    try { const res = await S.downloads.save({ filename: `face-sheet-${r.last}-${rloc(r)}.pdf`.replace(/\s+/g, "-"), data }); audit("Downloaded face sheet", rname(r)); if (res && res.status === "saved") toast("Face sheet saved — open it to print"); }
    catch (e) { if (!(e && e.code === "declined")) toast("The face sheet couldn't be saved. Try again.", true); }
    finally { el.disabled = false; } },
  dictate: el => dictate(el),
  scanfill: el => { const i = document.getElementById(el.dataset.f); if (i) { i.value = el.dataset.v; i.dispatchEvent(new Event("input", { bubbles: true })); } },
  demostart: () => { S.demoStep = 0; render(); },
  demoend: () => { S.demoStep = null; render(); },
  demostep: el => { S.demoStep = Math.max(0, Math.min(demoSteps().length - 1, S.demoStep + +el.dataset.d)); render(); },
  demogo: () => demoGo(),
  cmd: () => cmdOpen(),
  cctab: el => { S.ccTab = el.dataset.t; render(); },
  ccgen: async () => { const tab = S.ccTab || "brief"; const t = CC_TABS.find(x => x[0] === tab); S.cc[tab] = "loading"; render();
    if (!S.sample) { S.cc[tab] = { text: ccFallback(tab), ai: false, at: Date.now() }; return render(); }
    try { const res = await aiCall(`${AI_RULES}\n${t[3]}\nFacility data (${S.cfg.name}): ${ccFacts()}`, { purpose: "Command Center: " + t[1] }); S.cc[tab] = { text: res.text, ai: true, at: Date.now() }; }
    catch { S.cc[tab] = { text: ccFallback(tab), ai: false, at: Date.now() }; } render(); },
  workas: el => { const role = el.dataset.role; if (!myRoles().includes(role)) return; S.session = { ...S.session, role }; saveSession(); S.menuOpen = false; audit("Changed working role", role); toast("Now working as " + role); if (location.hash !== "#dashboard") location.hash = "dashboard"; else render(); },
  switchrole: async el => { const st = S.staff[el.dataset.sid]; if (!st || !S.cfg.demo || !st.demo) return; if (window.__fcAuth) { el.disabled = true; const err = await window.__fcAuth(st.email, "Facet!2026"); if (err) { el.disabled = false; return toast("Couldn't switch: " + err, true); } } audit("Switched demo role", st.email); S.session = { sid: st.id, name: st.name, role: st.role, hall: st.hall, email: st.email, at: Date.now() }; S.lastActive = Date.now(); saveSession(); S.menuOpen = false; S.hall = st.hall || S.hall; toast("Now viewing as " + st.name + " (" + st.role + ")"); if (location.hash !== "#dashboard") location.hash = "dashboard"; else render(); },
  refreshdemo: el => { S.menuOpen = false; refreshDemo(el); },
  survtab: el => { S.survTab = el.dataset.t; if (S.view !== "survey") location.hash = "survey"; else render(); },
  survarea: el => { S.survArea = el.dataset.a; render(); },
  roundtoggle: async el => { const id = el.dataset.r, i = el.dataset.i; const key = `${todayKey()}_${id}`; const d = S.audits[key]; const on = !(d && d.items && d.items[i]); const val = on ? { by: by(), ts: Date.now() } : null;
    if (await write(db => d ? db.doc("audits/" + key).update({ items: { [i]: val } }) : db.doc("audits/" + key).set({ type: "round", round: id, date: todayKey(), items: { [i]: val } }))) audit(on ? "Completed round check" : "Unchecked round check", id, ROUNDS.find(x => x[0] === id)[4][i]); },
  bindertoggle: async el => { const k = el.dataset.k; const on = !(S.binder.items && S.binder.items[k]); const val = on ? { by: by(), ts: Date.now() } : null;
    if (await write(db => S.binder.items ? db.doc("compliance/binder").update({ items: { [k]: val } }) : db.doc("compliance/binder").set({ items: { [k]: val } }))) audit(on ? "Binder item ready" : "Binder item unchecked", k); },
  careplan: el => carePlanModal(el.dataset.rid, el.dataset.reason || ""),
  psychreview: el => psychModal(el.dataset.rid, el.dataset.mid),
  statereport: el => stateReportModal(el.dataset.id),
  dlroster: () => saveFile(`resident-roster-${todayKey()}.csv`, rosterCSV(false), "Roster saved"),
  dladmits: () => saveFile(`admissions-30-days-${todayKey()}.csv`, rosterCSV(true), "Admissions list saved"),
  dlreport: () => { let data; try { data = reportPDF(); } catch { return toast("The PDF builder didn't load. Check your connection and try again.", true); } saveFile(`survey-readiness-${todayKey()}.pdf`, data, "Readiness report saved"); },
  mockclose: () => { S.mockAI = null; S.mockRid = null; render(); },
  mocksurvey: () => openModal("Mock survey", `<form class="form" data-form="mock" id="mkf"><div class="small muted">The assistant reviews the chart the way a state surveyor would and lists likely citations with the evidence and the fix. It only uses what's in the record.</div>
    <label class="field"><span>What to review</span><select id="mk-scope"><option value="">Whole facility — top risks and who a surveyor would sample</option>${resOptions(S.mockRid || "")}</select></label></form>`, `<button class="btn" data-act="close">Cancel</button><button class="btn pri" type="submit" form="mkf">${I.spark} Start review</button>`),
  tplcat: el => { S.tplCat = el.dataset.c; render(); },
  tplcopy: el => { const t = allTemplates().find(x => x.id === el.dataset.id); copyText(t.body, $("#tb-" + t.id)); audit("Copied note template", t.title); },
  tpluse: el => { const t = allTemplates().find(x => x.id === el.dataset.id); noteModal(S.view.startsWith("r-") ? S.view.slice(2) : "", t.kind, "", t.body, t.id); },
  tpldup: el => tplEditModal(allTemplates().find(x => x.id === el.dataset.id), true),
  tpledit: el => tplEditModal(allTemplates().find(x => x.id === el.dataset.id), false),
  tplnew: () => tplEditModal(null, false),
  tpldel: async el => { const t = allTemplates().find(x => x.id === el.dataset.id); if (await write(db => S.tpl[t.id] ? db.doc("templates/" + t.id).update({ deleted: true }) : db.doc("templates/" + t.id).set({ deleted: true }), t.custom ? "Template deleted" : "Template hidden")) audit(t.custom ? "Deleted note template" : "Hid starter template", t.title); },
  tplunhide: async () => { for (const t of TPL) if (S.tpl[t[0]] && S.tpl[t[0]].deleted) await write(db => db.doc("templates/" + t[0]).update({ deleted: false })); toast("Starter templates restored"); },
  tplfill: async el => { const p = el.dataset.p; const r = S.res[v(p + "-rid")]; const fin = $(`#${p}-final`); if (!r) return toast("Select the resident first.", true); if (!/\[/.test(fin.value)) return toast("Choose a template first — there are no [blanks] to fill.", true);
    el.disabled = true; el.innerHTML = '<span class="spin"></span> Filling…';
    try { const res = await aiCall(`${AI_RULES}\nFill in the [bracketed] blanks of this nursing note template using ONLY the chart data below. Rules: replace a blank only when the chart states the value (vital signs with their time, code status, allergies, diagnoses, diet, mobility, provider and representative names). For "[a / b]" choices pick one only if the chart clearly supports it. Leave every other blank exactly as written, brackets included — especially assessment findings, times of events, what the nurse did, and who was notified. Don't add sentences. Return only the note text.\nTemplate:\n${fin.value}\nChart: ${JSON.stringify({ ...resSummary(r), contacts: r.contacts, physician: r.physician.name, recent: recentActivity(r, 8) })}`, { target: rname(r), purpose: "Template fill" });
      fin.value = res.text.trim(); const left = (fin.value.match(/\[[^\]]*\]/g) || []).length; toast(left ? `Filled what the chart knows — ${left} blank${left > 1 ? "s" : ""} left for you` : "Filled from chart — check every value"); } catch {} finally { el.disabled = false; el.innerHTML = I.spark + " Fill blanks from chart"; } },
  step: el => { const p = el.dataset.p, k = el.dataset.k; S.steps[p] = S.steps[p] || {}; S.steps[p][k] = !S.steps[p][k]; render(); },
  stepreset: el => { S.steps[el.dataset.p] = {}; render(); },
  proc: el => { S.procOpen = el.dataset.id; if (el.tagName !== "A" || S.view === "processes") render(); },
  hubcat: el => { S.hubCat = el.dataset.c; render(); },
  hubjump: el => { S.hubOpen = el.dataset.id; setTimeout(() => { const t = document.getElementById(el.dataset.id === "facts" ? "hub-facts" : "hc-" + el.dataset.id); if (t) t.scrollIntoView({ block: "start" }); }, 120); },
  askhub: el => { S.drawerOpen = true; renderDrawer(); sendChat(`From our facility Knowledge Hub, "${el.dataset.q}": give me the key points a nurse needs on shift, in plain words. Look it up in the hub first.`); },
  hubedit: el => hubEditModal(el.dataset.id, el.dataset.title),
  hubnew: () => openModal("Add a Knowledge Hub card", `<form class="form" data-form="hubnew" id="hnf"><div class="fgrid"><label class="field"><span>Category</span><select id="hn-cat">${HUB_CATS.map(c => `<option>${esc(c)}</option>`).join("")}</select></label><label class="field"><span>Title</span><input type="text" id="hn-title" required placeholder="e.g. Wound care formulary"></label></div><label class="field"><span>Content</span><textarea id="hn-body" style="min-height:240px" placeholder="- One point per line"></textarea></label><div class="hint">Use "- " for bullets and **double stars** for bold.</div></form>`, `<button class="btn" data-act="close">Cancel</button><button class="btn pri" type="submit" form="hnf">Add card</button>`, true),
  hubdel: async el => { if (await write(db => db.doc("hub/" + el.dataset.id).update({ deleted: true }), "Card removed")) audit("Removed hub card", S.hub[el.dataset.id].title); },
  factsedit: () => { const f = S.hub.facts || {}; openModal("Facility quick facts", `<form class="form" data-form="facts" id="ff"><div class="fgrid">${FACTS.map(([k, l]) => `<label class="field"><span>${esc(l)}</span><input type="text" id="f-${k}" value="${esc(f[k] || "")}"></label>`).join("")}</div><div class="hint">Shown on Orientation and the Knowledge Hub for every staff member.</div></form>`, `<button class="btn" data-act="close">Cancel</button><button class="btn pri" type="submit" form="ff">Save</button>`, true); },
  orient: async el => { const sid = S.session.sid; const doc = S.orient[sid]; const id = el.dataset.id; const on = !(doc && doc.items && doc.items[id]); const val = on ? { ts: Date.now() } : null;
    if (await write(db => doc ? db.doc("orientation/" + sid).update({ items: { [id]: val } }) : db.doc("orientation/" + sid).set({ sid, name: S.session.name, items: { [id]: val } }))) audit(on ? "Completed orientation item" : "Unchecked orientation item", S.session.name, id); },
  fill: async el => { $("#lg-email").value = el.dataset.email; $("#lg-pw").value = "Facet!2026"; await FORM.login(); },
  signout: () => signOut(),
  drawer: () => { S.drawerOpen = !S.drawerOpen; S.menuOpen = false; renderDrawer(); },
  sugg: el => sendChat(el.dataset.q),
  close: () => closeModal(),
  scrim: (el, ev) => { if (ev.target === el) closeModal(); },
  tab: el => { S.tab = el.dataset.tab; render(); },
  hallf: el => { S.filters["hallf-" + el.dataset.hall] = el.dataset.f; render(); },
  filt: el => { S.filters[el.dataset.k] = el.dataset.v; render(); },
  sethall: el => { S.hall = el.dataset.hall; S.planAI = null; S.passOpen = undefined; render(); },
  plantime: el => { S.planTime = el.dataset.t; S.planAI = null; if (S.view === "planner") render(); },
  passsort: el => { S.passSort = el.dataset.v; render(); },
  passtab: el => { S.passTab = el.dataset.v; S.passOpen = undefined; render(); },
  passopen: el => { S.passOpen = MS.passOpenEff === el.dataset.rid ? "" : el.dataset.rid; render(); },
  schweek: el => { S.schWeek = Math.max(0, Math.min(5, (S.schWeek || 0) + (+el.dataset.d))); render(); },
  schview: el => { S.schView = el.dataset.v; render(); },
  xpset: el => { if (["donHall", "donPeriod", "adonHall", "adonQueue"].includes(el.dataset.k)) { MS[el.dataset.k] = el.value; render(); } },
  startplan: el => { S.hall = el.dataset.hall; S.passTime = el.dataset.t; S.passSort = "priority"; audit("Started med pass from plan", hallName(el.dataset.hall), el.dataset.t); },
  aiplan: async () => { const hall = S.hall || S.session.hall || (halls()[0] || {}).id; const T = S.planTime || currentPass(); const P = buildPlan(hall, T); S.planAI = "loading"; render();
    const data = P.stops.map(st => ({ stop: st.n, section: PLAN_SECTIONS[st.section], room: rloc(st.r), resident: rname(st.r), urgentFlag: st.urgent ? st.urgent.label + " " + st.urgent.detail : null, allergies: st.r.allergies, careFlags: st.r.flags || [], diet: st.r.diet, doses: st.doses.map(d => ({ med: `${d.m.name} ${d.m.dose} ${d.m.route}`, why: d.p.badges.map(b => b.d), giveBy: d.p.tc ? fmtT(d.p.giveBy) : null, safety: d.fl.map(f => f.text) })) }));
    try { const res = await aiCall(`${AI_RULES}\nA nurse is about to do the ${T} med pass on ${hallName(hall)} (${P.stops.length} residents, ${P.total} doses, ${P.tc} time-critical, estimated ${P.minutes} min). The app already ordered the stops. Give a short spoken-style briefing: 1) the first 3 stops and why, 2) every dose that must not be given until clarified, 3) checks to do before specific meds, 4) anything to bring or watch. Use stop numbers and room numbers. Under 180 words. Don't reorder stops, change doses or suggest new meds.\nPlan: ${JSON.stringify(data)}`, { purpose: "Pass plan briefing", target: hallName(hall) + " " + T }); S.planAI = res.text; } catch { S.planAI = null; } render(); },
  setpasshall: el => { S.hall = el.dataset.hall; S.passTime = null; },
  hoscope: el => { S.filters.hoHall = el.dataset.hall; },
  settime: el => { S.passTime = el.dataset.t; S.passOpen = undefined; if (S.view === "medpass") render(); },
  vitals: el => { if (!can("vitals")) return; vitalsModal(el.dataset.rid); },
  note: el => noteModal(el.dataset.rid, el.dataset.kind),
  notify: el => notifyModal(el.dataset.rid, el.dataset.reason),
  incident: el => incidentModal(el.dataset.rid, el.dataset.kind),
  newtask: el => newTaskModal(el.dataset.rid),
  complete: el => { const t = S.tasks[el.dataset.id]; if (t) completeModal(t); },
  tasklist: el => { S.filters.taskHall = el.dataset.hall || "all"; S.filters.taskStatus = el.dataset.st || "open"; if (location.hash !== "#tasks") location.hash = "tasks"; else render(); },
  taskmore: el => { const t = S.tasks[el.dataset.id]; if (t && canTask(t)) taskMoreModal(t); },
  taskreview: el => { const t = S.tasks[el.dataset.id]; if (t && canReviewTasks()) taskReviewModal(t); },
  prn: el => prnModal(el.dataset.rid),
  give: el => { const r = S.res[el.dataset.rid]; const m = r.meds.find(x => x.id === el.dataset.mid); if (medFlags(r, m).some(f => f.lvl === "block")) return toast("Blocked by a safety alert. Hold the dose and clarify the order.", true); giveModal(r, m, el.dataset.t); },
  mardoc: el => { const r = S.res[el.dataset.rid]; marDocModal(r, r.meds.find(x => x.id === el.dataset.mid), el.dataset.t, el.dataset.st); },
  admit: el => admitModal(el.dataset.hall),
  params: el => paramsModal(el.dataset.rid),
  newstaff: () => staffModal(),
  newhall: () => hallModal(),
  togglestaff: async el => { const s = S.staff[el.dataset.id]; if (await write(db => db.doc("staff/" + s.id).update({ active: !s.active }), s.active ? "Account deactivated" : "Account reactivated")) audit(s.active ? "Deactivated staff account" : "Reactivated staff account", s.email); },
  verify: async el => { const r = S.res[el.dataset.rid]; const orders = (r.orders || []).map(o => o.id === el.dataset.id ? { ...o, verified: true, verifiedBy: by(), verifiedAt: Date.now() } : o);
    if (await write(db => db.doc("residents/" + r.id).update({ orders }), "Order verified")) audit("Verified order", rname(r), orders.find(o => o.id === el.dataset.id).text); },
  labresult: el => { const r = S.res[el.dataset.rid]; const l = r.labs.find(x => x.id === el.dataset.id);
    openModal("Enter lab result", `<form class="form" data-form="lab" id="lf" data-rid="${r.id}" data-id="${l.id}"><div><b>${esc(l.test)}</b> · ${esc(rname(r))}</div><label class="field"><span>Result as reported</span><textarea id="l-res" required></textarea></label><label class="check"><input type="checkbox" id="l-notify" checked> Add provider notification of result to the outstanding list</label></form>`, `<button class="btn" data-act="close">Cancel</button><button class="btn pri" type="submit" form="lf">Save result</button>`); },
  notifyresp: el => { const e = S.events.find(x => x.id === el.dataset.id);
    openModal("Record response", `<form class="form" data-form="notifyresp" id="rf" data-id="${e.id}"><div><b>${esc(e.data.to)}: ${esc(e.data.name || "")}</b><div class="small">${esc(e.data.reason)}</div></div><label class="field"><span>Response / orders received</span><textarea id="r-resp" required></textarea></label><label class="check"><input type="checkbox" id="r-order"> New order received — add it to orders requiring verification</label></form>`, `<button class="btn" data-act="close">Cancel</button><button class="btn pri" type="submit" form="rf">Save response</button>`); },
  incidentview: el => { const e = S.events.find(x => x.id === el.dataset.id); const r = S.res[e.rid]; const d = e.data;
    openModal(`${d.kind}: ${d.title}`, `<div><b>${esc(rname(r))}</b> <span class="mono faint">${esc(rloc(r))}</span> · ${fmtDT(e.ts)} · reported by ${esc(e.by)}</div>
      <div class="kv">${[["Assessment findings", d.findings], ["Vital signs", d.vitals], ["Immediate interventions", d.interventions], ["Notifications", Object.entries(d.notified || {}).map(([k, v]) => `${k === "don" ? "DON" : k[0].toUpperCase() + k.slice(1)}: ${v ? "yes" : "no"}`).join(" · ")], ["Follow-up", d.followup], ["Outcome", d.outcome]].map(([k, v]) => `<div style="grid-column:1/-1"><span class="label">${k}</span><div>${esc(v || "—")}</div></div>`).join("")}</div>
      ${d.narrative ? `<div><span class="label">Narrative</span><div class="pre small">${esc(d.narrative)}</div></div>` : ""}
      ${incidentFollow(e)}
      ${can("incidents") ? `<form class="form" data-form="incoutcome" id="of" data-id="${e.id}"><label class="field"><span>Update outcome / follow-up note</span><input type="text" id="o-out" value="${esc(d.outcome && d.outcome !== "Pending" ? d.outcome : "")}"></label></form>` : ""}`,
      `<button class="btn" data-act="close">Close</button>${can("incidents") ? `<button class="btn pri" type="submit" form="of">Save outcome</button>` : ""}`); },
  prneffect: el => { const p = S.mar[el.dataset.id]; if (!p) return; const r = S.res[p.rid];
    openModal("PRN effectiveness", `<form class="form" data-form="prneffect" id="ef" data-id="${esc(el.dataset.id)}"><div><b>${esc(p.med)}</b> · given ${fmtT(p.ts)} for ${esc(p.reason || "")} · ${esc(rname(r))}</div>
      <div class="fgrid"><label class="field"><span>Effective?</span><select id="e-eff"><option>Effective</option><option>Partially effective</option><option>Not effective</option></select></label><label class="field"><span>Pain score now</span><input type="number" id="e-pain" min="0" max="10"></label></div>
      <label class="field"><span>Reassessment note</span><textarea id="e-note" required placeholder="What the resident reported and what you observed"></textarea></label></form>`, `<button class="btn" data-act="close">Cancel</button><button class="btn pri" type="submit" form="ef">Save</button>`); },
  ackhandoff: async el => { const e = S.events.find(x => x.id === el.dataset.id); if (await write(db => db.doc("events/" + e.id).update({ data: { ack: { by: by(), ts: Date.now() } } }), "Handoff acknowledged")) audit("Acknowledged handoff", e.data.shift); },
  usemine: el => { const p = el.dataset.p; $(`#${p}-final`).value = $(`#${p}-raw`).value; S.noteDraft = { ...(S.noteDraft || {}), p, ai: false, missing: [] }; },
  aidraft: async el => {
    const p = el.dataset.p; const raw = $(`#${p}-raw`).value.trim(); const rid = $(`#${p}-rid`).value; const kind = $(`#${p}-kind`).value; const r = S.res[rid];
    if (!raw) return toast("Write your observation first.", true); if (!r) return toast("Select the resident first.", true);
    el.disabled = true; el.innerHTML = '<span class="spin"></span> Drafting…';
    const input = `${AI_RULES}
Task: rewrite a nurse's brief observation into professional nursing documentation for a "${kind}" note.
- Improve grammar and clarity; use standard nursing terminology; objective, past tense; begin with "Resident".
- The input may be dictated speech: drop filler words, false starts and self-corrections ("no, I mean…"), keeping the corrected meaning.
- Preserve the nurse's meaning exactly. Do NOT add any fact that is not in the nurse's words: no vital signs, scores, body findings, times, doses, routes, interventions, notifications or outcomes that they did not state.
- You may convert brand names to generic names when certain (e.g., Tylenol → acetaminophen) and use precise anatomical terms for what they described (e.g., "right leg" → "right lower extremity").
- A closing plan line like "Continue to monitor" is allowed only as monitoring language, never as a new intervention performed.
- In "missing", list elements a complete ${kind} note normally includes that the nurse did NOT state (e.g., pain score before/after, time of reassessment, location/character, provider notification), as short prompts. Do not include anything already stated.
Resident context for terminology only (do not copy facts into the note): active PRN orders: ${(r.meds || []).filter(m => m.prn).map(m => m.name + " " + m.dose).join("; ") || "none"}.
Nurse's words: """${raw}"""
Return JSON only: {"draft": string, "missing": string[]}`;
    try { const out = await aiCall(input, { json: true, target: rname(r), purpose: "Note draft", o: { cache: false } });
      S.noteDraft = { p, rid, kind, ai: true, missing: Array.isArray(out.missing) ? out.missing.slice(0, 8) : [], final: String(out.draft || "") };
      $(`#${p}-final`).value = S.noteDraft.final; $(`#${p}-aiout`).innerHTML = S.noteDraft.missing.length ? `<div class="ai-box"><h3>Consider documenting</h3><ul class="missing">${S.noteDraft.missing.map(m => `<li>${esc(m)}</li>`).join("")}</ul><div class="hint">Add these only if you actually assessed or did them. The draft never fills them in for you.</div></div>` : `<div class="tag ok">No obvious gaps for this note type</div>`;
      const lbl = $(`#${p}-final`).closest(".field").querySelector("span"); if (lbl && !lbl.querySelector(".ai")) lbl.insertAdjacentHTML("beforeend", ' <span class="tag ai">AI draft — edit as needed</span>');
    } catch {} finally { el.disabled = false; el.innerHTML = I.spark + " Turn into charted note"; }
  },
  aisbar: async el => { const r = S.res[el.dataset.rid]; el.disabled = true; el.innerHTML = '<span class="spin"></span> Drafting SBAR…';
    try { const res = await aiCall(`${AI_RULES}\nWrite a concise SBAR for a ${$("#n-to").value.toLowerCase()} notification about this resident. Reason given by the nurse: "${$("#n-reason").value}". Use only the chart data below. Format exactly:\nS: …\nB: …\nA: … (observations and readings only, no diagnosis)\nR: … (what the nurse is requesting, phrased as a request)\nChart: ${JSON.stringify({ ...resSummary(r), recent: recentActivity(r, 12) })}`, { target: rname(r), purpose: "SBAR draft" });
      $("#n-sbar").value = res.text.trim(); } catch {} finally { el.disabled = false; el.innerHTML = I.spark + " Draft SBAR from chart"; } },
  aiincident: async el => { const rid = $("#i-rid").value; const r = S.res[rid]; if (!r) return toast("Select the resident first.", true);
    const f = { type: $("#i-kind").value, title: $("#i-title").value, findings: $("#i-find").value, vitals: ["sbp", "dbp", "hr", "rr", "temp", "spo2", "bg", "pain"].map(k => $("#iv-" + k).value ? `${k} ${$("#iv-" + k).value}` : "").filter(Boolean).join(", "), interventions: $("#i-int").value, notified: { provider: $("#i-np").checked, family: $("#i-nf").checked, don: $("#i-nd").checked }, followup: $("#i-fu").value, outcome: $("#i-out").value };
    el.disabled = true; el.innerHTML = '<span class="spin"></span> Reviewing…';
    try { const out = await aiCall(`${AI_RULES}\nOrganize this ${f.type} report into a clear, chronological, objective incident narrative using ONLY the entries below. Then list documentation gaps that facility incident reports normally require for a ${f.type} (for a fall: witnessed or not, head strike, neuro checks, injury assessment, ROM, environment, footwear, last toileting, root-cause notes; always: times, vitals, notifications, follow-up). Do not fill gaps in.\nEntries: ${JSON.stringify(f)}\nReturn JSON only: {"narrative": string, "gaps": string[]}`, { json: true, target: rname(r), purpose: "Incident review" });
      S.incNarr = String(out.narrative || ""); $("#i-ai").innerHTML = `<div class="ai-box"><h3>Draft narrative</h3><textarea id="i-narr" style="min-height:120px">${esc(S.incNarr)}</textarea>${(out.gaps || []).length ? `<b class="small">Missing documentation</b><ul class="missing">${out.gaps.map(g => `<li>${esc(g)}</li>`).join("")}</ul>` : ""}<div class="hint">Edit the narrative; it is saved with the report only after you verify it.</div></div>`;
    } catch {} finally { el.disabled = false; el.innerHTML = I.spark + " Organize narrative & check for gaps"; } },
  aihandoff: async () => { const c = compileHandoff(S.filters.hoHall, S.filters.hoWin); S.hoDraft = "loading"; render();
    const data = c.per.map(x => ({ resident: rname(x.r), room: rloc(x.r), code: x.r.code, allergies: x.r.allergies, closeObservation: x.close, flags: x.al.map(a => `${sevName[a.tier]}: ${a.label} ${a.detail}`), incidents: x.inc.map(e => `${e.data.kind}: ${e.data.title}; outcome ${e.data.outcome}`), notes: x.notes.map(e => `${e.data.kind}: ${e.data.text}`), medsNotGiven: x.notGiven.map(m => `${m.med} ${m.slot}: ${m.status} ${m.reason || ""}`), prn: x.prn.map(m => `${m.med} ${fmtT(m.ts)} effect: ${m.effect || "not documented"}`), treatmentsDone: x.txDone.map(t => t.title), treatmentsOutstanding: x.txOpen.map(t => t.title), notificationsMade: x.notif.map(e => `${e.data.to}: ${e.data.reason} (${e.data.status})`), awaitingResponse: x.pendNotif.map(e => `${e.data.to}: ${e.data.reason}`), ordersToVerify: x.orders.map(o => o.text), pendingLabs: x.labs.map(l => l.test), openTasks: x.openTasks.map(t => `${t.title} due ${fmtT(taskDue(t))}`) }));
    try { const res = await aiCall(`${AI_RULES}\nWrite a concise SBAR shift handoff for the incoming nurse: ${c.sh.name} → ${c.sh.next} shift, scope ${c.scope === "all" ? "whole facility" : hallName(c.scope)}, census ${c.census}, ${c.givenTotal} doses administered this window. Order residents by acuity (close observation first). For each: one line header "Room — Name (code status)", then S/B/A/R in short lines. B uses only the facts given. R lists concrete follow-ups from openTasks, awaitingResponse, ordersToVerify, pendingLabs and PRN effectiveness. End with a short "Facility-wide" list of outstanding items. Plain text, no markdown tables.\nData: ${JSON.stringify(data)}`, { purpose: "Handoff draft", target: c.scope });
      S.hoFresh = res.text.trim(); } catch { } S.hoDraft = null; render(); setTimeout(() => { S.hoFresh = undefined; }, 500); },
  aialerts: async () => { S.monAI = "loading"; render(); const al = allAlerts(S.filters.monHall);
    try { const res = await aiCall(`${AI_RULES}\nReview these rule-based flags for a nursing supervisor. Group them: 1) Escalate now, 2) Review this hour, 3) Watch this shift. For each resident give one line: room, name, the finding, and the nursing follow-up the facility's protocols typically call for (recheck, assess, notify provider). Point out residents with several flags together. Do not diagnose. Keep it under 250 words.\nFlags: ${JSON.stringify(al.map(a => ({ level: sevName[a.tier], resident: rname(S.res[a.rid]), room: rloc(S.res[a.rid]), dx: S.res[a.rid].dx.slice(0, 2), finding: a.label + ": " + a.detail, rule: a.rule })))}`, { purpose: "Alert review" });
      S.monAI = res.text; } catch { S.monAI = null; } render(); },
  summarize: async el => { const r = S.res[el.dataset.rid]; S.drawerOpen = true; renderDrawer(); sendChat(`Summarize ${rname(r)} (${r.id}, room ${rloc(r)}): current flags, changes over the last 24 hours, medications refused or held today, and follow-ups still open.`); },
};
document.addEventListener("click", ev => { if (S.menuOpen && !ev.target.closest(".menu,[data-act=menu]")) { S.menuOpen = false; render(); } const el = ev.target.closest("[data-act]"); if (!el) return; const a = ACT[el.dataset.act]; if (!a) return; if (el.dataset.act === "scrim") { if (ev.target === el) closeModal(); return; } if (el.tagName === "SELECT" || el.tagName === "INPUT") return; if (el.tagName !== "A") ev.preventDefault(); a(el, ev); });
document.addEventListener("change", ev => { const ce = ev.target; if (ce && ce.matches && ce.matches("select[data-act],input[data-act]") && ACT[ce.dataset.act]) { ACT[ce.dataset.act](ce, ev); return; } if (ev.target.id === "ask-rid") { S.askRid = ev.target.value; }
  if (ev.target.id && ev.target.id.endsWith("-tpl") && ev.target.dataset.p) { const p = ev.target.dataset.p; const t = allTemplates().find(x => x.id === ev.target.value); if (!t) return; const fin = $(`#${p}-final`); fin.value = t.body; const k = $(`#${p}-kind`); if (k && [...k.options].some(o => o.value === t.kind)) k.value = t.kind; S.noteDraft = { ...(S.noteDraft || {}), p, ai: false, missing: [], tpl: t.id }; fin.focus(); try { const i = t.body.indexOf("["); fin.setSelectionRange(i, t.body.indexOf("]", i) + 1); } catch {} } });
document.addEventListener("toggle", ev => { if (ev.target.id && ev.target.tagName === "DETAILS") S.open[ev.target.id] = ev.target.open; }, true);
document.addEventListener("pointerover", ev => { const h = ev.target.closest && ev.target.closest(".hit"); if (!h) return; const w = h.closest(".chart-wrap"); const tip = w && w.querySelector(".ctip"); if (!tip) return; const cr = h.getBoundingClientRect(), wr = w.getBoundingClientRect(); tip.textContent = h.dataset.tip; tip.style.left = (cr.left + cr.width / 2 - wr.left) + "px"; tip.style.top = (cr.top + cr.height / 2 - wr.top - 6) + "px"; tip.hidden = false; });
document.addEventListener("pointerout", ev => { const h = ev.target.closest && ev.target.closest(".hit"); if (!h) return; const tip = h.closest(".chart-wrap").querySelector(".ctip"); if (tip) tip.hidden = true; });
document.addEventListener("input", ev => { if (ev.target.dataset && ev.target.dataset.live) render(); });
document.addEventListener("keydown", ev => { if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === "k" && S.session && !S.locked) { ev.preventDefault(); cmdOpen(); return; } const ta = ev.target; if (ta && ta.id && ta.id.startsWith("chat-in-") && ev.key === "Enter" && !ev.shiftKey) { ev.preventDefault(); const t = ta.value; ta.value = ""; sendChat(t); return; } if (ev.key === "Escape") { if (S.menuOpen || S.sheetOpen) { S.menuOpen = S.sheetOpen = false; render(); return; } if ($("#modal").innerHTML) closeModal(); else if (S.drawerOpen) closeDrawer(); } });

// ---------- forms ----------
const v = id => { const el = document.getElementById(id); return el ? el.value.trim() : ""; };
const chk = id => { const el = document.getElementById(id); return !!(el && el.checked); };
const FORM = {
  concernsave: async () => { const rid = v("cn-rid"), text = v("cn-text"), r = S.res[rid]; if (!r || !text) return; const urg = v("cn-urg");
    if (await write(db => db.doc("concerns/" + uid("cn")).set({ rid, hall: r.hall, kind: v("cn-kind"), urgency: urg, text: text.slice(0, 500), sid: S.session.sid, by: S.session.name, role: S.session.role, ts: Date.now(), status: "New", history: [] }), urg === "Emergency" ? "Sent. Now call for the nurse and follow the emergency procedure." : "Sent to the nurse on this hall")) { audit("Reported a concern", rname(r), v("cn-kind") + " · " + urg); closeModal(); } },
  concernfollow: async f => { const id = f.dataset.id, c = (S.concerns || {})[id], note = v("cf-note"); if (!c || !note || !canTriage()) return; const done = $("#cf-done").checked;
    if (await write(db => db.doc("concerns/" + id).update({ status: done ? "Resolved" : (c.status === "New" ? "Acknowledged" : c.status), note: note.slice(0, 500), resolvedBy: done ? S.session.name : null, resolvedAt: done ? Date.now() : null, history: [...(c.history || []), { what: done ? "Resolved" : "Follow-up recorded", by: S.session.name, ts: Date.now() }] }), done ? "Concern resolved" : "Follow-up recorded")) { audit(done ? "Resolved a concern" : "Recorded concern follow-up", rname(S.res[c.rid]), c.kind); closeModal(); } },
  calsave: async () => { const title = v("ce-title"), date = v("ce-date"), a = v("ce-start"), b = v("ce-end"); if (!title || !date || !a || !b) return; if (b <= a) return ($("#ce-err").textContent = "The end time must be after the start time.");
    const withIds = [...document.querySelectorAll(".ce-with:checked")].map(x => x.value);
    if (await write(db => db.doc("calendar/" + uid("c")).set({ sid: S.session.sid, by: S.session.name, date, start: a, end: b, kind: v("ce-kind") || "meet", title: title.slice(0, 80), where: v("ce-where").slice(0, 60), with: withIds, ts: Date.now() }), "Event saved")) closeModal(); },
  goalsave: async () => { const t = v("go-title"); if (!t) return; if (await write(db => db.doc("goals/" + uid("g")).set({ sid: S.session.sid, kind: "goal", title: t.slice(0, 100), note: v("go-note").slice(0, 140), pct: 0, ts: Date.now() }), "Goal added")) closeModal(); },
  pathsave: async () => { const steps = v("pa-steps").split(",").map(x => x.trim()).filter(Boolean).slice(0, 8); if (!steps.length) return; const now = Math.max(0, Math.min(steps.length - 1, (+v("pa-now") || 1) - 1));
    if (await write(db => db.doc("goals/path_" + S.session.sid).set({ sid: S.session.sid, kind: "path", steps, now, ts: Date.now() }), "Path saved")) closeModal(); },
  msgtask: async f => { const m = (S.msgs || []).find(x => x.id === f.dataset.id); if (!m || !can("tasks")) return; const title = v("mt-title"), due = v("mt-due"); if (!title || !due) return; const id = uid("k"), hall = String(m.ch).startsWith("hall-") ? m.ch.slice(5) : (S.session.hall || null), who = v("mt-as");
    if (await write(async db => { await db.doc("tasks/" + id).set({ id, title: title.slice(0, 160), type: "Documentation", due, priority: "Routine", assignee: who, hall, recurring: false, date: todayKey(), done: {}, createdBy: by(), createdAt: Date.now(), from: "message", ch: m.ch, msg: m.id }); await db.doc("msgs/" + uid("m")).set({ ch: m.ch, sid: S.session.sid, by: S.session.name, text: `Task created for ${who.replace(/,.*/, "")}: ${title.slice(0, 160)} · due ${fmtT(slotTs(due))}`, ts: Date.now(), urgent: false, task: id }); }, "Task created")) { audit("Created task from a message", hall ? hallName(hall) : "Facility", title); closeModal(); } },
  tonew: async () => { const from = v("to-from"), to = v("to-to"); if (!from || !to || to < from) return toast("Check the dates: the last day can't be before the first.", true); if (from < todayKey()) return toast("Pick dates from today onward.", true); if (dayKeys(from, to).length > 14) return toast("Ask for up to 14 days at a time.", true);
    const me = S.staff[S.session.sid] || {};
    if (await write(db => db.doc("timeoff/" + uid("o")).set({ sid: S.session.sid, by: S.session.name, role: S.session.role, hall: me.hall || null, from, to, kind: v("to-kind"), shift: v("to-shift"), note: v("to-note").slice(0, 200), status: "Requested", ts: Date.now() }), "Request sent to leadership")) audit("Requested time off", S.session.name, `${from} to ${to}`); },
  msgsend: async () => { const t = $("#msg-text").value.trim(); if (!t) return; const u = $("#msg-urgent"); const ch = S.msgCh;
    if (t.startsWith("/")) { if (await slashCommand(t, ch)) { const i = $("#msg-text"); if (i) i.value = ""; markRead(ch); } return; }
    if (await write(db => db.doc("msgs/" + uid("m")).set({ ch, sid: S.session.sid, by: S.session.name, text: t.slice(0, 800), ts: Date.now(), urgent: !!(u && u.checked) }))) { $("#msg-text").value = ""; markRead(ch); setTimeout(() => { const th = $("#thread"); if (th) th.scrollTop = th.scrollHeight; }, 60); } },
  desknew: async () => { const t = $("#dk-text").value.trim(); if (!t) return toast("Write your message first.", true);
    if (await write(db => db.doc("desk/" + uid("d")).set({ cat: $("#dk-cat").value, pri: $("#dk-pri").value, text: t, sid: S.session.sid, by: S.session.name, anon: $("#dk-anon").checked, ts: Date.now(), status: "Open", replies: [] }), "Sent to the DON and ADON")) { $("#dk-text").value = ""; say("Your request is with nursing leadership. I'll tell you when they reply.", { kind: "answer" }); } },
  deskreply: async f => { const id = f.dataset.id, inp = $("#dr-" + id), t = inp.value.trim(); if (!t) return; const d = S.desk[id];
    if (await write(db => db.doc("desk/" + id).set({ ...d, replies: [...(d.replies || []), { by: S.session.name, text: t, ts: Date.now() }], status: isLeader() && d.status === "Open" ? "In progress" : d.status }), "Reply sent")) inp.value = ""; },
  qupdate: async f => { const id = f.dataset.id, inp = $("#qu-" + id), t = inp.value.trim(); if (!t) return; const q = S.qapi[id]; if (await write(db => db.doc("qapi/" + id).set({ ...q, updates: [...(q.updates || []), { by: S.session.name, text: t, ts: Date.now() }] }), "Update added")) inp.value = ""; },
  copilot: () => { const q = $("#cp-q").value; $("#cp-q").value = ""; copilotAsk(q); },
  careplan: async (f) => { const r = S.res[f.dataset.rid]; const sel = v("cp-prob"); const ints = $("#cp-int").value.trim(); if (!ints) return ($("#cp-err").textContent = "Add at least one intervention.");
    const cp = (r.carePlan || []).map(c => ({ ...c })); const stamp = { ts: Date.now(), by: by(), why: v("cp-why") };
    if (sel === "__new") { if (!v("cp-new")) return ($("#cp-err").textContent = "Name the problem."); cp.push({ problem: v("cp-new"), goal: v("cp-goal") || "To be measured at next review", interventions: ints, ...stamp }); }
    else { const c = cp[+sel]; c.interventions = `${c.interventions}\n${fmtD(todayKey())}: ${ints}`; if (v("cp-goal")) c.goal = v("cp-goal"); Object.assign(c, stamp); }
    if (!(await write(db => db.doc("residents/" + r.id).update({ carePlan: cp }), "Care plan updated"))) return;
    await write(() => addEvent("careplan", r, { text: `Care plan updated${stamp.why ? " (" + stamp.why + ")" : ""}: ${sel === "__new" ? v("cp-new") + " — " : ""}${ints}` }));
    audit("Updated care plan", rname(r), ints); closeModal(); },
  psych: async (f) => { const r = S.res[f.dataset.rid]; const meds = r.meds.map(m => m.id === f.dataset.mid ? { ...m, review: { ts: new Date(v("ps-date") + "T12:00").getTime() || Date.now(), by: by(), prescriber: v("ps-who"), decision: v("ps-dec"), until: $("#ps-until") ? v("ps-until") : null, rationale: v("ps-why") } } : m);
    if (!v("ps-why")) return toast("Add the rationale.", true); const m = meds.find(x => x.id === f.dataset.mid);
    if (!(await write(db => db.doc("residents/" + r.id).update({ meds }), "Review recorded"))) return;
    await write(() => addEvent("note", r, { kind: "Medication-related note", text: `${m.name} ${m.dose}${m.prn ? " PRN" : ""} reviewed by ${v("ps-who")} on ${fmtD(v("ps-date"))}: ${v("ps-dec")}${m.review.until ? " through " + fmtD(m.review.until) : ""}. Rationale: ${v("ps-why")}`, ai: false }));
    audit("Recorded psychotropic review", rname(r), `${m.name}: ${v("ps-dec")}`); closeModal(); },
  statereport: async (f) => { const e = S.events.find(x => x.id === f.dataset.id); if (!v("sr-why")) return toast("Add the rationale and protective steps.", true);
    const sr = { reported: v("sr-dec") === "reported", admin: v("sr-adm"), state: v("sr-state"), number: v("sr-num"), rationale: v("sr-why"), by: by(), ts: Date.now() };
    if (await write(db => db.doc("events/" + e.id).update({ data: { stateReport: sr } }), "Reporting decision saved")) { audit("Documented abuse reporting decision", rname(S.res[e.rid]), sr.reported ? "Reported " + sr.number : "Not reportable"); closeModal(); } },
  medobs: async () => { const doses = +v("mo-doses"), ng = +v("mo-ng") || 0, errs = +v("mo-err") || 0; if (!doses) return toast("Enter how many doses you watched.", true); if (errs > doses + ng) return toast("Errors can't be more than the opportunities observed.", true);
    const types = [...document.querySelectorAll("[id^=mo-t]")].filter(x => x.checked).map(x => x.dataset.val); const id = uid("mo");
    const rec = { type: "medobs", date: todayKey(), ts: Date.now(), observer: by(), nurse: v("mo-nurse"), hall: v("mo-hall"), doses, notGiven: ng, errors: errs, types, notes: v("mo-notes") };
    if (await write(db => db.doc("audits/" + id).set(rec), `Saved — error rate ${obsRate(rec)}%`)) { audit("Recorded med pass observation", rec.nurse, `${obsRate(rec)}%`); document.querySelector("[data-form=medobs]").reset(); } },
  mock: async () => { const rid = v("mk-scope"); closeModal(); S.mockRid = rid || null; S.mockAI = "loading"; if (S.view !== "survey") location.hash = "survey"; render();
    const F = complianceFindings();
    try { let prompt;
      if (rid) { const r = S.res[rid]; prompt = `${AI_RULES}\nAct as a state long-term care surveyor doing a record review for one resident in a mock survey. Using ONLY the record below, list potential deficiencies: for each give the F-tag, what in the record supports it, what you'd ask the nurse, and the fix. Then list 2–3 things that are in good shape. Mark everything as "potential" — you are not issuing citations. If the record is missing information, say what a surveyor would ask for rather than assuming. Under 300 words, short bullets.\nRecord: ${JSON.stringify({ ...resSummary(r), carePlan: r.carePlan, incidents30d: incidentsFor(r.id, 30 * DAY).map(e => ({ when: fmtDT(e.ts), ...e.data })), recent: recentActivity(r, 72), appFindings: F.filter(f => f.rid === rid).map(f => `${f.tag} ${f.title}: ${f.detail}`) })}`; }
      else prompt = `${AI_RULES}\nAct as a state survey team lead after the first walk-through of a mock survey at a skilled nursing facility. From the automated findings below: 1) the 5 issues most likely to be cited and why (F-tag, scope), 2) which residents you'd pull into the sample and why, 3) a 24-hour action plan for the DON. Mark everything as potential. Under 320 words, short bullets with room numbers.\nFindings: ${JSON.stringify(F.slice(0, 60).map(f => ({ tag: f.tag, level: SURV_SEV[f.sev], issue: f.title, detail: f.detail, room: f.rid ? rloc(S.res[f.rid]) : "facility", resident: f.rid ? rname(S.res[f.rid]) : "" })))}\nRounds today: ${ROUNDS.map(([id, t, tag, w, items]) => `${t} ${items.filter((_, i) => roundDoc(id).items[i]).length}/${items.length}`).join("; ")}`;
      const res = await aiCall(prompt, { purpose: "Mock survey", target: rid ? rname(S.res[rid]) : "Facility" }); S.mockAI = res.text; } catch { S.mockAI = null; } render(); },
  tplsave: async (f) => { const id = f.dataset.id; const dup = f.dataset.dup === "1"; const body = $("#ts-body").value; if (!v("ts-title") || body.trim().length < 10) return toast("Add a title and the template text.", true);
    const base = { title: v("ts-title"), cat: v("ts-cat"), kind: v("ts-kind"), body, updatedBy: by(), updatedAt: Date.now() };
    if (!id || dup) { const nid = uid("t"); if (await write(db => db.doc("templates/" + nid).set({ ...base, custom: true, owner: S.session.sid, ownerName: S.session.name, shared: chk("ts-share") }), "Template saved")) { audit("Created note template", base.title); closeModal(); } return; }
    const t = allTemplates().find(x => x.id === id); const upd = chk("ts-reset") ? { body: null, title: null, cat: null, kind: null, updatedBy: by(), updatedAt: Date.now() } : { ...base, ...(t.custom ? { shared: chk("ts-share") } : {}) };
    if (await write(db => S.tpl[id] ? db.doc("templates/" + id).update(upd) : db.doc("templates/" + id).set(upd), chk("ts-reset") ? "Starter template restored" : "Template updated for everyone")) { audit(t.custom ? "Edited my note template" : "Edited facility note template", base.title); closeModal(); } },
  hubedit: async (f) => { const id = f.dataset.id; const reset = chk("he-reset"); const upd = { body: reset ? null : $("#he-body").value, updatedBy: by(), updatedAt: Date.now() }; if ($("#he-title")) upd.title = v("he-title");
    if (await write(db => S.hub[id] ? db.doc("hub/" + id).update(upd) : db.doc("hub/" + id).set(upd), reset ? "Starter content restored" : "Saved for all staff")) { audit(reset ? "Restored hub content" : "Edited hub content", id); closeModal(); } },
  hubnew: async () => { if (!v("hn-title")) return toast("Give the card a title.", true); const id = uid("h");
    if (await write(db => db.doc("hub/" + id).set({ custom: true, cat: v("hn-cat"), title: v("hn-title"), body: $("#hn-body").value, updatedBy: by(), updatedAt: Date.now() }), "Card added")) { audit("Added hub card", v("hn-title")); closeModal(); } },
  facts: async () => { const upd = {}; FACTS.forEach(([k]) => upd[k] = v("f-" + k)); upd.updatedBy = by(); upd.updatedAt = Date.now();
    if (await write(db => S.hub.facts ? db.doc("hub/facts").update(upd) : db.doc("hub/facts").set(upd), "Facility facts saved")) { audit("Edited facility quick facts", ""); closeModal(); } },
  qedit: async (f) => { const r = S.res[f.dataset.rid]; const fld = f.dataset.f; let upd = {}, detail = "";
    if (fld === "code") { if (!chk("q-ok")) return ($("#q-err").textContent = "Confirm you checked the signed order or advance directive."); upd.code = v("q-v"); detail = `${r.code} → ${upd.code}`; }
    if (fld === "allergies") { const keep = [...f.querySelectorAll("input[type=checkbox][data-val]")].filter(x => x.checked).map(x => x.dataset.val); if (v("q-new")) keep.push(v("q-new")); upd.allergies = keep.length ? keep : ["NKDA"]; detail = upd.allergies.join(", "); }
    if (fld === "fall") { upd.fallRisk = v("q-v"); detail = upd.fallRisk; }
    if (fld === "diet") { if (!v("q-v")) return ($("#q-err").textContent = "Enter the diet order."); upd.diet = v("q-v"); detail = upd.diet; }
    if (fld === "flags") { const keep = [...f.querySelectorAll("input[type=checkbox][data-val]")].filter(x => x.checked).map(x => x.dataset.val); if (v("q-new")) keep.push(v("q-new")); upd.flags = keep; detail = keep.join(", ") || "none"; }
    if (await write(db => db.doc("residents/" + r.id).update(upd), "Profile updated")) { audit("Updated resident profile (" + fld + ")", rname(r), detail); closeModal(); } },
  login: async () => { let err; try { err = await signIn(v("lg-email"), $("#lg-pw").value); } catch (e) { console.warn(e); err = "Sign-in hit an error on this browser. Reload the page and try again."; } if (err) $("#lg-err").textContent = err; else { if (!location.hash || location.hash === "#dashboard") location.hash = myShiftAllowed() ? "myshift" : "dashboard"; render(); setTimeout(() => { try { copilotTick(true); } catch {} }, 700); } },
  unlock: async () => { const err = await signIn(S.session.email, $("#ul-pw").value); if (err) $("#ul-err").textContent = "Incorrect password."; else render(); },
  sigask: () => { const q = ($("#sig-q").value || "").trim(); if (!q) return; $("#sig-q").value = ""; location.hash = "copilot"; setTimeout(() => sendChat(q), 150); },
  chat: (f) => { const ta = f.querySelector("textarea"); const t = ta.value; ta.value = ""; sendChat(t); },
  vitals: async () => { const r = S.res[v("v-rid")]; if (!r) return ($("#v-err").textContent = "Select a resident."); const vals = readVitals(); if (!Object.keys(vals).length) return ($("#v-err").textContent = "Enter at least one reading.");
    for (const [k, lim] of Object.entries({ sbp: [40, 280], dbp: [20, 180], hr: [20, 250], rr: [4, 60], temp: [88, 110], spo2: [50, 100], bg: [10, 800], pain: [0, 10], wt: [50, 600] })) if (vals[k] != null && (vals[k] < lim[0] || vals[k] > lim[1])) return ($("#v-err").textContent = `${k.toUpperCase()} ${vals[k]} is outside the possible range (${lim[0]}–${lim[1]}). Check the reading.`);
    const entry = { ts: Date.now(), by: by(), ...vals }; const vitals = [...(r.vitals || []), entry].sort((a, b) => a.ts - b.ts).slice(-60);
    if (!(await write(db => db.doc("residents/" + r.id).update({ vitals })))) return;
    audit("Recorded vital signs", rname(r), VK.filter(k => vals[k] != null).map(k => `${k} ${vals[k]}`).join(", "));
    const al = alertsFor({ ...r, vitals }).filter(a => a.ts === entry.ts);
    if (al.length) { const tier = al[0].tier;
      if (!tasksList().some(t => t.rid === r.id && t.type === "Vital signs" && !taskDoneRec(t))) await write(() => addTask({ rid: r.id, hall: r.hall, title: "Recheck vital signs — abnormal reading", type: "Vital signs", due: hhmm(Date.now() + (tier >= 2 ? 30 : 60) * MIN), priority: tier >= 2 ? "Urgent" : "High", assignee: by() }));
      openModal("Vitals saved — flags raised", `<div class="small muted">${esc(rname(r))} · ${esc(rloc(r))}</div>${al.map(a => `<div class="small">${sevChip(a.tier)} <b>${esc(a.label)}</b> — ${esc(a.detail)} <span class="faint">(${esc(a.rule)})</span></div>`).join("")}<div class="hint">A recheck task was added. ${tier === 3 ? "Emergency threshold met: follow the facility emergency protocol and notify the provider now." : tier === 2 ? "Urgent review: assess the resident and notify the provider." : "Monitor and recheck per protocol."}</div>`,
        `<button class="btn" data-act="close">Done</button>${can("incidents") && tier >= 2 ? `<button class="btn" data-act="incident" data-rid="${r.id}" data-kind="Sudden change in condition">Start change in condition</button>` : ""}${can("notify") ? `<button class="btn pri" data-act="notify" data-rid="${r.id}" data-reason="${esc(al.map(a => a.detail).join(", "))}">Notify provider</button>` : ""}`);
    } else { closeModal(); toast("Vitals saved — within parameters"); } },
  note: async (f) => { const p = f.dataset.p; const r = S.res[v(p + "-rid")]; const text = v(p + "-final"); const err = $(`#${p}-err`);
    if (!r) return (err.textContent = "Select the resident."); if (text.length < 10) return (err.textContent = "Write or generate the final note before saving."); if (/\[[^\]]*\]/.test(text)) { const ta = $(`#${p}-final`); const i = text.search(/\[[^\]]*\]/); try { ta.focus(); ta.setSelectionRange(i, text.indexOf("]", i) + 1); } catch {} return (err.textContent = "Fill in or delete every [bracketed] blank before saving — the first one is highlighted."); } if (!chk(p + "-approve")) return (err.textContent = "Confirm you reviewed the note before saving.");
    const ai = !!(S.noteDraft && S.noteDraft.p === p && S.noteDraft.ai);
    const dchk = docCheck(v(p + "-kind"), text); if (dchk.missing.length && S.docOverride !== text) { S.docPending = { p }; S.docOverride = null; openModal("Before you sign", `<div class="stack"><p class="small">This <b>${esc(v(p + "-kind").toLowerCase())}</b> may be missing ${dchk.missing.length} item${dchk.missing.length === 1 ? "" : "s"} surveyors look for:</p><ul class="checklist">${dchk.missing.map(x => `<li>${esc(x)}</li>`).join("")}</ul><p class="faint tiny">If it didn't happen or doesn't apply, you can sign as written. Never add something you didn't do or see.</p></div>`, `<button class="btn" data-act="docfix">Go back and add</button><button class="btn pri" data-act="docsign" data-p="${p}">Sign as written</button>`); S.docText = text; return; }
    S.docOverride = null;
    if (!(await write(() => addEvent("note", r, { kind: v(p + "-kind"), text, raw: v(p + "-raw"), ai, approvedBy: by() }), "Note saved to " + rname(r) + "'s record"))) return;
    audit("Saved nursing note", rname(r), v(p + "-kind") + (ai ? " (AI-assisted)" : "")); S.noteDraft = null;
    if (p === "nm") closeModal(); else { ["-raw", "-final"].forEach(s => $("#" + p + s).value = ""); $("#" + p + "-approve").checked = false; $("#" + p + "-aiout").innerHTML = ""; render(); } },
  notify: async () => { const r = S.res[v("n-rid")]; const st = v("n-status");
    if (!(await write(() => addEvent("notify", r, { to: v("n-to"), name: v("n-name"), reason: v("n-reason"), sbar: v("n-sbar"), status: st, response: v("n-resp") }), "Notification recorded"))) return;
    audit("Recorded notification", rname(r), `${v("n-to")}: ${v("n-reason")}`); closeModal(); },
  notifyresp: async (f) => { const e = S.events.find(x => x.id === f.dataset.id); const r = S.res[e.rid];
    if (!(await write(db => db.doc("events/" + e.id).update({ data: { status: "acknowledged", response: v("r-resp"), respondedAt: Date.now() } }), "Response saved"))) return;
    if (chk("r-order") && r) await write(db => db.doc("residents/" + r.id).update({ orders: [...(r.orders || []), { id: uid("o"), text: v("r-resp"), by: e.data.name + " (telephone order taken by " + by() + ")", ts: Date.now(), verified: false }] }));
    audit("Recorded provider response", rname(r), v("r-resp")); closeModal(); },
  incident: async () => { const r = S.res[v("i-rid")]; const err = $("#i-err"); if (!r) return (err.textContent = "Select the resident."); if (!v("i-title")) return (err.textContent = "Add a short title."); if (!chk("i-verify")) return (err.textContent = "Confirm you verified the entries.");
    const vv = {}; ["sbp", "dbp", "hr", "rr", "temp", "spo2", "bg", "pain"].forEach(k => { if (v("iv-" + k) !== "") vv[k] = +v("iv-" + k); });
    const kind = v("i-kind"); const when = new Date(v("i-when")).getTime() || Date.now(); const notified = { provider: chk("i-np"), family: chk("i-nf"), don: chk("i-nd") };
    const data = { kind, title: v("i-title"), findings: v("i-find"), vitals: Object.entries(vv).map(([k, x]) => `${k.toUpperCase()} ${x}`).join(", "), interventions: v("i-int"), notified, followup: v("i-fu"), outcome: v("i-out") || "Pending", severity: v("i-sev"), possibleAbuse: chk("i-abuse"), narrative: $("#i-narr") ? $("#i-narr").value : "" };
    if (!(await write(db => db.collection("events").doc(uid("e")).set({ type: "incident", rid: r.id, hall: r.hall, ts: when, by: by(), role: S.session.role, data }), "Report saved"))) return;
    if (Object.keys(vv).length) await write(db => db.doc("residents/" + r.id).update({ vitals: [...(r.vitals || []), { ts: when, by: by(), ...vv }].sort((a, b) => a.ts - b.ts).slice(-60) }));
    for (const [k, label] of [["provider", "Provider"], ["family", "Family"]]) if (!notified[k]) await write(() => addEvent("notify", r, { to: label, name: label === "Provider" ? r.physician.name : (r.contacts[0] || {}).name, reason: `${kind}: ${data.title}`, status: "pending", sbar: "" }));
    const fu = { "Fall": [["Post-fall assessment and neuro check", 60], ["Post-fall follow-up assessment", 4 * 60]], "Hypoglycemia": [["Recheck blood glucose (15 minutes)", 15]], "Hyperglycemia": [["Recheck blood glucose", 60]], "Respiratory distress": [["Reassess respiratory status and SpO₂", 30]], "Chest pain": [["Reassess chest pain and vitals", 15]], "Altered mental status": [["Reassess mental status and vitals", 60]] }[kind] || [["Follow-up assessment", 60]];
    for (const [title, mins] of fu) await write(() => addTask({ rid: r.id, hall: r.hall, title, type: kind === "Fall" ? "Fall follow-up" : kind.includes("glycemia") ? "Blood glucose" : "Assessment", due: hhmm(Date.now() + mins * MIN), priority: mins <= 30 ? "Urgent" : "High", assignee: by() }));
    audit("Filed incident report", rname(r), `${kind}: ${data.title}`); S.incNarr = null; closeModal(); toast(`Follow-up task${fu.length > 1 ? "s" : ""} added${!notified.provider || !notified.family ? " · outstanding notifications listed on the dashboard" : ""}`); },
  incoutcome: async (f) => { const e = S.events.find(x => x.id === f.dataset.id); if (await write(db => db.doc("events/" + e.id).update({ data: { outcome: v("o-out") || "Pending" } }), "Outcome updated")) { audit("Updated incident outcome", rname(S.res[e.rid]), v("o-out")); closeModal(); } },
  give: async (f) => { const r = S.res[f.dataset.rid]; const m = r.meds.find(x => x.id === f.dataset.mid); const T = f.dataset.t;
    if (v("g-wrist").toUpperCase() !== wristCode(r)) return toast("Wristband doesn't match this resident — stop and check identity.", true);
    if (v("g-code").toUpperCase() !== medCode(r, m)) return toast("Medication barcode doesn't match this order — don't give it.", true);
    if (!["resident", "drug", "dose", "route", "time"].every(x => chk("g-r-" + x))) return toast("Confirm all 5 rights first.", true);
    if (HIGH_ALERT.test(m.cls) && (!v("g-wit") || !/^\d{4}$/.test(v("g-pin")))) return toast("High-alert medication: choose a witness and enter a 4-digit PIN.", true);
    const rec = { rid: r.id, hall: r.hall, medId: m.id, med: `${m.name} ${m.dose} ${m.route}`, date: todayKey(), slot: T, status: "Administered", prn: false, ts: Date.now(), by: by(), role: S.session.role, scanned: true, ...(HIGH_ALERT.test(m.cls) ? { witness: v("g-wit") } : {}) };
    if (m.key === "lisp") { if (!v("g-bg") || v("g-units") === "") return toast("Enter the BG and the units given.", true); rec.bg = +v("g-bg"); rec.units = v("g-units"); }
    if (await write(db => db.doc("mar/" + marId(r.id, m.id, T)).set(rec))) { audit("Documented medication", rname(r), `${rec.med} ${T}: Administered`); closeModal();
      if (rec.bg) { const vitals = [...(r.vitals || []), { ts: Date.now(), by: by(), bg: rec.bg }].slice(-60); await write(db => db.doc("residents/" + r.id).update({ vitals })); } } },
  mardoc: async (f) => { const r = S.res[f.dataset.rid]; const m = r.meds.find(x => x.id === f.dataset.mid); const T = f.dataset.t; const st = v("md-st");
    const rec = { rid: r.id, hall: r.hall, medId: m.id, med: `${m.name} ${m.dose} ${m.route}`, date: todayKey(), slot: T, status: st, prn: false, reason: [v("md-r"), v("md-d")].filter(Boolean).join(" — "), ts: Date.now(), by: by(), role: S.session.role };
    const prev = S.mar[marId(r.id, m.id, T)]; if (prev) rec.corrects = `${prev.status} by ${prev.by} at ${fmtT(prev.ts)}`;
    if (!(await write(db => db.doc("mar/" + marId(r.id, m.id, T)).set(rec), `${m.name}: ${st}`))) return;
    if (chk("md-notify")) await write(() => addEvent("notify", r, { to: "Provider", name: r.physician.name, reason: `${m.name} ${T} ${st.toLowerCase()}: ${v("md-r")}`, status: "pending", sbar: "" }));
    audit(prev ? "Corrected medication documentation" : "Documented medication", rname(r), `${rec.med} ${T}: ${st} (${rec.reason})`); closeModal(); },
  prn: async (f) => { const r = S.res[f.dataset.rid]; const m = r.meds.find(x => x.id === v("p-mid")); if (!chk("p-ok")) return toast("Confirm the last-dose and indication check first.", true);
    if (medFlags(r, m).some(x => x.lvl === "block")) return toast("Blocked by a safety alert. Clarify the order before giving.", true);
    const ts = Date.now(); const id = `${todayKey()}_${r.id}_${m.id}_prn${ts}`;
    const rec = { rid: r.id, hall: r.hall, medId: m.id, med: `${m.name} ${m.dose} ${m.route}`, date: todayKey(), slot: "PRN", status: "Administered", prn: true, reason: v("p-reason"), pain: v("p-pain") === "" ? null : +v("p-pain"), ts, by: by(), role: S.session.role, effect: null };
    if (!(await write(db => db.doc("mar/" + id).set(rec), "PRN documented · reassessment due " + fmtT(ts + H)))) return;
    await write(() => addTask({ rid: r.id, hall: r.hall, title: `PRN effectiveness: ${m.name}`, type: "PRN effectiveness", due: hhmm(ts + H), priority: "High", assignee: by(), marId: id }));
    if (rec.pain != null) await write(db => db.doc("residents/" + r.id).update({ vitals: [...(r.vitals || []), { ts, by: by(), pain: rec.pain }].slice(-60) }));
    audit("Documented PRN", rname(r), `${rec.med} for ${rec.reason}`); closeModal(); },
  prneffect: async (f) => { const id = f.dataset.id; const p = S.mar[id]; const r = S.res[p.rid]; const effect = `${v("e-eff")}${v("e-pain") !== "" ? ", pain " + v("e-pain") + "/10" : ""}`;
    if (!v("e-note")) return toast("Add a reassessment note.", true);
    if (!(await write(db => db.doc("mar/" + id).update({ effect, effectAt: Date.now(), effectBy: by() }), "Effectiveness documented"))) return;
    await write(() => addEvent("note", r, { kind: "PRN effectiveness", text: `${p.med} given ${fmtT(p.ts)} for ${p.reason}. Reassessed: ${effect}. ${v("e-note")}`, ai: false }));
    if (v("e-pain") !== "") await write(db => db.doc("residents/" + r.id).update({ vitals: [...(r.vitals || []), { ts: Date.now(), by: by(), pain: +v("e-pain") }].slice(-60) }));
    const t = Object.values(S.tasks).find(t => t.marId === id && !taskDoneRec(t)); if (t) await write(db => db.doc("tasks/" + t.id).update({ done: { [t.date || todayKey()]: { by: by(), ts: Date.now(), doc: effect + " — " + v("e-note") } } }));
    audit("Documented PRN effectiveness", rname(r), effect); closeModal(); },
  taskact: async (f) => { const t = S.tasks[f.dataset.id]; if (!t || !canTask(t)) return; const a = v("ta-act"), why = v("ta-why"), key = taskKey(t), who = { by: by(), ts: Date.now() }; const res = rname(S.res[t.rid]);
    if (a !== "start" && why.length < 5) return ($("#ta-err").textContent = "Give a short reason.");
    if (["defer", "transfer", "cancel"].includes(a) && !canManageTask()) return ($("#ta-err").textContent = "Ask the nurse to do this.");
    let upd, msg;
    if (a === "start") { upd = { started: { [key]: who } }; msg = "Task started"; }
    else if (a === "escalate") { upd = { escalated: { [key]: { ...who, reason: why } } }; msg = "Escalated to the nurse"; }
    else if (a === "defer") { const to = v("ta-time"); if (!to) return ($("#ta-err").textContent = "Choose the new time."); const now = new Date(); if (to <= `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`) return ($("#ta-err").textContent = "Choose a time later today."); upd = { defer: { [key]: { ...who, to, from: t.due, reason: why } } }; msg = "Deferred to " + to; }
    else if (a === "transfer") { const to = v("ta-to"); if (!to || to === t.assignee) return ($("#ta-err").textContent = "Choose a different person."); upd = { assignee: to, history: [...(t.history || []), { ...who, action: "Transferred", from: t.assignee || "Unassigned", to, reason: why }] }; msg = "Transferred to " + to; }
    else if (a === "cancel") { upd = { cancelled: { ...who, reason: why } }; msg = "Task cancelled"; }
    else return;
    if (await write(db => db.doc("tasks/" + t.id).update(upd), msg)) { audit(msg, res, `${t.title}${why ? ": " + why : ""}`); closeModal(); } },
  taskreview: async (f) => { const t = S.tasks[f.dataset.id]; if (!t || !canReviewTasks()) return; const note = v("tr-note"); if (note.length < 8) return ($("#tr-err").textContent = "Write a short review note."); const key = taskKey(t), rv = { by: by(), ts: Date.now(), note }; const d = taskDoneRec(t), e = taskOcc(t, "escalated"); const upd = {};
    if (d && d.status && d.status !== "Completed" && !d.review) upd.done = { [key]: { review: rv } }; if (e && !e.resolved) upd.escalated = { [key]: { resolved: rv } };
    if (await write(db => db.doc("tasks/" + t.id).update(upd), "Review recorded")) { audit("Reviewed task", rname(S.res[t.rid]), `${t.title}: ${note}`); closeModal(); } },
  complete: async (f) => { const t = S.tasks[f.dataset.id]; const doc = v("c-doc"); const out = v("c-out") || "Completed";
    if (out !== "Completed") { const reason = v("c-why"); if (!reason) return ($("#c-err").textContent = "Choose a reason."); const key = taskKey(t);
      if (await write(db => db.doc("tasks/" + t.id).update({ done: { [key]: { status: out, reason, by: by(), ts: Date.now(), doc } } }), out + " — sent for nurse review")) { audit("Task " + out.toLowerCase(), rname(S.res[t.rid]), `${t.title}: ${reason}${doc ? " — " + doc : ""}`); closeModal(); } return; }
    if (doc.length < 8) return ($("#c-err").textContent = "Document what was done (at least a short sentence) before completing.");
    if (t.marId && S.mar[t.marId] && !S.mar[t.marId].effect) await write(db => db.doc("mar/" + t.marId).update({ effect: doc, effectAt: Date.now(), effectBy: by() }));
    const key = t.recurring ? todayKey() : (t.date || todayKey());
    if (await write(db => db.doc("tasks/" + t.id).update({ done: { [key]: { status: "Completed", by: by(), ts: Date.now(), doc } } }), "Task completed")) { audit("Completed task", rname(S.res[t.rid]), `${t.title}: ${doc}`); closeModal(); } },
  newtask: async () => { const r = S.res[v("t-rid")]; if (!r || !v("t-title")) return toast("Choose a resident and describe the task.", true);
    if (await write(db => { const id = uid("k"); return db.doc("tasks/" + id).set({ id, rid: r.id, hall: r.hall, title: v("t-title"), type: v("t-type"), due: v("t-due"), priority: v("t-pri"), assignee: v("t-as"), recurring: v("t-rec") === "1", date: v("t-rec") === "1" ? null : todayKey(), done: {}, createdBy: by(), createdAt: Date.now() }); }, "Task created")) { audit("Created task", rname(r), v("t-title")); closeModal(); } },
  lab: async (f) => { const r = S.res[f.dataset.rid]; const labs = r.labs.map(l => l.id === f.dataset.id ? { ...l, status: "Resulted", result: v("l-res"), resultedAt: Date.now(), resultedBy: by() } : l);
    if (!(await write(db => db.doc("residents/" + r.id).update({ labs }), "Lab result saved"))) return;
    if (chk("l-notify")) await write(() => addEvent("notify", r, { to: "Provider", name: r.physician.name, reason: `Lab result: ${labs.find(l => l.id === f.dataset.id).test}`, status: "pending", sbar: v("l-res") }));
    audit("Entered lab result", rname(r)); closeModal(); },
  handoff: async () => { const text = v("ho-text"); if (text.length < 20) return ($("#ho-err").textContent = "Write or draft the handoff first."); if (!chk("ho-approve")) return ($("#ho-err").textContent = "Confirm you reviewed the report.");
    const sh = shiftNow(); if (await write(() => addEvent("handoff", null, { scope: S.filters.hoHall, shift: `${sh.name} → ${sh.next}`, text, ack: null }), "Handoff saved for the incoming nurse")) { audit("Saved shift handoff", S.filters.hoHall === "all" ? "Facility" : hallName(S.filters.hoHall)); $("#ho-text").value = ""; $("#ho-approve").checked = false; } },
  params: async (f) => { const r = S.res[f.dataset.rid]; const p = {}; ["sbpLo", "sbpHi", "hrLo", "hrHi", "rrHi", "tempHi", "spo2Lo", "bgLo", "bgHi", "wtPct"].forEach(k => p[k] = +v("pp-" + k));
    if (await write(db => db.doc("residents/" + r.id).update({ params: p }), "Parameters updated")) { audit("Changed alert parameters", rname(r), JSON.stringify(p)); closeModal(); } },
  staff: async () => { const email = v("s-email").toLowerCase(); if (!email || !v("s-name") || $("#s-pw").value.length < 10) return ($("#s-err").textContent = "Enter a name, email and a password of at least 10 characters.");
    if (Object.values(S.staff).some(s => s.email === email)) return ($("#s-err").textContent = "That email already has an account.");
    const id = email.replace(/[^a-z0-9]/g, "-").slice(0, 60); const pw = await sha(email + "|" + $("#s-pw").value);
    if (await write(db => db.doc("staff/" + id).set({ email, name: v("s-name"), role: v("s-role"), hall: v("s-hall") || null, pw, active: true, demo: false }), "Staff account created")) { audit("Created staff account", email, v("s-role")); closeModal(); } },
  hall: async () => { const id = v("h-id"); if (!/^[A-Za-z0-9]{1,8}$/.test(id) || halls().some(h => h.id === id)) return ($("#h-err").textContent = "Use a short unique hall number, e.g. 500.");
    const hs = [...halls(), { id, name: v("h-name") || "Hall " + id, unit: v("h-unit"), capacity: +v("h-cap") || 0 }];
    if (await write(db => db.doc("config/facility").update({ halls: hs }), "Hall added")) { audit("Added hall", "Hall " + id); closeModal(); } },
  admit: async () => { const hall = v("a-hall"); if (!v("a-first") || !v("a-last") || !v("a-room")) return ($("#a-err").textContent = "Enter first name, last name and room.");
    const id = uid("r"); const doc = { id, first: v("a-first"), last: v("a-last"), sex: v("a-sex"), dob: v("a-dob"), hall, room: v("a-room"), bed: v("a-bed") || "A", admit: todayKey(), payer: v("a-payer"), code: v("a-code"), allergies: v("a-all") ? v("a-all").split(",").map(s => s.trim()).filter(Boolean) : ["NKDA"], dx: v("a-dx").split(",").map(s => s.trim()).filter(Boolean), history: "", physician: { name: v("a-phys"), phone: "" }, pharmacy: (Object.values(S.res)[0] || {}).pharmacy || "", diet: v("a-diet") || "Regular", mobility: "To be assessed", fallRisk: v("a-fall"), cognition: "To be assessed", behavior: "To be assessed", adl: {}, contacts: [], carePlan: [], treatments: [], orders: [], labs: [], baseline: { loc: "Alert, oriented x3" }, params: { sbpLo: 90, sbpHi: 160, hrLo: 50, hrHi: 110, rrHi: 24, tempHi: 100.4, spo2Lo: 92, bgLo: 70, bgHi: 300, wtPct: 5 }, meds: [], vitals: [], fictional: true };
    if (!(await write(db => db.doc("residents/" + id).set(doc), "Resident admitted"))) return;
    await write(() => addTask({ rid: id, hall, title: "Admission assessment documentation", type: "Documentation", due: hhmm(Date.now() + 2 * H), priority: "High", assignee: by() }));
    audit("Admitted resident", doc.first + " " + doc.last, "Room " + doc.room + "-" + doc.bed); closeModal(); location.hash = "r-" + id; },
};
document.addEventListener("submit", ev => { const f = ev.target.closest("form[data-form]"); if (!f) return; ev.preventDefault(); const fn = FORM[f.dataset.form]; if (fn) fn(f); });

function paramsModal(rid) { const r = S.res[rid]; const p = r.params || {};
  openModal("Alert parameters", `<form class="form" data-form="params" id="ppf" data-rid="${rid}"><div><b>${esc(rname(r))}</b> — enter values from the provider's orders.</div><div class="fgrid">${[["sbpLo", "SBP low"], ["sbpHi", "SBP high"], ["hrLo", "HR low"], ["hrHi", "HR high"], ["rrHi", "RR high"], ["tempHi", "Temp alert °F"], ["spo2Lo", "SpO₂ goal %"], ["bgLo", "BG low"], ["bgHi", "BG high"], ["wtPct", "Weight change %"]].map(([k, l]) => `<label class="field"><span>${l}</span><input type="number" step="0.1" id="pp-${k}" value="${p[k] ?? ""}" required></label>`).join("")}</div></form>`, `<button class="btn" data-act="close">Cancel</button><button class="btn pri" type="submit" form="ppf">Save parameters</button>`); }
function staffModal() { openModal("Add staff account", `<form class="form" data-form="staff" id="sf"><div class="fgrid"><label class="field"><span>Full name & credentials</span><input type="text" id="s-name" required></label><label class="field"><span>Email</span><input type="email" id="s-email" required></label></div>
  <div class="fgrid"><label class="field"><span>Role</span><select id="s-role">${ROLES.map(r => `<option>${r}</option>`).join("")}</select></label><label class="field"><span>Home hall</span><select id="s-hall"><option value="">None</option>${halls().map(h => `<option value="${h.id}">${esc(h.name)}</option>`).join("")}</select></label></div>
  <label class="field"><span>Temporary password (10+ characters)</span><input type="password" id="s-pw" autocomplete="new-password" required></label><div class="err" id="s-err"></div></form>`, `<button class="btn" data-act="close">Cancel</button><button class="btn pri" type="submit" form="sf">Create account</button>`); }
function hallModal() { openModal("Add hall", `<form class="form" data-form="hall" id="hf"><div class="fgrid"><label class="field"><span>Hall number</span><input type="text" id="h-id" placeholder="500" required></label><label class="field"><span>Display name</span><input type="text" id="h-name" placeholder="Diamond Hall"></label><label class="field"><span>Unit type</span><input type="text" id="h-unit" placeholder="Long-term care"></label><label class="field"><span>Bed capacity</span><input type="number" id="h-cap" min="1" required></label></div><div class="err" id="h-err"></div></form>`, `<button class="btn" data-act="close">Cancel</button><button class="btn pri" type="submit" form="hf">Add hall</button>`); }
function admitModal(hall) { openModal("Admit resident", `<form class="form" data-form="admit" id="af"><div class="hint">Demonstration environment — use fictional details only.</div>
  <div class="fgrid"><label class="field"><span>First name</span><input type="text" id="a-first" required></label><label class="field"><span>Last name</span><input type="text" id="a-last" required></label><label class="field"><span>Sex</span><select id="a-sex"><option>F</option><option>M</option></select></label><label class="field"><span>Date of birth</span><input type="date" id="a-dob"></label></div>
  <div class="fgrid"><label class="field"><span>Hall</span><select id="a-hall">${halls().map(h => `<option value="${h.id}" ${h.id === hall ? "selected" : ""}>${esc(h.name)}</option>`).join("")}</select></label><label class="field"><span>Room</span><input type="text" id="a-room" required></label><label class="field"><span>Bed</span><input type="text" id="a-bed" value="A"></label><label class="field"><span>Code status</span><select id="a-code"><option>Full Code</option><option>DNR-CC</option><option>DNR-CCA</option></select></label></div>
  <div class="fgrid"><label class="field"><span>Allergies (comma-separated)</span><input type="text" id="a-all" placeholder="NKDA"></label><label class="field"><span>Diagnoses (comma-separated)</span><input type="text" id="a-dx"></label></div>
  <div class="fgrid"><label class="field"><span>Attending</span><input type="text" id="a-phys"></label><label class="field"><span>Diet</span><input type="text" id="a-diet"></label><label class="field"><span>Fall risk</span><select id="a-fall"><option>Low</option><option>Moderate</option><option>High</option></select></label><label class="field"><span>Payer</span><input type="text" id="a-payer"></label></div><div class="err" id="a-err"></div></form>`, `<button class="btn" data-act="close">Cancel</button><button class="btn pri" type="submit" form="af">Admit</button>`); }

// ---------- routing ----------
function route() { const h = (location.hash || "").slice(1) || "dashboard"; if (h !== S.view) { if (h.startsWith("r-") && S.view !== h) S.tab = "overview"; S.view = h; window.scrollTo(0, 0); } closeModal(); render(); }
window.addEventListener("hashchange", route);
loadSession(); S.view = (location.hash || "").slice(1) || "dashboard"; render(); boot();
})();
