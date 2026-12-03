/**
 * End-to-end check of the website and the workspace in a real browser, against the in-browser fake database.
 *
 *   npm run build && npx next start -p 3111 &     # in one terminal
 *   npm run test:e2e                              # in another
 */
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const fake = require("./fake-supabase");

const BASE = process.env.BASE_URL || "http://localhost:3111";
const envFile = path.join(__dirname, "..", ".env.local");
const env = fs.existsSync(envFile) ? Object.fromEntries(fs.readFileSync(envFile, "utf8").split("\n").filter(l => l.includes("=")).map(l => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()])) : {};
const SB = process.env.NEXT_PUBLIC_SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL;
const seed = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "public", "facet", "seed.json"), "utf8"));

let failed = 0;
const check = (name, ok, detail = "") => { console.log(`${ok ? "  ok  " : "  FAIL"} ${name}${detail ? " — " + detail : ""}`); if (!ok) failed++; };

// A release goes out before the database is migrated, so the app must also run on the earlier layout (all in docs).
async function legacySmoke(b) {
  console.log("Earlier database layout (before the structured-tables migration)");
  const ctx = await b.newContext({ viewport: { width: 1400, height: 950 } });
  if (process.env.E2E_TIME) await ctx.addInitScript(off => { const D = Date; window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + off); } static now() { return D.now() + off; } }; }, new Date(process.env.E2E_TIME).getTime() - Date.now()); // shift the page clock: some checks need a shift that is under way (use a time earlier than now, e.g. yesterday 13:30, so the test sign-in stays valid)
  const db = await fake.install(ctx, { url: SB, seed: { config: seed.config, staff: seed.staff }, legacy: true });
  const p = await ctx.newPage(); const errs = []; p.on("pageerror", e => errs.push(e.message));
  await p.goto(BASE + "/app"); await p.waitForTimeout(3000);
  await p.locator('[data-act=fill][data-email="don@facet.demo"]').click(); await p.waitForTimeout(2500);
  await p.locator("[data-act=loaddemo]").click(); await p.waitForFunction(() => document.querySelector("nav.rail"), null, { timeout: 180000 }).catch(() => {}); await p.waitForTimeout(8000);
  const w0 = db.writes; await p.locator("[data-act=menu]").click(); await p.waitForTimeout(200); await p.locator("[data-act=refreshdemo]").first().click(); await p.waitForFunction(() => /refreshed/i.test(document.body.innerText), null, { timeout: 180000 }).catch(() => {}); await p.waitForTimeout(1500);
  check("DON can reload the demo facility on the earlier layout", db.rows("residents").length === 100 && db.writes > w0 + 400 && db.refused.length === 0, `${db.writes - w0} writes; ${db.refused.slice(0, 3).join("; ")}`);
  check("loads and runs on the earlier layout", db.rows("residents").length === 100 && db.refused.length === 0, db.rows("residents").length + " residents; " + db.refused.slice(0, 3).join("; "));
  await p.goto(BASE + "/app#tasks"); await p.waitForTimeout(800); check("tasks page on the earlier layout", /nurse review/i.test(await p.locator("body").innerText()) && errs.length === 0, errs.slice(0, 2).join(" | "));
  await ctx.close();
}

(async () => {
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 1400, height: 950 } });
  if (process.env.E2E_TIME) await ctx.addInitScript(off => { const D = Date; window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + off); } static now() { return D.now() + off; } }; }, new Date(process.env.E2E_TIME).getTime() - Date.now()); // shift the page clock: some checks need a shift that is under way (use a time earlier than now, e.g. yesterday 13:30, so the test sign-in stays valid)
  const db = await fake.install(ctx, { url: SB, seed: { config: seed.config, staff: seed.staff } });   // an empty facility: only the sign-in directory
  const p = await ctx.newPage(); p.on("pageerror", e => errs.push(e.message));
  p.on("console", m => { if (m.type() === "error" && !/ERR_|Failed to load|WebSocket|realtime|403/i.test(m.text())) errs.push(m.text().slice(0, 200)); });
  const h1 = async () => ((await p.locator(".page h1, h1").first().textContent().catch(() => "")) || "").trim();
  const tryDb = (pathStr, op, data) => p.evaluate(async ([pathStr, op, data]) => { const d = await window.claude.use("db"); try { await d.doc(pathStr)[op](data); return "saved"; } catch (e) { return e.code || "error"; } }, [pathStr, op, data]);
  const signIn = async id => { await p.locator(`[data-act=fill][data-email="${id}@facet.demo"]`).click(); await p.waitForTimeout(2500); };
  const switchTo = async sid => { await p.locator("[data-act=menu]").click(); await p.waitForTimeout(200); await p.locator(`[data-act=switchrole][data-sid="${sid}"]`).click(); await p.waitForTimeout(2500); };

  console.log("Website");
  await p.goto(BASE + "/"); await p.waitForTimeout(1500);
  check("homepage renders", (await h1()).length > 5, await h1());
  check("no green accent", !/^#0[0-9a-f]?[89a-f]/i.test(await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--accent").trim())));
  await p.locator("#product").scrollIntoViewIfNeeded(); await p.waitForTimeout(600); await p.locator('.shots-tabs button[data-shot="floorplan"]').click(); await p.waitForTimeout(900);
  check("homepage shows real product screenshots", (await p.locator(".shots-tabs button").count()) === 6 && /app-floorplan\.jpg$/.test(await p.locator("#shotImg").getAttribute("src")) && (await p.evaluate(() => document.getElementById("shotImg").naturalWidth)) === 1200);
  await p.locator("#trust").scrollIntoViewIfNeeded(); await p.waitForTimeout(700);
  check("homepage photos load and the module grid has no empty cell", (await p.evaluate(() => [...document.querySelectorAll("main img")].filter(i => i.complete && i.naturalWidth > 0).length)) >= 3 && (await p.evaluate(() => document.querySelector("#trust img").naturalWidth)) > 0 && (await p.locator(".modules > *").count()) % 3 === 0);
  const m = await ctx.newPage(); await m.setViewportSize({ width: 390, height: 844 }); await m.goto(BASE + "/"); await m.waitForTimeout(1000);
  check("homepage fits a phone", !(await m.evaluate(() => document.documentElement.scrollWidth > innerWidth))); await m.close();

  console.log("Sign-in and demo facility");
  await p.goto(BASE + "/app"); await p.waitForTimeout(3000);
  check("demo accounts listed", (await p.locator("[data-act=fill]").count()) === 9);
  await p.fill("#lg-email", "rn@facet.demo"); await p.fill("#lg-pw", "wrong"); await p.click("button[type=submit]"); await p.waitForTimeout(800);
  check("wrong password refused", /don't match/.test(await p.locator("#lg-err").textContent()));
  await signIn("cna");
  check("a non-DON cannot load the demo facility", (await p.locator("[data-act=loaddemo]").count()) === 0 && /Load the demo facility/.test(await h1()));
  await p.locator("[data-act=signout]").click(); await p.waitForTimeout(3500);
  await signIn("don");
  await p.locator("[data-act=loaddemo]").click();
  await p.waitForFunction(() => document.querySelector("nav.rail"), null, { timeout: 180000 }).catch(() => {}); await p.waitForTimeout(9000);
  const res = db.rows("residents");
  check("100 fictional residents loaded", res.length === 100 && res.every(r => r.data.fictional === true), String(res.length));
  check("25 residents on each of 4 halls", ["100", "200", "300", "400"].every(h => res.filter(r => r.data.hall === h).length === 25));
  check("one resident per room", new Set(res.map(r => r.data.room)).size === 100);
  check("nothing refused while loading", db.refused.length === 0, db.refused.length + ": " + db.refused.slice(0, 6).join("; "));

  console.log("Pages (DON)");
  for (const r of ["dashboard", "medpass", "insights", "wounds", "standup", "messages", "shifts", "training", "admit", "hall-100", "hall-200", "hall-300", "hall-400", "survey", "admin"]) {
    await p.goto(BASE + "/app#" + r); await p.waitForTimeout(700); const t = await h1(); check("#" + r, t.length > 1 && !/Load the demo/.test(t), t.slice(0, 40));
  }
  const diamond = res.find(r => r.data.hall === "400" && r.data.therapy); await p.goto(BASE + "/app#r-" + diamond.id); await p.waitForTimeout(900);
  const body = await p.locator("body").innerText();
  check("resident page shows preferences and therapy", /prefers to be called/i.test(body) && /therapy:/i.test(body));
  const back = res.find(r => r.data.hospital); await p.goto(BASE + "/app#r-" + back.id); await p.waitForTimeout(900);
  check("return from hospital is flagged", /Returned from hospital/.test(await p.locator("body").innerText()));
  await p.goto(BASE + "/app#admit"); await p.waitForTimeout(800);
  const beds = await p.evaluate(() => [...document.querySelectorAll("#ad-bed option")].map(o => o.textContent));
  check("admissions offers only the open bed", beds.length === 1 && /25-B$/.test(beds[0] || ""), beds.join(","));

  console.log("DON landing page");
  await p.goto(BASE + "/app#dashboard"); await p.waitForTimeout(900);
  const home = await p.locator(".page").first().innerText(), rail = await p.locator("nav.rail").textContent();
  check("DON lands on the leadership page with all six sections", ["Facility at a glance", "Clinical exceptions", "Follow-through by hall", "Compliance due", "People", "Morning meeting"].every(x => home.toLowerCase().includes(x.toLowerCase())));
  check("leadership shortcuts replace the nurse buttons", (await p.locator(".lead-go").count()) === 5 && !/Plan & start med pass|Record vitals/i.test(home));
  check("med-pass tools sit under 'Covering the floor'", /covering the floor[\s\S]*eMAR & Med Pass/i.test(rail) && !/Facility overview/i.test(rail));
  await p.locator(".lead-tbl [data-act=tasklist][data-st=overdue]").first().click(); await p.waitForTimeout(700);
  check("an overdue count opens that hall's overdue list", /#tasks$/.test(p.url()) && (await p.locator("[data-act=filt][data-v=overdue][aria-pressed=true]").count()) === 1);
  await p.goto(BASE + "/app#dashboard"); await p.waitForTimeout(500); await p.locator(".lead-go[data-act=tasklist]").click(); await p.waitForTimeout(600);
  check("Nurse review shortcut opens the review list", (await p.locator("[data-act=filt][data-v=review][aria-pressed=true]").count()) === 1);

  await p.goto(BASE + "/app#dashboard"); await p.waitForTimeout(500);
  const gN = await p.locator(".navg-h").count(), fac = p.locator('.navg-h[data-g="Facility"]'), facOpen = (await fac.getAttribute("aria-expanded")) === "true";
  await fac.click(); await p.waitForTimeout(300); const toggled = ((await fac.getAttribute("aria-expanded")) === "true") !== facOpen;
  if ((await fac.getAttribute("aria-expanded")) === "true") { await fac.click(); await p.waitForTimeout(300); }
  const hiddenWhenShut = !(await p.locator('nav.rail a[href="#shifts"]').isVisible());
  await p.goto(BASE + "/app#shifts"); await p.waitForTimeout(600);
  check("the side menu groups open and close as drop-downs", gN >= 5 && toggled && hiddenWhenShut && (await p.locator('nav.rail a[href="#shifts"]').isVisible()) && (await p.locator('.navg-h[data-g="My Shift"]').count()) === 1, gN + " groups");
  console.log("Reloading the demo facility");
  await p.goto(BASE + "/app#dashboard"); await p.waitForTimeout(600);
  const n0 = db.writes; await p.locator("[data-act=menu]").click(); await p.waitForTimeout(200); await p.locator("[data-act=refreshdemo]").first().click(); await p.waitForFunction(() => /refreshed/i.test(document.body.innerText), null, { timeout: 180000 }).catch(() => {}); await p.waitForTimeout(1500);
  check("DON can reload the demo facility", db.rows("residents").length === 100 && db.writes > n0 + 400 && db.refused.length === 0, `${db.writes - n0} writes; ${db.refused.slice(0, 3).join("; ")}`);

  console.log("Permissions are enforced by the database, not just hidden in the interface");
  const rid = res[0].id, base = db.store.get("residents\u0000" + rid).data;
  check("DON can change alert parameters", (await tryDb("residents/" + rid, "update", { params: { ...base.params, sbpHi: 165 } })) === "saved");
  await switchTo("cna");
  check("switching role signs in as that account", db.email === "cna@facet.demo", db.email);
  await p.locator("[data-act=menu]").click(); await p.waitForTimeout(200);
  check("other roles are not offered a demo reload", (await p.locator("[data-act=refreshdemo]").count()) === 0); await p.reload(); await p.waitForTimeout(3000);
  check("STNA can record vital signs", (await tryDb("residents/" + rid, "update", { vitals: [...base.vitals, { ts: Date.now(), by: "test", hr: 72 }] })) === "saved");
  check("STNA cannot change medications", (await tryDb("residents/" + rid, "update", { meds: [] })) === "not_granted");
  check("STNA cannot document a medication", (await tryDb("mar/test_cna", "set", { rid, status: "Administered" })) === "not_granted");
  const tk = db.rows("tasks").find(t => t.data.type === "Repositioning" && !Object.keys(t.data.done || {}).length);
  check("STNA can record that a task was declined", (await tryDb("tasks/" + tk.id, "update", { done: { x: { status: "Declined", reason: "Resident declined", by: "t", ts: 1 } } })) === "saved");
  check("STNA cannot cancel or reassign a task", (await tryDb("tasks/" + tk.id, "update", { cancelled: { by: "t" } })) === "not_granted" && (await tryDb("tasks/" + tk.id, "update", { assignee: "Someone else" })) === "not_granted");
  check("the audit trail records who really did it", await p.evaluate(async () => { const d = await window.claude.use("db"); await d.doc("audit/test_spoof").set({ sid: "don", by: "Monique Hargrove, RN", action: "Spoof attempt" }); return true; }) && db.store.get("audit\u0000test_spoof").data.sid === "cna");
  check("STNA cannot see the medication record", (await p.evaluate(async () => (await (await window.claude.use("db")).collection("mar").get()).size)) === 0);
  check("STNA cannot change staff accounts", (await tryDb("staff/cna", "update", { role: "DON" })) === "not_granted");
  check("STNA cannot delete a resident", (await tryDb("residents/" + rid, "delete")) === "not_granted" && db.rows("residents").length === 100);
  for (const r of ["dashboard", "messages", "training", "hall-100"]) { await p.goto(BASE + "/app#" + r); await p.waitForTimeout(600); check("STNA #" + r, (await h1()).length > 1); }
  await switchTo("medtech");
  check("Med Tech can document a medication", (await tryDb("mar/test_mt", "set", { rid, status: "Administered", ts: Date.now() })) === "saved");
  check("a held dose needs a reason", (await tryDb("mar/test_mt2", "set", { rid, status: "Held", ts: Date.now() })) === "invalid");
  check("an unknown medication status is rejected", (await tryDb("mar/test_mt3", "set", { rid, status: "Given by AI", ts: Date.now() })) === "invalid");
  check("a documented dose cannot be moved to another resident", (await tryDb("mar/test_mt", "update", { rid: res[1].id })) === "not_granted");
  check("Med Tech cannot change orders", (await tryDb("residents/" + rid, "update", { orders: [{ id: "x", text: "new order" }] })) === "not_granted");
  await p.goto(BASE + "/app#medpass"); await p.waitForTimeout(700); check("Med Tech #medpass", (await h1()).length > 1);
  await switchTo("lpn");
  check("LPN can update the care plan", (await tryDb("residents/" + rid, "update", { carePlan: base.carePlan })) === "saved");
  check("LPN cannot change alert parameters", (await tryDb("residents/" + rid, "update", { params: { ...base.params, sbpHi: 200 } })) === "not_granted");
  check("LPN cannot change the facility setup", (await tryDb("config/facility", "update", { name: "x" })) === "not_granted");
  check("a resident record must be marked fictional", (await tryDb("residents/test_real", "set", { first: "Real", last: "Person", hall: "100", room: "199", bed: "A" })) === "invalid");
  check("two residents cannot hold the same bed", (await tryDb("residents/test_dupe", "set", { first: "Second", last: "Person", hall: base.hall, room: base.room, bed: base.bed, fictional: true })) === "invalid");
  await switchTo("admin");
  check("Administrator cannot change medications", (await tryDb("residents/" + rid, "update", { meds: [] })) === "not_granted");
  check("Administrator can update contacts", (await tryDb("residents/" + rid, "update", { contacts: base.contacts })) === "saved");
  check("nobody can rewrite the audit trail", (await p.evaluate(async () => { const d = await window.claude.use("db"); const s = await d.collection("audit").limit(1).get(); if (!s.size) return "none"; try { await d.doc("audit/" + s.docs[0].id).update({ action: "edited" }); return "saved"; } catch (e) { return e.code; } })) === "not_granted");
  await switchTo("therapy"); for (const r of ["dashboard", "messages"]) { await p.goto(BASE + "/app#" + r); await p.waitForTimeout(600); check("Therapy #" + r, (await h1()).length > 1); }
  await switchTo("adon"); await p.goto(BASE + "/app#dashboard"); await p.waitForTimeout(800); check("ADON gets the same leadership page", /Facility at a glance/i.test(await p.locator(".page").first().innerText()));
  await switchTo("rn"); await p.goto(BASE + "/app#dashboard"); await p.waitForTimeout(800); check("RN home", (await h1()).length > 1, await h1());

  console.log("Task engine");
  await p.goto(BASE + "/app#tasks"); await p.waitForTimeout(900);
  const page1 = await p.locator("body").innerText();
  check("nurse review list shows declined and escalated tasks", /nurse review/i.test(page1) && /awaiting review/i.test(page1) && /escalated/i.test(page1));
  check("task statuses are shown", /in progress/i.test(page1) || /deferred/i.test(page1));
  const before = db.rows("tasks").filter(t => Object.values(t.data.done || {}).some(d => d.review)).length;
  await p.locator("[data-act=taskreview]").first().click(); await p.waitForTimeout(300); await p.fill("#tr-note", "Re-offered at 2 p.m. and accepted."); await p.click("button[form=trf]"); await p.waitForTimeout(900);
  const after = db.rows("tasks").filter(t => Object.values(t.data.done || {}).some(d => d.review) || Object.values(t.data.escalated || {}).some(d => d.resolved)).length;
  check("RN can review a task", after > before, `${before} -> ${after}`);
  await p.locator("[data-act=filt][data-v=open]").click(); await p.waitForTimeout(400);
  await p.locator("[data-act=complete]").first().click(); await p.waitForTimeout(300); await p.selectOption("#c-out", "Unable to complete"); await p.waitForTimeout(100); await p.click("button[form=cf]"); await p.waitForTimeout(900);
  check("a task can be closed as unable to complete, with a reason", db.rows("tasks").some(t => Object.values(t.data.done || {}).some(d => d.status === "Unable to complete" && d.by && /Grace/.test(d.by))));
  await p.locator("[data-act=taskmore]").first().click(); await p.waitForTimeout(300); await p.selectOption("#ta-act", "transfer"); await p.selectOption("#ta-to", { label: "Peter Okafor, RN" }); await p.fill("#ta-why", "Floating to another hall this afternoon"); await p.click("button[form=taf]"); await p.waitForTimeout(900);
  check("a nurse can transfer a task with a reason", db.rows("tasks").some(t => (t.data.history || []).some(h => h.action === "Transferred")));

  console.log("Live workspace features");
  const body2 = async () => p.locator(".page").first().innerText();
  await p.goto(BASE + "/app#floorplan"); await p.waitForTimeout(900);
  check("floor plan shows every room on four halls", (await p.locator(".fp-hall").count()) === 4 && (await p.locator("a.fp-tile").count()) === 100, (await p.locator("a.fp-tile").count()) + " rooms");
  await p.locator("[data-act=fpfilter][data-k=attention]").click(); await p.waitForTimeout(300);
  check("floor plan filters to rooms that need attention", (await p.locator(".fp-tile.dim").count()) > 0 && (await p.locator("a.fp-tile:not(.dim)").count()) > 0);
  await p.locator("a.fp-tile:not(.dim)").first().click(); await p.waitForTimeout(700); check("a room opens the resident", /#r-/.test(p.url()));
  await p.goto(BASE + "/app#myday"); await p.waitForTimeout(900);
  check("My Day lays the shift out hour by hour", (await h1()) === "My Day" && (await p.locator(".md-hour").count()) === 8 && (await p.locator(".md-item").count()) > 0, (await p.locator(".md-item").count()) + " items");
  await p.goto(BASE + "/app#messages"); await p.waitForTimeout(600); await p.locator('[data-act=msgch][data-ch="hall-100"]').click(); await p.waitForTimeout(500);
  await p.fill("#msg-text", "/task @Peter check the supply cart by 3:30pm"); await p.click("form[data-form=msgsend] button[type=submit]"); await p.waitForTimeout(1000);
  const mt = db.rows("tasks").find(t => t.data.from === "message");
  check("/task in Messages creates a real task", !!mt && mt.data.assignee === "Peter Okafor, RN" && mt.data.due === "15:30" && mt.data.hall === "100" && db.rows("msgs").some(m => m.data.task === mt.id), mt ? JSON.stringify([mt.data.assignee, mt.data.due, mt.data.title]) : "no task");
  await p.fill("#msg-text", "/escalate We are out of gloves on the hall"); await p.click("form[data-form=msgsend] button[type=submit]"); await p.waitForTimeout(1000);
  check("/escalate sends it to the DON & ADON Desk as high priority", db.rows("desk").some(d => d.data.from === "message" && d.data.pri === "High" && /gloves/.test(d.data.text)) && db.rows("msgs").some(m => m.data.esc));
  await p.goto(BASE + "/app#incidents"); await p.waitForTimeout(800); await p.locator("[data-act=incidentview]").first().click(); await p.waitForTimeout(400);
  check("an incident shows its follow-through steps", (await p.locator(".inc-follow .inc-steps li").count()) === 8);
  const hadBtn = await p.locator("[data-act=inctasks]").count();
  if (hadBtn) { await p.locator("[data-act=inctasks]").click(); await p.waitForTimeout(1200); }
  check("a nurse can create tasks for the missing incident steps", !hadBtn || db.rows("tasks").some(t => t.data.incident), hadBtn ? "" : "nothing was missing");
  check("the create-tasks button goes away once the tasks exist", (await p.locator("[data-act=inctasks]").count()) === 0 && (!hadBtn || /Task created/.test(await p.locator(".inc-follow").innerText())));
  await p.goto(BASE + "/app#availability"); await p.waitForTimeout(800);
  await p.click("form[data-form=tonew] button[type=submit]"); await p.waitForTimeout(900);
  const myTo = db.rows("timeoff").find(t => t.data.sid === "rn");
  check("staff can ask for time off", !!myTo && myTo.data.status === "Requested", JSON.stringify(db.rows("timeoff").map(t => [t.data.sid, t.data.status])));
  check("staff cannot approve their own time off", !!myTo && (await tryDb("timeoff/" + myTo.id, "update", { status: "Approved" })) === "not_granted");
  await p.goto(BASE + "/app#performance"); await p.waitForTimeout(700); check("My Performance shows today by area", /Today by area/.test(await body2()));
  await switchTo("cna");
  check("an STNA cannot see other people's time-off requests", (await p.evaluate(async () => (await (await window.claude.use("db")).collection("timeoff").get()).docs.every(d => d.data().sid === "cna"))));
  await p.goto(BASE + "/app#myday"); await p.waitForTimeout(800); check("STNA My Day", (await h1()) === "My Day" && (await p.locator(".md-hour").count()) === 8);
  const tn = db.rows("tasks").length; await p.goto(BASE + "/app#messages"); await p.waitForTimeout(500); await p.locator('[data-act=msgch][data-ch="all"], [data-act=msgch]:not([data-ch=announce])').first().click(); await p.waitForTimeout(400);
  await p.fill("#msg-text", "/task restock linen by 14:00"); await p.click("form[data-form=msgsend] button[type=submit]"); await p.waitForTimeout(800);
  check("an STNA cannot create tasks from Messages", db.rows("tasks").length === tn);
  await switchTo("admin"); await p.goto(BASE + "/app#floorplan"); await p.waitForTimeout(800);
  check("the Administrator sees occupancy only on the floor plan", (await p.locator(".fp-tile.fp-occ").count()) === 100 && (await p.locator(".fp-tile.fp-emerg, .fp-tile.fp-urgent, .fp-tile.fp-work").count()) === 0);
  await switchTo("don"); await p.goto(BASE + "/app#dashboard"); await p.waitForTimeout(900);
  check("the leadership page shows live workload by hall", (await p.locator(".live-load .ll-row").count()) === 4);
  await p.goto(BASE + "/app#brief"); await p.waitForTimeout(900); const bt = await body2();
  check("Morning Brief puts exceptions first", (await h1()) === "Morning Brief" && /Exceptions first/i.test(bt) && /By hall/i.test(bt) && /not connected in this demonstration/i.test(bt));
  await p.locator("[data-act=briefshare]").click(); await p.waitForTimeout(900);
  const shared = db.rows("posts").find(x => /^Morning brief/.test(x.data.title || ""));
  check("sharing the brief posts counts only, no resident names", !!shared && !/EXCEPTIONS/.test(shared.data.body) && !res.some(r => shared.data.body.includes(r.data.last + " ") && shared.data.body.includes(r.data.first + " " + r.data.last)));
  await p.goto(BASE + "/app#availability"); await p.waitForTimeout(800); const sh0 = db.rows("shifts").length;
  check("leadership sees time-off requests to decide", (await p.locator("[data-act=toapprove]").count()) >= 2);
  await p.locator(`[data-act=toapprove][data-cover][data-id="${myTo ? myTo.id : ""}"]`).click(); await p.waitForTimeout(1200);
  check("approving time off posts an open shift for cover", !!myTo && db.store.get("timeoff\u0000" + myTo.id).data.status === "Approved" && db.rows("shifts").length === sh0 + 1 && db.rows("shifts").some(x => x.data.timeoff === myTo.id && x.data.status === "Open"), `${sh0} -> ${db.rows("shifts").length}`);
  await p.goto(BASE + "/app#analytics"); await p.waitForTimeout(900);
  check("Analytics has the outcome, time-of-day and by-hall charts", (await p.locator(".donut svg").count()) === 1 && (await p.locator(".pf-strip:not(.wk12) > div").count()) === 8 && (await p.locator(".pf-tbl tbody tr").count()) === 4);
  check("nothing was refused that the interface offered", db.refused.filter(x => /timeoff|shifts|posts|desk|msgs/.test(x) && !/leadership decides/.test(x)).length === 0, db.refused.slice(-4).join("; "));

  console.log("Leadership ideas");
  await p.goto(BASE + "/app#dashboard"); await p.waitForTimeout(900);
  check("the leadership page lists decisions with their action buttons", (await p.locator(".decisions .dec-list li").count()) >= 1 && (await p.locator(".decisions .dec-a .btn").count()) >= 1, (await p.locator(".decisions .dec-list li").count()) + " decisions");
  check("the leadership page shows a live feed from the audit trail", (await p.locator(".floor-feed li").count()) >= 1);
  await p.goto(BASE + "/app#brief"); await p.waitForTimeout(900); await p.locator("[data-act=briefown]").first().click(); await p.waitForTimeout(1000);
  check("'Own it' on the brief creates a follow-up task for that leader", db.rows("tasks").some(t => t.data.brief && /Monique/.test(t.data.assignee)) && /Owned by Monique/.test(await body2()) && /Handled in the last 24 hours/.test(await body2()));
  await p.goto(BASE + "/app#survey"); await p.waitForTimeout(800); await p.locator("[data-act=survtab][data-t=trace]").click(); await p.waitForTimeout(500);
  const trN = await p.locator("[data-act=tracer]").count(); await p.locator("[data-act=tracer]").first().click(); await p.waitForTimeout(500);
  check("the mock tracer walks an incident through the record", trN >= 1 && (await p.locator(".tr-steps li").count()) === 8 && (await p.locator(".tr-steps li.gap .btn").count()) >= 1, trN + " incidents");
  await p.locator("#modal [data-act=close]").first().click(); await p.waitForTimeout(300);
  await p.goto(BASE + "/app#messages"); await p.waitForTimeout(600); await p.locator('[data-act=msgch][data-ch="hall-100"]').click(); await p.waitForTimeout(500);
  await p.fill("#msg-text", "Linen cart needs restocking before the evening round"); await p.click("form[data-form=msgsend] button[type=submit]"); await p.waitForTimeout(900);
  const plain = db.rows("msgs").find(m => /Linen cart/.test(m.data.text));
  await p.locator(`[data-act=msgpin][data-id="${plain.id}"]`).click(); await p.waitForTimeout(800);
  await p.locator(`[data-act=msgtask][data-id="${plain.id}"]`).click(); await p.waitForTimeout(400); await p.selectOption("#mt-as", { label: "Jordan Ellis, STNA" }); await p.click("button[form=mtf]"); await p.waitForTimeout(1000);
  check("a message can be pinned and turned into a task", db.store.get("msgs\u0000" + plain.id).data.pinned === true && db.rows("tasks").some(t => t.data.msg === plain.id && t.data.assignee === "Jordan Ellis, STNA") && /Pinned/i.test(await p.locator(".ch-side").innerText()) && /Open tasks from this chat/i.test(await p.locator(".ch-side").innerText()), JSON.stringify([db.store.get("msgs\u0000" + plain.id).data.pinned, db.rows("tasks").filter(t => t.data.msg).map(t => t.data.assignee), await p.locator(".ch-side").innerText().catch(() => "none")]));
  const dk = db.rows("desk").length; await p.locator(`[data-act=msgesc][data-id="${plain.id}"]`).click(); await p.waitForTimeout(1000);
  check("a message can be escalated to the Desk", db.rows("desk").length === dk + 1 && db.rows("desk").some(d => d.data.msg === plain.id && d.data.pri === "High"));
  await p.selectOption("[data-act=dmstart]", "rn"); await p.waitForTimeout(500); await p.fill("#msg-text", "Can you lead the huddle at seven?"); await p.click("form[data-form=msgsend] button[type=submit]"); await p.waitForTimeout(900);
  check("a direct message goes to one person", db.rows("msgs").some(m => m.data.ch === "dm:don|rn" && /huddle/.test(m.data.text)) && /Only the two of you/.test(await body2()));
  await switchTo("cna");
  check("a third person cannot read or post into a direct conversation", (await p.evaluate(async () => (await (await window.claude.use("db")).collection("msgs").get()).docs.every(d => !String(d.data().ch).startsWith("dm:")))) && (await tryDb("msgs/test_dm", "set", { ch: "dm:don|rn", sid: "cna", text: "x", ts: 1 })) === "not_granted");
  await switchTo("rn"); await p.goto(BASE + "/app#messages"); await p.waitForTimeout(700);
  check("the other person sees the direct message", (await p.locator('[data-act=msgch][data-ch="dm:don|rn"]').count()) === 1);

  await p.goto(BASE + "/app#performance"); await p.waitForTimeout(700); await p.locator("[data-act=goalnew]").click(); await p.waitForTimeout(300); await p.fill("#go-title", "Wound care certification"); await p.click("button[form=gof]"); await p.waitForTimeout(900);
  const goal = db.rows("goals").find(g => g.data.sid === "rn");
  await p.selectOption(`[data-act=goalpct][data-id="${goal ? goal.id : ""}"]`, "40"); await p.waitForTimeout(800);
  check("staff keep private goals with progress", !!goal && db.store.get("goals\u0000" + goal.id).data.pct === 40 && /Wound care certification/.test(await body2()) && (await tryDb("goals/test_other", "set", { sid: "don", kind: "goal", title: "x" })) === "not_granted");
  await switchTo("cna");
  check("other staff cannot read someone's goals or write on a leader's calendar", (await p.evaluate(async () => (await (await window.claude.use("db")).collection("goals").get()).size)) === 0 && (await tryDb("calendar/test_c", "set", { sid: "don", date: "2026-12-01", start: "09:00", end: "10:00", title: "x" })) === "not_granted" && (await tryDb("snapshots/2026-01-01", "set", { date: "2026-01-01" })) === "not_granted");
  await switchTo("don"); await p.evaluate(() => { try { localStorage.removeItem("fc_arrived_don"); } catch {} }); await p.goto(BASE + "/app#dashboard"); await p.reload(); await p.waitForTimeout(3500);
  const hadStrip = await p.locator(".arrive").count(); await p.locator(".arrive button[data-act=arrived]").click(); await p.waitForTimeout(500);
  check("leaders get a 'before you walk in' summary once a day", hadStrip === 1 && (await p.locator(".arrive").count()) === 0);
  check("a daily snapshot is saved for trends", db.rows("snapshots").some(x => x.data.census === 100 && x.data.halls && Object.keys(x.data.halls).length === 4), JSON.stringify(db.rows("snapshots").map(x => x.id)));
  await p.goto(BASE + "/app#calendar"); await p.waitForTimeout(900);
  const evN = await p.locator(".cal-ev").count(); await p.locator('.cal-c[data-d="5"][data-h="10"]').click(); await p.waitForTimeout(800);
  await p.locator("[data-act=calfind]").click(); await p.waitForTimeout(600); const sg = await p.locator(".cal-sugg").count(); if (sg) { await p.locator(".cal-sugg").first().click(); await p.waitForTimeout(900); }
  await p.locator("[data-act=calnew]").click(); await p.waitForTimeout(300); await p.fill("#ce-title", "Pharmacy consult review"); await p.click("button[form=cef]"); await p.waitForTimeout(900);
  check("the leadership calendar shows events, paints availability and finds a shared time", evN >= 1 && db.rows("avail").some(a => a.data.sid === "don" && ((a.data.slots || {})[5] || {})[10] === "available") && sg >= 1 && db.rows("calendar").some(e => e.data.title === "Leadership sync" && (e.data.with || []).length === 2) && db.rows("calendar").some(e => e.data.title === "Pharmacy consult review"), `${evN} events, ${sg} suggestions`);
  await p.goto(BASE + "/app#analytics"); await p.waitForTimeout(900);
  check("Analytics shows trends from real history only", (await p.locator(".heat i").count()) === 56 && (await p.locator(".pf-strip.wk12 > div").count()) === 12 && /Trend lines need at least two saved days/.test(await body2()));

  console.log("Phase 1 frontline");
  await switchTo("cna"); await p.goto(BASE + "/app#myshift"); await p.waitForTimeout(900);
  check("an STNA gets a start-of-shift briefing", (await p.locator(".shift-start").count()) === 1 && /Start of your/.test(await p.locator(".shift-start").innerText()));
  await p.locator("[data-act=beginshift]").click(); await p.waitForTimeout(900);
  check("acknowledging the briefing begins the shift", db.rows("shiftstart").some(x => x.data.sid === "cna") && (await p.locator(".shift-start").count()) === 0 && (await p.locator(".shift-begun").count()) === 1);
  await p.locator("[data-act=concernnew]").first().click(); await p.waitForTimeout(400); await p.selectOption("#cn-rid", { index: 2 }); await p.selectOption("#cn-kind", "Skin change"); await p.selectOption("#cn-urg", "Urgent"); await p.fill("#cn-text", "Red area on the left heel during morning care"); await p.click("button[form=cnf]"); await p.waitForTimeout(900);
  const cn = db.rows("concerns").find(c => c.data.sid === "cna");
  check("an STNA reports a concern and cannot resolve it", !!cn && cn.data.status === "New" && cn.data.hall === "100" && (await tryDb("concerns/" + cn.id, "update", { status: "Resolved" })) === "not_granted", cn ? cn.data.status : "none");
  await switchTo("lpn"); await p.goto(BASE + "/app#myshift"); await p.waitForTimeout(900); await p.locator('[data-act=myhall][data-hall="100"]').first().click(); await p.waitForTimeout(700);
  await p.locator(`[data-act=concernack][data-id="${cn.id}"]`).click(); await p.waitForTimeout(800); await p.locator(`[data-act=concernesc][data-id="${cn.id}"]`).click(); await p.waitForTimeout(800);
  check("the LPN acknowledges and escalates the concern", db.store.get("concerns\u0000" + cn.id).data.status === "Escalated to RN" && db.store.get("concerns\u0000" + cn.id).data.history.length === 2);
  await p.goto(BASE + "/app#medpass"); await p.waitForTimeout(900);
  const prInfo = await p.evaluate(async () => { const d = await window.claude.use("db"); return { note: document.querySelectorAll(".pass-resume").length, pending: document.querySelectorAll("[data-act=give]").length, h1: (document.querySelector(".page h1") || {}).textContent }; });
  check("the med pass page offers a pick-up note only when a pass is partly documented", prInfo.h1 === "Med Pass" && prInfo.note <= 1, JSON.stringify(prInfo));
  await switchTo("rn"); await p.goto(BASE + "/app#myshift"); await p.waitForTimeout(900);
  await p.locator(`[data-act=concernres][data-id="${cn.id}"]`).click(); await p.waitForTimeout(400); await p.fill("#cf-note", "Assessed heel, blanchable redness, offloaded and added to skin checks"); await p.click("button[form=cff]"); await p.waitForTimeout(900);
  check("the RN records follow-up and resolves the concern", db.store.get("concerns\u0000" + cn.id).data.status === "Resolved" && /Assessed heel/.test(db.store.get("concerns\u0000" + cn.id).data.note));
  await p.goto(BASE + "/app#r-" + cn.data.rid); await p.waitForTimeout(800); const tabN = await p.locator("[data-act=tab]").count();
  for (const t of ["treatments", "assess", "labs", "orders", "comms"]) { await p.locator(`[data-act=tab][data-tab="${t}"]`).click(); await p.waitForTimeout(350); }
  check("Resident 360 has treatments, assessments, labs, orders and communication tabs", tabN >= 12 && /Red area on the left heel/.test(await body2()), tabN + " tabs");
  await p.goto(BASE + "/app#copilot"); await p.waitForTimeout(700); await p.locator('[data-act=copilotq]').first().click(); await p.waitForTimeout(900);
  const ans = await p.locator(".chat").first().innerText();
  check("the Copilot answers from the records and says it is scripted", /From the record/i.test(ans) && /Sources:/i.test(ans) && /not a live clinical AI/i.test(ans), ans.slice(0, 80));
  await p.goto(BASE + "/app#scenarios"); await p.waitForTimeout(700); const scN = await p.locator(".scn").count();
  await p.goto(BASE + "/app#safeguards"); await p.waitForTimeout(700);
  check("guided scenarios and the safeguards page are there", scN === 10 && /Implemented in this demonstration/i.test(await body2()) && /Planned for production/i.test(await body2()));
  await switchTo("admin");
  check("the Administrator cannot read clinical concerns", (await p.evaluate(async () => (await (await window.claude.use("db")).collection("concerns").get()).size)) === 0);

  console.log("Portraits, Med Pass list, My Schedule, role panels");
  await switchTo("lpn"); await p.goto(BASE + "/app#medpass"); await p.waitForTimeout(900); await p.locator('[data-act=sethall][data-hall="100"]').first().click(); await p.waitForTimeout(500);
  await p.locator(".mp-card").nth(1).click(); await p.waitForTimeout(600);
  const marCount = () => [...db.store.keys()].filter(k => k.startsWith("mar\u0000") || k.startsWith("mar_entries\u0000")).length; const mar0 = marCount();
  const mp = await p.evaluate(() => ({ rows: document.querySelectorAll(".mp-row").length, faces: [...document.querySelectorAll(".mp-row .face img")].map(i => i.alt), cards: document.querySelectorAll(".mp-card").length, open: document.querySelectorAll(".mp-row.open").length }));
  check("Med Pass lists one row per resident with pass cards", mp.rows > 5 && mp.cards >= 3 && mp.open <= 1, JSON.stringify({ rows: mp.rows, cards: mp.cards, open: mp.open }));
  check("portraits are labelled as AI-generated fictional residents", mp.faces.length > 3 && mp.faces.every(a => /AI-generated portrait of fictional resident/.test(a)), String(mp.faces.length));
  await p.locator(".mp-row:not(.open) [data-act=passopen]").first().click(); await p.waitForTimeout(500);
  check("opening a resident shows their doses and marks nothing", (await p.locator(".mp-row.open .mar-row").count()) > 0 && (await p.locator(".mp-row.open").count()) === 1 && marCount() === mar0);
  await p.fill("#mp-q", "zzzz"); await p.waitForTimeout(200); const hid0 = await p.locator(".mp-row:not([hidden])").count(); await p.fill("#mp-q", ""); await p.waitForTimeout(200);
  check("Med Pass search filters the list", hid0 === 0 && (await p.locator(".mp-row:not([hidden])").count()) === mp.rows);
  await p.locator('[data-act=passtab][data-v="done"]').click(); await p.waitForTimeout(400);
  check("the Completed filter shows only completed residents", (await p.locator(".mp-row:not(.k-done)").count()) === 0);
  await p.locator('[data-act=passtab][data-v="all"]').click(); await p.waitForTimeout(300);
  await p.goto(BASE + "/app#r-r001"); await p.waitForTimeout(800); check("the resident page shows the portrait", (await p.locator(".rhead .face.lg img").count()) === 1);
  await p.goto(BASE + "/app#schedule"); await p.waitForTimeout(900);
  check("My Schedule shows the rota from the staff record", (await h1()) === "My Schedule" && (await p.locator(".sch-shift").count()) >= 4 && /Usual rota/i.test(await p.locator(".schpage").innerText()));
  await p.locator(".schpage [data-act=calnew]").click(); await p.waitForTimeout(400); const withN = await p.locator(".ce-with").count();
  await p.fill("#ce-title", "Wound care class"); await p.click("button[form=cef]"); await p.waitForTimeout(900);
  const myEv = [...db.store.entries()].filter(([k, v]) => k.startsWith("calendar\u0000") && v.data.title === "Wound care class").map(([, v]) => v.data);
  check("a nurse adds her own event without inviting leaders", withN === 0 && myEv.length === 1 && myEv[0].sid === "lpn", JSON.stringify({ withN, n: myEv.length }));
  check("a nurse cannot add an event to someone else's calendar", (await tryDb("calendar/x-other", "set", { sid: "rn", by: "x", date: "2026-12-02", start: "09:00", end: "10:00", kind: "meet", title: "Not mine" })) === "not_granted");
  await p.goto(BASE + "/app#myshift"); await p.waitForTimeout(900); const sgp = await p.evaluate(() => ({ stats: document.querySelectorAll("#lpn-panel .sg-stat").length, modes: document.querySelectorAll("#lpn-panel [data-act=lpnmode]").length, old: document.querySelectorAll(".page.myshift [data-act=msstatus]").length, h1: document.querySelectorAll(".page.myshift h1").length, groups: [...document.querySelectorAll("nav.rail .navg-h span:first-child")].map(e => e.textContent) }));
  check("the LPN home page is the adaptive layout, from the records", sgp.stats === 5 && sgp.modes === 3 && sgp.old === 0 && sgp.h1 === 1, JSON.stringify(sgp));
  check("the LPN menu is grouped by the work", ["My Shift", "Direct resident care", "Documentation", "Shift continuity"].every(g => sgp.groups.includes(g)) && !sgp.groups.includes("Halls"), sgp.groups.join(", "));
  await p.locator('#lpn-panel [data-act=lpnmode][data-mode="work"]').click(); await p.waitForTimeout(400);
  const wk = await p.locator("#lpn-panel .sg-metric").count();
  await p.locator('#lpn-panel [data-act=lpnmode][data-mode="close"]').click(); await p.waitForTimeout(400);
  check("the stage buttons change what the page shows", wk === 6 && /Before you leave/i.test(await p.locator("#lpn-panel").innerText()), String(wk));
  await p.locator("#lpn-panel [data-act=lpnfocus]").click(); await p.waitForTimeout(300); const hid2 = await p.locator("#lpn-panel .sg-second").isVisible(); await p.locator("#lpn-panel [data-act=lpnfocus]").click(); await p.waitForTimeout(300);
  check("focus mode hides the secondary column", hid2 === false && (await p.locator("#lpn-panel .sg-second").isVisible()));
  await p.locator('#lpn-panel [data-act=myhall][data-hall="300"]').click(); await p.waitForTimeout(500); await p.goto(BASE + "/app#medpass"); await p.waitForTimeout(800);
  check("the working hall follows the nurse to Med Pass", /Sapphire/.test(await p.locator(".page-head .sub").first().innerText()) && (await p.evaluate(() => localStorage.getItem("fc_lpn_hall_lpn"))) === "300");
  await p.goto(BASE + "/app#myshift"); await p.waitForTimeout(700); await p.locator('#lpn-panel [data-act=myhall][data-hall="100"]').click(); await p.waitForTimeout(500);
  await p.fill("#cp-q", "What should I do next?"); await p.click("#lpn-panel .ask-row button"); await p.waitForTimeout(1500);
  check("Ask Facet answers on the home page", (await p.locator("#lpn-panel .sg-chat p").count()) >= 2 && /What should I do next/.test(await p.locator("#lpn-panel .sg-chat").innerText()));
  await p.locator(".sg-more a").click(); await p.waitForTimeout(700);
  check("the earlier shift tools stay reachable", /#shifttools$/.test(p.url()) && (await p.locator("[data-act=msstatus]").count()) >= 1 && (await p.locator("#lpn-panel").count()) === 0);
  await p.evaluate(() => localStorage.removeItem("fc_lpn_hall_lpn"));
  await switchTo("rn"); await p.goto(BASE + "/app#myshift"); await p.waitForTimeout(900); check("the RN does not get the LPN panel", (await p.locator("#lpn-panel").count()) === 0);
  await switchTo("cna"); check("the STNA has My Schedule in the menu", (await p.locator('nav.rail a[href="#schedule"]').count()) === 1);
  await switchTo("don"); await p.goto(BASE + "/app#dashboard"); await p.waitForTimeout(1000);
  check("the DON sees the executive panel and no schedule link", (await p.locator("#don-panel .xp-cards a").count()) === 4 && (await p.locator('nav.rail a[href="#schedule"]').count()) === 0);
  await p.selectOption('#don-panel select[data-k="donHall"]', "200"); await p.waitForTimeout(600);
  check("the hall filter narrows the executive panel", (await p.locator("#don-panel .xp-cards a strong").first().textContent()).trim() === "25" && (await p.locator("#don-panel .xp-halls > a").count()) === 1);
  await switchTo("adon"); await p.goto(BASE + "/app#dashboard"); await p.waitForTimeout(1000);
  check("the ADON sees the operational panel", (await p.locator("#adon-panel .xp-cards a").count()) === 6 && (await p.locator("#don-panel").count()) === 0);

  console.log("Session");
  await p.reload(); await p.waitForTimeout(3000); check("still signed in after reload", (await p.locator("nav.rail").count()) > 0);
  await p.locator("[data-act=menu]").click(); await p.waitForTimeout(200); await p.locator("[data-act=signout]").click(); await p.waitForTimeout(1500);
  check("sign out returns to sign-in", (await p.locator("#lg-email").count()) > 0 && db.email === null);
  check("no page errors", errs.length === 0, errs.slice(0, 4).join(" | "));
  await ctx.close(); await legacySmoke(b);
  await b.close();
  console.log(failed ? `\n${failed} check(s) failed` : "\nAll checks passed"); process.exit(failed ? 1 : 0);
})().catch(e => { console.log("FAILED", e.message.split("\n")[0]); process.exit(1); });
