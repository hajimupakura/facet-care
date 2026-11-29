(() => {

const ROLES = [
  { id: "don", name: "DON / ADON", sub: "Whole building", quote: "See every hall's risk before morning meeting, and the decisions waiting on you.", items: [["Needs your decision", "emergencies, staff concerns, shift approvals and survey risks in one list"], ["Hall by hall", "census, late doses, overdue tasks and who's on duty"], ["Predicted risk", "rehospitalization, falls and infection clusters across the building"], ["Morning Meeting", "the 24-hour report, ready when you walk in"]] },
  { id: "rn", name: "RN · charge nurse", sub: "Assess, plan, supervise", quote: "Know who needs an RN assessment, which admissions are due, and which care plans don't match the chart.", items: [["RN responsibilities", "changes in condition, 72-hour admissions, 14-day care-plan reviews"], ["Care plan suggestions", "problems the chart supports but the plan is missing"], ["Guided admissions", "med rec with allergy checks and tasks created for you"], ["Resident summary", "ask the co-pilot about anyone's week"]] },
  { id: "lpn", name: "LPN", sub: "Hall nurse", quote: "Your residents, your pass, your notes, and one tap to get the RN.", items: [["Do this now", "ranked by clinical priority, then time"], ["Pass Planner and eMAR", "barcode scan and the five rights every dose"], ["Escalate to RN", "creates an urgent task and a hall message"], ["Documentation checker", "catches what surveyors look for before you sign"]] },
  { id: "medtech", name: "Med tech", sub: "Med cart", quote: "A med pass that stops mistakes before they happen.", items: [["Pass Planner", "time-critical doses first"], ["Scan-to-give", "wrong resident or wrong med blocks the dose"], ["Witness for high-alert drugs", "second-person PIN for insulin, opioids and anticoagulants"], ["PRN follow-up", "reminders at the right time"]] },
  { id: "stna", name: "STNA", sub: "Direct care", quote: "Who needs turning, who gets a shower, and a button to tell the nurse.", items: [["My residents", "care cards with mobility, diet and toileting"], ["Turns and showers", "tick boxes with overdue flags"], ["Report to your nurse", "falls, skin changes, pain and refused meals in one tap"], ["No medication screens", "only what an STNA needs"]] },
  { id: "admin", name: "Administrator", sub: "Operations", quote: "Census, staffing, compliance and quality in one view, without opening a chart.", items: [["Occupancy and payer mix", "by hall, from face sheets"], ["Staffing", "open shifts and approvals"], ["Survey Ready and QAPI", "risk and progress against goals"], ["Training compliance", "who's due for which in-service"]] },
];
const tabs = document.getElementById("tabs"), panel = document.getElementById("rolepanel");
function showRole(id) {
  const r = ROLES.find(x => x.id === id);
  tabs.querySelectorAll(".tab").forEach(b => b.setAttribute("aria-selected", b.dataset.id === id ? "true" : "false"));
  panel.innerHTML = `<span class="eyebrow">${r.name}</span><p class="quote">${r.quote}</p><ol>${r.items.map(([a, b]) => `<li><b>${a}:</b> ${b}</li>`).join("")}</ol><div><a class="btn pri" href="#book">See it for your role</a></div>`;
}
tabs.innerHTML = ROLES.map(r => `<button class="tab" role="tab" data-id="${r.id}" aria-selected="false">${r.name}<small>${r.sub}</small></button>`).join("");
tabs.addEventListener("click", e => { const b = e.target.closest(".tab"); if (b) showRole(b.dataset.id); });
showRole("don");

// hero role preview (fictional data)
const PREV = {
  DON: { h: "Good morning, Monique", chip: "Facility · 79 residents", items: [[3, "Room 102-A · SpO₂ 85%, NEWS2 9", "Review"], [2, "Evening STNA call-off on Diamond", "Staff it"], [1, "2 pickup requests to approve", "Approve"], [1, "Survey risk: unsigned note, Emerald", "Fix"]], say: "Diamond Hall needs you most: 2 urgent residents and 8 overdue tasks." },
  RN: { h: "Good morning, Grace", chip: "Charge nurse · Ruby Hall", items: [[3, "Assess Pearl Langdon · BG 52", "Go"], [2, "Admission 72 h: care plan due", "Open"], [1, "Care plan missing: fall risk, 2 residents", "Review"], [0, "8:00 pass · 18 of 26 given", "Go"]], say: "Start with Pearl Langdon in 101-A. Blood sugar is 52." },
  "Med tech": { h: "Good morning, Corinne", chip: "Med cart · Sapphire", items: [[2, "8:00 pass · 4 doses past window", "Go"], [1, "Insulin: BG check first, 3 residents", "Go"], [1, "PRN follow-up due · oxycodone 9:10", "Chart"], [0, "Narcotic count signed", "✓"]], say: "Heads up: the 12:00 pass starts in 15 minutes. 21 doses." },
  STNA: { h: "Good morning, Jordan", chip: "Direct care · Ruby Hall", items: [[2, "Turns due now · 6 residents", "Go"], [1, "Showers today · 2 of 7 done", "Go"], [1, "Nurse is watching 101-A closely", "Info"], [0, "Report a change to your nurse", "Tap"]], say: "You have 6 turns due now. Start with 101-A and 101-B." },
};
const rs = document.getElementById("rswitch"), rb = document.getElementById("rboard"); let cur = "DON", auto = true;
function drawRole(k) { cur = k; const P = PREV[k];
  rs.querySelectorAll("button").forEach(b => b.setAttribute("aria-selected", b.dataset.k === k ? "true" : "false"));
  rb.innerHTML = `<div class="rb-h"><b>${P.h}</b><span class="rb-chip">${P.chip}</span></div><div class="rb-list">${P.items.map(([t, l, a]) => `<div class="rb-item t${t}"><span class="d"></span><span>${l}</span><small>${a}</small></div>`).join("")}</div><div class="rb-say"><b>CO-PILOT SAYS</b>“${P.say}”</div><div class="faint small">Fictional demonstration data.</div>`; }
rs.innerHTML = Object.keys(PREV).map(k => `<button role="tab" data-k="${k}" aria-selected="false">${k}</button>`).join("");
rs.addEventListener("click", e => { const b = e.target.closest("button"); if (b) { auto = false; drawRole(b.dataset.k); } });
drawRole("DON");
const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
if (false) setInterval(() => { if (!auto) return; const ks = Object.keys(PREV); drawRole(ks[(ks.indexOf(cur) + 1) % ks.length]); }, 4500);

// co-pilot conversation samples
const QA = [
  ["Am I behind?", "You're a little behind. The 8:00 pass has 4 doses past their window, starting with room 104-B. Take them one at a time."],
  ["What happened with Mr. Garber this week?", "Bernard Garber, 102-A: oxygen 85% and breathing rate 30 this morning, NEWS2 9. Temp up to 100.9. New antibiotic order pending. Last note: provider notification in progress."],
  ["Who needs turning?", "Turns due now: 101-A, 101-B, 102-A, 103-B. Then showers for 105-A and 106-B."],
];
const qs = document.getElementById("qs"), cv = document.getElementById("convo");
function ask(i) { const [q, a] = QA[i]; qs.querySelectorAll("button").forEach((b, j) => b.setAttribute("aria-pressed", j === i ? "true" : "false"));
  cv.innerHTML = `<div class="msg ai">Good morning, Grace. You have 22 residents on Ruby Hall. Two need you first: Pearl Langdon and Bernard Garber.</div><div class="msg me">${q}</div><div class="msg ai">${a}</div>`; }
qs.innerHTML = QA.map(([q], i) => `<button type="button" data-i="${i}" aria-pressed="false">${q}</button>`).join("");
qs.addEventListener("click", e => { const b = e.target.closest("button"); if (b) ask(+b.dataset.i); });
ask(0);
document.getElementById("yr").textContent = new Date().getFullYear();

// ---- demo requests ----
const $ = id => document.getElementById(id);

const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
function formData() {
  return {
    name: $("f-name").value.trim(), email: $("f-email").value.trim(), phone: $("f-phone").value.trim(),
    role: $("f-role").value, facility: $("f-fac").value.trim(), beds: $("f-beds").value, state: $("f-state").value.trim(),
    ehr: $("f-ehr").value.trim(), interests: [...document.querySelectorAll("#f-int input:checked")].map(i => i.value),
    notes: $("f-notes").value.trim().slice(0, 2000),
  };
}
function validate(d) {
  if (!d.name) return ["f-name", "Enter your full name."];
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email)) return ["f-email", "Enter a work email like name@facility.com."];
  if (!d.role) return ["f-role", "Choose your role."];
  if (!d.facility) return ["f-fac", "Enter your facility name."];
  if (!d.beds) return ["f-beds", "Choose your licensed bed count."];
  return null;
}
function summary(d) {
  return `Facet Care demo request\nName: ${d.name}\nEmail: ${d.email}${d.phone ? "\nPhone: " + d.phone : ""}\nRole: ${d.role}\nFacility: ${d.facility} (${d.beds} beds${d.state ? ", " + d.state : ""})${d.ehr ? "\nCurrent EHR: " + d.ehr : ""}${d.interests.length ? "\nInterested in: " + d.interests.join(", ") : ""}${d.notes ? "\nNotes: " + d.notes : ""}`;
}
function showDone(d, saved) {
  $("formbody").hidden = true; const done = $("formdone"); done.hidden = false;
  done.innerHTML = saved
    ? `<span class="eyebrow">Request received</span><p class="big">Thanks, ${esc(d.name.split(" ")[0])}. We'll be in touch within one business day.</p><p class="muted">While you wait, try the live demo: tap any demo account to sign in, then start the guided tour.</p><div style="display:flex;gap:10px;flex-wrap:wrap"><a class="btn pri" href="/app">Open the live demo</a><button type="button" class="btn ghost" id="again">Edit my request</button></div>`
    : `<span class="eyebrow">Almost done</span><p class="big">We couldn't send this from your browser.</p><p class="muted">Copy your request below and send it to the Facet Care team.</p><div class="copybox" id="copytext">${esc(summary(d))}</div><div style="display:flex;gap:10px;flex-wrap:wrap"><button type="button" class="btn pri" id="copybtn">Copy request</button><button type="button" class="btn ghost" id="again">Back to the form</button></div>`;
  const a = $("again"); if (a) a.onclick = () => { done.hidden = true; $("formbody").hidden = false; };
  const c = $("copybtn"); if (c) c.onclick = () => {
    const t = summary(d);
    navigator.clipboard.writeText(t).then(() => { c.textContent = "Copied"; }).catch(() => { const r = document.createRange(); r.selectNodeContents($("copytext")); const s = getSelection(); s.removeAllRanges(); s.addRange(r); c.textContent = "Selected: press Ctrl+C"; });
  };
}
$("demoform").addEventListener("submit", async e => {
  e.preventDefault();
  const d = formData(), bad = validate(d);
  $("f-err").textContent = "";
  if (bad) { $("f-err").textContent = bad[1]; $(bad[0]).focus(); return; }
  const btn = $("f-submit"); btn.disabled = true; btn.textContent = "Sending…";
  let saved = false;
  try {
    if (window.__fcDemoRequest) { saved = await window.__fcDemoRequest(d); }
  } catch (err) { console.warn(err); }
  btn.disabled = false; btn.textContent = "Request my demo";
  showDone(d, saved);
});

})();
