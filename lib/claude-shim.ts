/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Data layer for the Facet Care workspace.
 *
 * The workspace UI talks to a small document-database interface
 * (doc/collection/where/orderBy/limit/onSnapshot/set/update/delete).
 * This file implements that interface on Supabase:
 *   - the clinical record lives in its own tables (residents, staff, tasks, clinical_events, mar_entries,
 *     assessments, wounds, audit_log); settings and collaboration content live in public.docs (collection, id, data).
 *     Every table is protected by row-level security
 *   - each collection is cached in memory and kept live with Supabase Realtime
 *   - sign-in opens a real Supabase Auth session; without one only config and the staff directory are readable
 */
import type { SupabaseClient } from "@supabase/supabase-js";

type Doc = Record<string, any>;
type Listener = { col: string; fire: () => void };

const clone = <T,>(x: T): T => (x == null ? x : JSON.parse(JSON.stringify(x)));
function merge(a: Doc | undefined, b: Doc): Doc {
  const r: Doc = { ...(a || {}) };
  for (const k in b) {
    const v = b[k];
    r[k] = v && typeof v === "object" && !Array.isArray(v) && r[k] && typeof r[k] === "object" && !Array.isArray(r[k]) ? merge(r[k], v) : v;
  }
  return r;
}
function cmp(v: any, op: string, x: any): boolean {
  switch (op) {
    case "==": return v === x;
    case "!=": return v !== x;
    case ">=": return v >= x;
    case ">": return v > x;
    case "<=": return v <= x;
    case "<": return v < x;
    case "in": return Array.isArray(x) && x.indexOf(v) >= 0;
    case "array-contains": return Array.isArray(v) && v.indexOf(x) >= 0;
  }
  return true;
}
const splitPath = (p: string): [string, string] => { const i = p.lastIndexOf("/"); return [p.slice(0, i), p.slice(i + 1)]; };
const fail = (code: string, message: string) => Object.assign(new Error(message), { code });

/** Collections that have their own table. Everything else is a row in public.docs keyed by collection. */
const STRUCTURED: Record<string, string> = {
  residents: "residents", staff: "staff", tasks: "tasks", events: "clinical_events",
  mar: "mar_entries", udas: "assessments", wounds: "wounds", audit: "audit_log",
};
const COLLECTION_OF: Record<string, string> = Object.fromEntries(Object.entries(STRUCTURED).map(([c, t]) => [t, c]));

export function createDb(sb: SupabaseClient) {
  const mem: Record<string, Record<string, Doc>> = {};
  const loaded: Record<string, Promise<void>> = {};
  let listeners: Listener[] = [];
  const notify = (col: string) => setTimeout(() => listeners.forEach(l => l.col === col && l.fire()), 0);

  // A database that has not had the structured-tables migration yet keeps everything in docs. Checked once, so a
  // new release can go out before the database is migrated and picks the tables up on the next page load.
  let TABLES: Record<string, string> = {};
  const ready: Promise<void> = (async () => {
    const { error } = await sb.from("staff_public").select("id").limit(1);
    if (!error) TABLES = STRUCTURED;
    const live = sb.channel("docs-live");
    for (const table of ["docs", ...Object.values(TABLES)]) {
      live.on("postgres_changes", { event: "*", schema: "public", table }, (payload: any) => {
        const row: any = payload.eventType === "DELETE" ? payload.old : payload.new;
        const col = table === "docs" ? row && row.collection : COLLECTION_OF[table];
        if (!row || !col || !mem[col]) return;
        if (payload.eventType === "DELETE") delete mem[col][row.id];
        else mem[col][row.id] = row.data;
        notify(col);
      });
    }
    live.subscribe();
  })();

  /** The rows of one collection: its own table, or the matching slice of docs. */
  const rowsOf = (col: string, table = TABLES[col]): any => (table ? sb.from(table) : sb.from("docs"));
  const scoped = (q: any, col: string) => (TABLES[col] ? q : q.eq("collection", col));

  async function fetchCol(col: string) {
    await ready;
    const rows: Record<string, Doc> = {};
    // Before sign-in the sign-in screen may only see the demo accounts' names and roles.
    const table = TABLES[col] && col === "staff" && !(await sb.auth.getSession()).data.session ? "staff_public" : TABLES[col];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await scoped(rowsOf(col, table).select("id,data"), col).order("updated_at", { ascending: false }).range(from, from + 999);
      if (error) throw fail("unavailable", error.message);
      (data || []).forEach((r: any) => { if (!(r.id in rows)) rows[r.id] = r.data as Doc; });
      if (!data || data.length < 1000 || from >= 4000) break;
    }
    mem[col] = rows;
  }
  const ensure = (col: string) => (loaded[col] ||= fetchCol(col).catch(e => { delete loaded[col]; throw e; }));

  /** Reload everything that is in use (after sign-in or sign-out changes what row-level security allows). */
  async function reloadAll() {
    await Promise.all(Object.keys(loaded).map(async col => { try { await fetchCol(col); } catch (e) { console.warn(col, e); } notify(col); }));
  }

  const docSnap = (col: string, id: string) => {
    const d = (mem[col] || {})[id];
    return { id, exists: d !== undefined, data: () => clone(d), metadata: { fromCache: false } };
  };
  const denied = (e: { code?: string; message: string }) => e.code === "42501" || /row-level security|permission|JWT/i.test(e.message);
  // A rule in the database said no (wrong status, missing reason, bed already taken, record linked elsewhere ...).
  const invalid = (e: { code?: string }) => !!e.code && /^23/.test(e.code);
  const failure = (e: { code?: string; message: string }) => fail(denied(e) ? "not_granted" : invalid(e) ? "invalid" : "unavailable", e.message);
  /**
   * Save a document. A record that already exists is changed with UPDATE and a new one is added with INSERT, so the
   * database applies the right rule for each (some roles may change part of a record they are not allowed to create,
   * and the audit trail accepts new entries only).
   */
  async function save(col: string, id: string, data: Doc, existed: boolean) {
    await ready;
    const now = new Date().toISOString();
    const update = async () => {
      const { data: rows, error } = await scoped(rowsOf(col).update({ data, updated_at: now }), col).eq("id", id).select("id");
      if (error) throw failure(error);
      return !!(rows && rows.length);
    };
    if (existed && (await update())) return;
    const { error } = await rowsOf(col).insert(TABLES[col] ? { id, data, updated_at: now } : { collection: col, id, data, updated_at: now });
    if (!error) return;
    // 23505 on the primary key means the record already exists; on any other key it is a record rule (e.g. bed taken).
    if (error.code !== "23505" || !/_pkey/.test(error.message || "")) throw failure(error);
    // It is already there. If we had not seen it yet, change it; otherwise this role may not change it.
    if (existed || !(await update())) throw fail("not_granted", "Not permitted");
  }

  function docRef(path: string) {
    const [col, id] = splitPath(path);
    return {
      id,
      get: async () => { await ensure(col); return docSnap(col, id); },
      set: async (d: Doc) => {
        await ensure(col).catch(() => { mem[col] = mem[col] || {}; });
        const prev = mem[col][id]; mem[col][id] = clone(d); notify(col);
        try { await save(col, id, mem[col][id], prev !== undefined); } catch (e) { if (prev === undefined) delete mem[col][id]; else mem[col][id] = prev; notify(col); throw e; }
      },
      update: async (d: Doc) => {
        await ensure(col);
        const prev = mem[col][id];
        if (prev === undefined) throw fail("not_found", "Document not found");
        mem[col][id] = merge(prev, clone(d)); notify(col);
        try { await save(col, id, mem[col][id], true); } catch (e) { mem[col][id] = prev; notify(col); throw e; }
      },
      delete: async () => {
        await ensure(col).catch(() => { mem[col] = mem[col] || {}; });
        const prev = mem[col][id]; delete mem[col][id]; notify(col);
        await ready;
        const { data: gone, error } = await scoped(rowsOf(col).delete(), col).eq("id", id).select("id");
        const refused = !error && prev !== undefined && !(gone && gone.length);   // the database kept it: this role may not delete it
        if (error || refused) { if (prev !== undefined) mem[col][id] = prev; notify(col); throw refused ? fail("not_granted", "Not permitted") : failure(error!); }
      },
      onSnapshot: (next: (s: any) => void, onErr?: (e: any) => void) => {
        const l: Listener = { col, fire: () => next(docSnap(col, id)) };
        listeners.push(l);
        ensure(col).then(l.fire, e => onErr && onErr(e));
        return () => { listeners = listeners.filter(x => x !== l); };
      },
    };
  }

  function query(col: string, filters: [string, string, any][], order: [string, string] | null, lim: number | null): any {
    const run = () => {
      let rows = Object.keys(mem[col] || {}).map(id => ({ id, d: mem[col][id] })).filter(r => filters.every(f => cmp(r.d[f[0]], f[1], f[2])));
      if (order) rows.sort((a, b) => { const x = a.d[order[0]], y = b.d[order[0]]; return (x > y ? 1 : x < y ? -1 : 0) * (order[1] === "desc" ? -1 : 1); });
      if (lim) rows = rows.slice(0, lim);
      const docs = rows.map(r => ({ id: r.id, exists: true, data: () => clone(r.d) }));
      return { docs, size: docs.length, empty: !docs.length, metadata: { fromCache: false } };
    };
    return {
      where: (f: string, op: string, v: any) => query(col, [...filters, [f, op, v]], order, lim),
      orderBy: (f: string, dir?: string) => query(col, filters, [f, dir || "asc"], lim),
      limit: (n: number) => query(col, filters, order, n),
      get: async () => { await ensure(col); return run(); },
      doc: (id: string) => docRef(col + "/" + id),
      add: async (d: Doc) => { const id = "a" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); await docRef(col + "/" + id).set(d); return { id }; },
      onSnapshot: (next: (s: any) => void, onErr?: (e: any) => void) => {
        const l: Listener = { col, fire: () => next(run()) };
        listeners.push(l);
        ensure(col).then(l.fire, e => onErr && onErr(e));
        return () => { listeners = listeners.filter(x => x !== l); };
      },
    };
  }

  return { db: { doc: docRef, collection: (c: string) => query(c, [], null, null) }, reloadAll };
}

/** Browser download, used for face sheets, reports and CSV exports. */
export const downloads = {
  save: async (o: { filename: string; data: Blob | string }) => {
    const type = /\.pdf$/i.test(o.filename) ? "application/pdf" : /\.csv$/i.test(o.filename) ? "text/csv" : /\.html?$/i.test(o.filename) ? "text/html" : "application/octet-stream";
    const blob = o.data instanceof Blob ? o.data : new Blob([o.data], { type });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = o.filename; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    return { status: "saved" };
  },
};

/** AI drafting through the server route. Only offered when the server has an AI key configured. */
export function createSample(sb: SupabaseClient) {
  async function call(input: unknown, opts: any, json: boolean) {
    const { data } = await sb.auth.getSession();
    const res = await fetch("/api/ai", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: "Bearer " + (data.session?.access_token || "") },
      body: JSON.stringify({ input, json, tier: opts && opts.modelTier }),
      signal: opts && opts.signal,
    });
    if (res.status === 429) throw fail("rate_limited", "Busy");
    if (res.status === 401 || res.status === 501) throw fail("not_granted", "AI unavailable");
    if (!res.ok) throw fail("failed", "AI request failed");
    const out = await res.json();
    if (opts && typeof opts.onText === "function") opts.onText({ text: out.text, delta: out.text });
    return out;
  }
  const sample: any = (input: unknown, opts?: any) => call(input, opts, false).then(o => ({ text: o.text, truncated: !!o.truncated }));
  sample.json = (input: unknown, opts?: any) => call(input, opts, true).then(o => o.value);
  sample.limits = async () => ({ images: false });
  return sample;
}
