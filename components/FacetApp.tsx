"use client";
import { useEffect } from "react";
import { supabaseBrowser } from "@/lib/supabase";
import { createDb, createSample, downloads } from "@/lib/claude-shim";

declare global {
  interface Window {
    claude?: { use: (name: string) => Promise<unknown> };
    __STANDALONE?: boolean;
    __fcAuth?: (email: string, pw: string) => Promise<string | null>;
    __fcSignOut?: () => Promise<void>;
    __fcBooted?: boolean;
  }
}

const loadScript = (src: string) =>
  new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = src; s.onload = () => resolve(); s.onerror = () => reject(new Error("Could not load " + src));
    document.body.appendChild(s);
  });

export default function FacetApp() {
  useEffect(() => {
    if (window.__fcBooted) return;
    window.__fcBooted = true;
    (async () => {
      const root = document.getElementById("app");
      const sb = supabaseBrowser();
      if (!sb) {
        if (root) root.innerHTML = '<div class="loading">Facet Care isn\'t connected to its database yet. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY, then redeploy.</div>';
        return;
      }
      const { db, reloadAll } = createDb(sb);

      // The workspace keeps its own short session; it is only valid while a Supabase session exists.
      const { data } = await sb.auth.getSession();
      if (!data.session) { try { sessionStorage.removeItem("pk_session"); } catch {} }
      sb.auth.onAuthStateChange(event => {
        let active = false;
        try { active = !!sessionStorage.getItem("pk_session"); } catch {}
        if (event === "SIGNED_OUT" && active) { try { sessionStorage.removeItem("pk_session"); } catch {} location.reload(); }
      });

      let aiEnabled = false;
      try { const r = await fetch("/api/ai"); aiEnabled = r.ok && !!(await r.json()).enabled; } catch {}
      window.__STANDALONE = !aiEnabled;
      const sample = aiEnabled ? createSample(sb) : null;
      window.claude = { use: name => Promise.resolve(name === "db" ? db : name === "downloads" ? downloads : name === "sample" ? sample : null) };

      window.__fcAuth = async (email, pw) => {
        const { error } = await sb.auth.signInWithPassword({ email, password: pw });
        if (error) return /invalid/i.test(error.message) ? "That email and password don't match an active staff account." : "Sign-in couldn't reach the server. Check your connection and try again.";
        await reloadAll();
        return null;
      };
      window.__fcSignOut = async () => { await sb.auth.signOut(); await reloadAll(); };

      // Fictional demonstration facility, used to load or refresh demo data.
      try {
        const seed = await (await fetch("/facet/seed.json")).text();
        const el = document.createElement("script");
        el.type = "application/json"; el.id = "demo-seed"; el.textContent = seed;
        document.body.appendChild(el);
      } catch (e) { console.warn(e); }

      await loadScript("https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js").catch(e => console.warn(e));
      await loadScript("/facet/app.js");
    })().catch(e => {
      console.error(e);
      const root = document.getElementById("app");
      if (root) root.innerHTML = '<div class="loading">Facet Care couldn\'t start. Reload the page to try again.</div>';
    });
  }, []);
  return null;
}
