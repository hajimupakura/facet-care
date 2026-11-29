import type { Metadata } from "next";
import { APP_MARKUP } from "@/lib/app-markup";
import FacetApp from "@/components/FacetApp";

export const metadata: Metadata = { title: "Facet Care · Workspace" };

// The clinical workspace. Its interface code lives in /public/facet and talks to Supabase through lib/claude-shim.
export default function Workspace() {
  return (
    <>
      <link rel="stylesheet" href="/facet/app.css" precedence="default" />
      <div dangerouslySetInnerHTML={{ __html: APP_MARKUP }} />
      <FacetApp />
    </>
  );
}
