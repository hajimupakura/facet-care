/**
 * A JavaScript mirror of the rules in supabase/migrations (0002 to 0007), used only by the in-browser fake database
 * in the tests. The SQL is the real rule; supabase/tests/permissions.sql checks the SQL itself.
 */
const has = (roles, ...list) => roles.some(r => list.includes(r));
const LIC = ["DON", "ADON", "RN", "LPN"];
const CLINICAL_KEYS = ["meds", "orders", "labs", "params", "vitals", "carePlan", "treatments", "allergies", "dx", "code", "diet", "baseline", "hospital"];
const changedKeys = (a, b) => [...new Set([...Object.keys(a || {}), ...Object.keys(b || {})])].filter(k => JSON.stringify((a || {})[k]) !== JSON.stringify((b || {})[k]));

const inDm = (me, data) => !String((data || {}).ch || "").startsWith("dm:") || String(data.ch).slice(3).split("|").includes(me.sid);   // 0005
exports.canRead = (me, col, data) => {
  if (!me) return col === "config";                                    // not signed in: facility name only (demo accounts come from staff_public)
  const r = me.roles; if (!r.length) return col === "config";
  if (col === "mar") return has(r, ...LIC, "Med Tech", "Administrator");
  if (col === "audit") return has(r, "DON", "ADON", "Administrator") || data.sid === me.sid;
  if (col === "reminders") return data.sid === me.sid;
  if (col === "shiftreviews") return data.sid === me.sid || has(r, "DON", "ADON");
  if (col === "desk") return data.sid === me.sid || has(r, "DON", "ADON", "Administrator");
  if (col === "timeoff") return data.sid === me.sid || has(r, "DON", "ADON", "Administrator");     // 0004
  if (col === "msgs") return inDm(me, data);
  if (col === "shiftstart") return data.sid === me.sid || has(r, "DON", "ADON");                    // 0007
  if (col === "concerns") return has(r, "DON", "ADON", "RN", "LPN", "Med Tech", "CNA", "Clinical Staff");
  if (col === "goals") return data.sid === me.sid || has(r, "DON", "ADON");                         // 0006
  return true;
};
exports.canInsert = (me, col, id, data) => {
  if (!me || !me.roles.length) return false; const r = me.roles;
  if (col === "config" || col === "staff") return has(r, "DON", "Administrator");
  if (col === "hub") return has(r, "DON", "ADON", "Administrator");
  if (col === "residents") return has(r, ...LIC, "Administrator");
  if (col === "tasks") return has(r, ...LIC, "Med Tech", "Clinical Staff", "Administrator");
  if (col === "mar") return has(r, ...LIC, "Med Tech");
  if (col === "udas" || col === "wounds") return has(r, ...LIC);
  if (col === "audit") return true;                                    // the database stamps who and when
  if (col === "reminders") return data.sid === me.sid;
  if (col === "shiftreviews" || col === "desk") return data.sid === me.sid || has(r, "DON");
  if (col === "training") return id.startsWith(me.sid + "_") || has(r, "DON", "ADON");
  if (col === "orientation") return id === me.sid || has(r, "DON", "ADON", "Administrator");
  if (col === "timeoff") return (data.sid === me.sid && data.status === "Requested") || has(r, "DON", "ADON");   // 0004
  if (col === "msgs" && String(data.ch || "").startsWith("dm:")) return inDm(me, data) && data.sid === me.sid;
  if (col === "calendar" || col === "avail") return data.sid === me.sid || has(r, "DON", "ADON");      // 0006
  if (col === "goals") return data.sid === me.sid;
  if (col === "shiftstart") return data.sid === me.sid;                                           // 0007
  if (col === "concerns") return data.sid === me.sid && data.status === "New" && has(r, "DON", "ADON", "RN", "LPN", "Med Tech", "CNA", "Clinical Staff");
  if (col === "snapshots") return has(r, "DON", "ADON", "Administrator");
  return true;
};
/** Returns null when allowed, or the reason it is refused. */
exports.updateRefusal = (me, col, id, oldData, newData) => {
  if (!me || !me.roles.length) return "not on staff"; const r = me.roles; const ch = changedKeys(oldData, newData);
  const row = (() => {
    if (col === "audit") return false;
    if (col === "config" || col === "staff") return has(r, "DON", "Administrator");
    if (col === "hub") return has(r, "DON", "ADON", "Administrator");
    if (col === "residents") return has(r, ...LIC, "Med Tech", "CNA", "Administrator");
    if (col === "tasks") return has(r, ...LIC, "Med Tech", "CNA", "Clinical Staff");
    if (col === "events") return has(r, ...LIC, "Med Tech", "Clinical Staff");
    if (col === "mar") return has(r, ...LIC, "Med Tech");
    if (col === "udas" || col === "wounds") return has(r, ...LIC);
    if (col === "reminders" || col === "shiftreviews") return oldData.sid === me.sid;
    if (col === "desk") return oldData.sid === me.sid || has(r, "DON", "ADON", "Administrator");
    if (col === "training") return id.startsWith(me.sid + "_") || has(r, "DON", "ADON");
    if (col === "orientation") return id === me.sid || has(r, "DON", "ADON", "Administrator");
    if (col === "timeoff") return oldData.sid === me.sid || has(r, "DON", "ADON", "Administrator");
    if (col === "msgs") return inDm(me, oldData) && inDm(me, newData);
    if (col === "calendar" || col === "avail" || col === "goals") return oldData.sid === me.sid && newData.sid === me.sid;
    if (col === "snapshots") return has(r, "DON", "ADON", "Administrator");
    if (col === "shiftstart") return oldData.sid === me.sid && newData.sid === me.sid;
    if (col === "concerns") return has(r, "DON", "ADON", "RN", "LPN");
    return true;
  })();
  if (!row) return "row";
  if (col === "residents") {
    if (has(r, ...LIC)) { if (ch.includes("params") && !has(r, "DON", "ADON", "RN")) return "params"; }
    else if (has(r, "Med Tech", "CNA")) { if (ch.some(k => k !== "vitals")) return "vitals only"; }
    else if (ch.some(k => CLINICAL_KEYS.includes(k))) return "clinical record";
  } else if (col === "tasks") { if (!has(r, ...LIC, "Clinical Staff") && ch.some(k => !["done", "started", "escalated"].includes(k))) return "work only"; }
  else if (col === "mar") { if (ch.some(k => ["rid", "medId", "date", "slot"].includes(k))) return "mar identity"; }
  else if (col === "posts") { if (!has(r, "DON", "ADON", "Administrator") && ch.some(k => k !== "acks")) return "acks only"; }
  else if (col === "timeoff") {
    if (ch.includes("sid")) return "request owner";
    if (!has(r, "DON", "ADON", "Administrator") && (ch.some(k => !["status", "note"].includes(k)) || oldData.status !== "Requested" || !["Requested", "Withdrawn"].includes(newData.status))) return "leadership decides";
  }
  else if (col === "shifts") { if (!has(r, "DON", "ADON", "Administrator") && ch.some(k => k !== "requests")) return "requests only"; }
  return null;
};
exports.canDelete = (me, col, data) => {
  if (!me || !me.roles.length) return false; const r = me.roles;
  if (col === "audit") return false;
  if (col === "config" || col === "staff") return has(r, "DON", "Administrator");
  if (col === "reminders") return data.sid === me.sid;
  if (col === "msgs" && String(data.ch || "").startsWith("dm:")) return inDm(me, data) && has(r, "DON", "ADON");
  return has(r, "DON", "ADON");
};

/** Record rules (constraints) of the structured tables. Returns null when valid, or a Postgres-style error code. */
exports.invalid = (col, id, data, rows) => {
  if (col === "residents") {
    if (data.fictional !== true) return "23514";
    if (rows("residents").some(r => r.id !== id && r.data.hall === data.hall && r.data.room === data.room && r.data.bed === data.bed)) return "23505";
  }
  if (col === "mar") {
    if (!["Administered", "Refused", "Held", "Not available", "Omitted"].includes(data.status)) return "23514";
    if (data.status !== "Administered" && !data.reason) return "23514";
  }
  if (col === "events" && !["note", "incident", "notify", "handoff", "careplan"].includes(data.type)) return "23514";
  if (col === "audit" && !data.action) return "23514";
  if (["tasks", "events", "mar", "udas", "wounds"].includes(col) && data.rid && !rows("residents").some(r => r.id === data.rid)) return "23503";
  return null;
};
exports.LINKED = ["tasks", "events", "mar", "udas", "wounds"];
