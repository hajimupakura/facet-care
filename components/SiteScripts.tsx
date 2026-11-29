"use client";
import { useEffect } from "react";
import { supabaseBrowser } from "@/lib/supabase";

declare global {
  interface Window { __fcDemoRequest?: (d: Record<string, unknown>) => Promise<boolean>; __fcSiteLoaded?: boolean }
}

export default function SiteScripts() {
  useEffect(() => {
    window.__fcDemoRequest = async d => {
      const sb = supabaseBrowser();
      if (!sb) return false;
      const { error } = await sb.from("demo_requests").insert({
        name: d.name, email: d.email, phone: d.phone || null, role: d.role, facility: d.facility, beds: d.beds,
        state: d.state || null, current_ehr: d.ehr || null, interests: d.interests || [], notes: d.notes || null,
      });
      if (error) console.warn(error);
      return !error;
    };
    if (window.__fcSiteLoaded) return;
    window.__fcSiteLoaded = true;
    const s = document.createElement("script");
    s.src = "/site/site.js";
    document.body.appendChild(s);
  }, []);
  return null;
}
