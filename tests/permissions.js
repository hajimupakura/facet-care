/**
 * A JavaScript mirror of supabase/migrations/0002_role_permissions.sql, used only by the in-browser fake database
 * in the tests. The SQL is the real rule; supabase/tests/permissions.sql checks the SQL itself.
 */
const has = (roles, ...list) => roles.some(r => list.includes(r));
const LIC = ["DON", "ADON", "RN", "LPN"];
const CLINICAL_KEYS = ["meds", "orders", "labs", "params", "vitals", "carePlan", "treatments", "allergies", "dx", "code", "diet", "baseline", "hospital"];
const changedKeys = (a, b) => [...new Set([...Object.keys(a || {}), ...Object.keys(b || {})])].filter(k => JSON.stringify((a || {})[k]) !== JSON.stringify((b || {})[k]));

exports.canRead = (me, col, data) => {
  if (!me) return col === "config" || col === "staff";                 // not signed in: sign-in screen only
  const r = me.roles; if (!r.length) return col === "config";
  if (col === "mar") return has(r, ...LIC, "Med Tech", "Administrator");
  if (col === "audit") return has(r, "DON", "ADON", "Administrator") || data.sid === me.sid;
  if (col === "reminders") return data.sid === me.sid;
  if (col === "shiftreviews") return data.sid === me.sid || has(r, "DON", "ADON");
  if (col === "desk") return data.sid === me.sid || has(r, "DON", "ADON", "Administrator");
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
  if (col === "audit" || col === "reminders") return data.sid === me.sid;
  if (col === "shiftreviews" || col === "desk") return data.sid === me.sid || has(r, "DON");
  if (col === "training") return id.startsWith(me.sid + "_") || has(r, "DON", "ADON");
  if (col === "orientation") return id === me.sid || has(r, "DON", "ADON", "Administrator");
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
    return true;
  })();
  if (!row) return "row";
  if (col === "residents") {
    if (has(r, ...LIC)) { if (ch.includes("params") && !has(r, "DON", "ADON", "RN")) return "params"; }
    else if (has(r, "Med Tech", "CNA")) { if (ch.some(k => k !== "vitals")) return "vitals only"; }
    else if (ch.some(k => CLINICAL_KEYS.includes(k))) return "clinical record";
  } else if (col === "tasks") { if (!has(r, ...LIC, "Clinical Staff") && ch.some(k => k !== "done")) return "complete only"; }
  else if (col === "posts") { if (!has(r, "DON", "ADON", "Administrator") && ch.some(k => k !== "acks")) return "acks only"; }
  else if (col === "shifts") { if (!has(r, "DON", "ADON", "Administrator") && ch.some(k => k !== "requests")) return "requests only"; }
  return null;
};
exports.canDelete = (me, col, data) => {
  if (!me || !me.roles.length) return false; const r = me.roles;
  if (col === "audit") return false;
  if (col === "config" || col === "staff") return has(r, "DON", "Administrator");
  if (col === "reminders") return data.sid === me.sid;
  return has(r, "DON", "ADON");
};
