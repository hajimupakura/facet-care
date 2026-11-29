/**
 * An in-browser stand-in for Supabase (sign-in + the docs table), so the whole app can be tested without a network
 * or a real database. It applies the same role rules as the real database (see permissions.js).
 */
const P = require("./permissions");
const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*", "access-control-expose-headers": "*" };
const json = (route, status, body) => route.fulfill({ status, headers: cors, contentType: "application/json", body: JSON.stringify(body) });

exports.install = async (ctx, { url, seed, password = "Facet!2026" }) => {
  const store = new Map(); const key = (c, i) => c + "\u0000" + i;
  const put = (c, i, data) => store.set(key(c, i), { collection: c, id: i, data });
  for (const c of Object.keys(seed)) for (const [i, d] of Object.entries(seed[c])) put(c, i, d);
  const state = { store, writes: 0, refused: [], email: null, demoRequest: null, rows: c => [...store.values()].filter(r => r.collection === c) };
  const me = email => {
    if (!email) return null;
    const st = state.rows("staff").find(r => (r.data.email || "").toLowerCase() === email.toLowerCase() && r.data.active !== false && r.data.demo);
    return { sid: st ? st.id : null, roles: st ? (Array.isArray(st.data.roles) && st.data.roles.length ? st.data.roles : [st.data.role]) : [] };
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
    if (u.pathname !== "/rest/v1/docs") return json(route, 404, {});
    const col = eq(u, "collection"), id = eq(u, "id");
    const deny = why => { state.refused.push(`${m} ${col || "?"}/${id || "?"} (${why})`); return json(route, 403, { code: "42501", message: "new row violates row-level security policy" }); };
    if (m === "GET") return json(route, 200, state.rows(col).filter(r => P.canRead(who, col, r.data)).map(r => ({ id: r.id, data: r.data })));
    if (m === "PATCH") {
      const cur = store.get(key(col, id)); const body = JSON.parse(req.postData());
      if (!cur || !P.canRead(who, col, cur.data)) return json(route, 200, []);
      const why = P.updateRefusal(who, col, id, cur.data, body.data);
      if (why === "row" || why === "not on staff") { state.refused.push(`PATCH ${col}/${id} (${why})`); return json(route, 200, []); }
      if (why) return deny(why);
      put(col, id, body.data); state.writes++; return json(route, 200, [{ id }]);
    }
    if (m === "POST") {
      const body = JSON.parse(req.postData());
      for (const r of Array.isArray(body) ? body : [body]) {
        const cur = store.get(key(r.collection, r.id));
        if (!P.canInsert(who, r.collection, r.id, r.data)) { state.refused.push(`POST ${r.collection}/${r.id} (insert)`); return json(route, 403, { code: "42501", message: "new row violates row-level security policy" }); }
        if (cur) { const why = P.updateRefusal(who, r.collection, r.id, cur.data, r.data); if (why) { state.refused.push(`POST ${r.collection}/${r.id} (${why})`); return json(route, 403, { code: "42501", message: "new row violates row-level security policy" }); } }
        put(r.collection, r.id, r.data); state.writes++;
      }
      return route.fulfill({ status: 201, headers: cors, body: "" });
    }
    if (m === "DELETE") {
      const cur = store.get(key(col, id));
      if (!cur || !P.canDelete(who, col, cur.data)) { if (cur) state.refused.push(`DELETE ${col}/${id}`); return json(route, 200, []); }
      store.delete(key(col, id)); state.writes++; return json(route, 200, [{ id }]);
    }
    return json(route, 405, {});
  });
  return state;
};
