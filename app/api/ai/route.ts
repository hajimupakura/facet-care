import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const maxDuration = 60;

type Msg = { role: "user" | "assistant"; content: string };

/** Tells the workspace whether AI drafting is available on this deployment. */
export async function GET() {
  return NextResponse.json({ enabled: !!process.env.ANTHROPIC_API_KEY });
}

/** AI drafting. Requires a signed-in staff member; the key never leaves the server. */
export async function POST(req: Request) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return NextResponse.json({ error: "AI is not configured" }, { status: 501 });

  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
  const { data: auth, error: authErr } = await sb.auth.getUser(token);
  if (authErr || !auth.user) return NextResponse.json({ error: "Sign in first" }, { status: 401 });

  let body: { input?: string | Msg[]; json?: boolean };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Bad request" }, { status: 400 }); }
  const messages: Msg[] = typeof body.input === "string" ? [{ role: "user", content: body.input }] : Array.isArray(body.input) ? body.input.filter(m => m && typeof m.content === "string").map(m => ({ role: m.role === "assistant" ? "assistant" : "user", content: m.content })) : [];
  if (!messages.length || JSON.stringify(messages).length > 200_000) return NextResponse.json({ error: "Bad request" }, { status: 400 });
  if (body.json) messages[messages.length - 1].content += "\n\nRespond with only valid JSON. No code fences, no commentary.";

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({ model: process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5", max_tokens: 2000, messages }),
  });
  if (res.status === 429) return NextResponse.json({ error: "Busy" }, { status: 429 });
  if (!res.ok) { console.error("AI error", res.status, await res.text()); return NextResponse.json({ error: "AI request failed" }, { status: 502 }); }
  const out = await res.json();
  const text: string = (out.content || []).filter((c: { type: string }) => c.type === "text").map((c: { text: string }) => c.text).join("");
  if (!body.json) return NextResponse.json({ text, truncated: out.stop_reason === "max_tokens" });
  try { return NextResponse.json({ value: JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, "").trim()), text }); }
  catch { return NextResponse.json({ error: "AI returned an unreadable answer" }, { status: 502 }); }
}
