/**
 * An in-browser stand-in for Supabase (sign-in + the tables), so the whole app can be tested without a network
 * or a real database. It applies the same role and record rules as the real database (see permissions.js).
 */
const P = require("./permissions");
const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*", "access-control-expose-headers": "*" };
const json = (route, status, body) => route.fulfill({ status, headers: cors, contentType: "application/json", body: JSON.stringify(body) });
const TABLES = { residents: "residents", staff: "staff", tasks: "tasks", clinical_events: "events", mar_entries: "mar", assessments: "udas", wounds: "wounds", audit_log: "audit" };

/** legacy: true behaves like a database that has not had the structured-tables migration (everything in docs). */
exports.install = async (ctx, { url, seed, password = "Facet!2026", legacy = false }) => {
  const store = new Map(); const key = (c, i) => c + "\u0000" + i;
  const put = (c, i, data) => { if (c === "staff") { data = { ...data }; delete data.pw; } store.set(key(c, i), { collection: c, id: i, data }); };
  for (const c of Object.keys(seed)) for (const [i, d] of Object.entries(seed[c])) put(c, i, d);
  const state = { store, writes: 0, refused: [], email: null, demoRequest: null, rows: c => [...store.values()].filter(r => r.collection === c) };
  const me = email => {
    if (!email) return null;
    const st = state.rows("staff").find(r => (r.data.email || "").toLowerCase() === email.toLowerCase() && r.data.active !== false && r.data.demo);
    return { sid: st ? st.id : null, name: st ? st.data.name : null, roles: st ? (Array.isArray(st.data.roles) && st.data.roles.length ? st.data.roles : [st.data.role]) : [] };
  };
  const eq = (u, k) => (u.searchParams.get(k) || "").replace(/^eq\./, "");
  await ctx.route(url + "/**", async route => {
    const req = route.request(), u = new URL(req.url()), m = req.method();
    if (m === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    const tok = (req.headers()["authorization"] || "").match(/fake-access:(\S+)/); const who = me(tok && tok[1]);
    if (u.pathname === "/auth/v1/token") {
      const body = JSON.parse(req.postData() || "{}");
      const known = state.rows("staff").some(r => r.data.demo && (r.data.email || "").toLowerCase() === (body.email || "").toLowerCase());
      if (body.password !== password || !known) return json(route, 400, { error: "invalid_grant", error_description: "Invalid login credentials", msg: "Invalid login credentials" });
      state.email = body.email;
      return json(route, 200, { access_token: "fake-access:" + body.email, token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: "r",
        user: { id: "00000000-0000-0000-0000-000000000001", aud: "authenticated", role: "authenticated", email: body.email, app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() } });
    }
    if (u.pathname === "/auth/v1/logout") { state.email = null; return route.fulfill({ status: 204, headers: cors }); }
    if (u.pathname === "/auth/v1/user") return json(route, 200, { id: "00000000-0000-0000-0000-000000000001", email: state.email });
    if (u.pathname === "/rest/v1/demo_requests") { state.demoRequest = JSON.parse(req.postData()); return route.fulfill({ status: 201, headers: cors, body: "" }); }
    const table = u.pathname.replace("/rest/v1/", "");
    if (legacy && table !== "docs") return json(route, 404, { code: "PGRST205", message: "Could not find the table" });
    if (table === "staff_public") return json(route, 200, state.rows("staff").filter(r => r.data.demo && r.data.active !== false).map(r => ({ id: r.id, data: { name: r.data.name, role: r.data.role, hall: r.data.hall, email: r.data.email, active: true, demo: true } })));
    if (table !== "docs" && !TABLES[table]) return json(route, 404, {});
    const col = TABLES[table] || eq(u, "collection"), id = eq(u, "id");
    const err = (code, why) => { state.refused.push(`${m} ${col || "?"}/${id || "?"} (${why})`); return json(route, code === "42501" ? 403 : 409, { code, message: code === "42501" ? "new row violates row-level security policy" : "violates a constraint" }); };
    if (legacy && m === "GET" && !who && col === "staff") return json(route, 200, state.rows("staff").map(r => ({ id: r.id, data: r.data })));
    if (!legacy && table === "docs" && Object.values(TABLES).includes(col)) return m === "GET" ? json(route, 200, []) : err("23514", "clinical records do not belong in docs");
    if (TABLES[table] && !who) return m === "GET" ? json(route, 200, []) : err("42501", "not signed in");
    if (m === "GET") return json(route, 200, state.rows(col).filter(r => P.canRead(who, col, r.data)).map(r => ({ id: r.id, data: r.data })));
    if (m === "PATCH") {
      const cur = store.get(key(col, id)); const body = JSON.parse(req.postData());
      if (col === "audit") return err("42501", "audit is append-only");
      if (!cur || !P.canRead(who, col, cur.data)) return json(route, 200, []);
      const why = P.updateRefusal(who, col, id, cur.data, body.data);
      if (why === "row" || why === "not on staff") { state.refused.push(`PATCH ${col}/${id} (${why})`); return json(route, 200, []); }
      if (why) return err("42501", why);
      const bad = P.invalid(col, id, body.data, state.rows); if (bad) return err(bad, "record rule");
      put(col, id, body.data); state.writes++; return json(route, 200, [{ id }]);
    }
    if (m === "POST") {
      const body = JSON.parse(req.postData());
      for (const r of Array.isArray(body) ? body : [body]) {
        const c = TABLES[table] || r.collection;
        if (!P.canInsert(who, c, r.id, r.data)) { state.refused.push(`POST ${c}/${r.id} (insert)`); return json(route, 403, { code: "42501", message: "new row violates row-level security policy" }); }
        if (store.has(key(c, r.id))) return json(route, 409, { code: "23505", message: 'duplicate key value violates unique constraint "' + (TABLES[table] ? table : "docs") + '_pkey"' });
        let data = r.data; if (c === "audit" && !legacy) data = { ...data, sid: who.sid, by: who.name, ts: Date.now() };
        const bad = P.invalid(c, r.id, data, state.rows); if (bad) { state.refused.push(`POST ${c}/${r.id} (record rule ${bad})`); return json(route, 409, { code: bad, message: "violates a constraint" }); }
        put(c, r.id, data); state.writes++;
      }
      return route.fulfill({ status: 201, headers: cors, body: "" });
    }
    if (m === "DELETE") {
      const cur = store.get(key(col, id));
      if (col === "audit") return err("42501", "audit is append-only");
      if (!cur || !P.canDelete(who, col, cur.data)) { if (cur) state.refused.push(`DELETE ${col}/${id}`); return json(route, 200, []); }
      if (col === "residents" && P.LINKED.some(c => state.rows(c).some(r => r.data.rid === id))) return err("23503", "still has linked records");
      store.delete(key(col, id)); state.writes++; return json(route, 200, [{ id }]);
    }
    return json(route, 405, {});
  });
  return state;
};
