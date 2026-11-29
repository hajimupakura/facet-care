#!/usr/bin/env python3
"""Splits the original single-file Facet Care app and website into the static
assets the Next.js pages load (CSS, markup, script, demo seed), applies the
indigo palette, and patches the app for Supabase sign-in."""
import re, json, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def rd(p): return open(os.path.join(ROOT, p), encoding="utf-8").read()
def wr(p, s):
    p = os.path.join(ROOT, p); os.makedirs(os.path.dirname(p), exist_ok=True); open(p, "w", encoding="utf-8").write(s); print(p, len(s))

# old teal -> indigo. Hall gem colours and semantic status colours are left alone.
PAL = {
 # app light
 "#f3f6f7":"#f4f5fa","#eef3f4":"#eceef6","#1b2a2e":"#1a1f36","#4f6166":"#4b5270","#7b8b8f":"#7a819c","#e1e8ea":"#e0e3ee",
 "#0f766e":"#3d4fd6","#e2f3f0":"#e7eafc","#0b5f58":"#2c3aa8","#00897b":"#4c5fe0","#e5f4ee":"#e9ecfb","#5f7276":"#5f6682","#edf2f3":"#edeff5",
 # app dark
 "#0f1517":"#0e1020","#151d1f":"#151830","#1c2629":"#1c203c","#e4ecee":"#e6e8f5","#a4b4b8":"#a7acc8","#7f9095":"#8086a6","#263236":"#272c4a",
 "#3fb8a8":"#8c9bff","#062320":"#0b0f2e","#173430":"#1e2452","#62cbbd":"#aab5ff","#1fa494":"#7286ff","#163027":"#1a1f45","#9aabaf":"#9aa0bd","#1f2a2d":"#1f233c",
 # deep chrome
 "#0d2e33":"#141a3d","#9fc4bf":"#b3bbe6","#e7f3f1":"#eef0fc","#081315":"#090b1a","#8fb3ae":"#9aa3d6","#e4eeee":"#e6e8f5",
 "#3cc0ae":"#7f8cff","#bfe6df":"#c9d0ff","#081f23":"#0b0f2a","#1d4a3f":"#2a2f6b",
 # site
 "#f4f7f7":"#f4f5fa","#eaf1f1":"#eceef6","#14262a":"#1a1f36","#465a5f":"#4b5270","#74878b":"#7a819c","#dce6e7":"#e0e3ee",
 "#0a5852":"#2c3aa8","#dff2ee":"#e7eafc","#0c1719":"#0e1020","#132226":"#151830","#182b30":"#1c203c","#a9bcbf":"#a7acc8","#7f9396":"#8086a6","#24393e":"#272c4a",
 "#5fd3c2":"#aab5ff","#143a37":"#1e2452","#06201d":"#0b0f2e",
}
RGBA = {"231,243,241":"238,240,252","228,238,238":"230,232,245","27,42,46":"26,31,54","20,38,42":"26,31,54","159,196,191":"179,187,230"}
def recolor(s):
    s = re.sub(r"#[0-9a-fA-F]{6}\b", lambda m: PAL.get(m.group(0).lower(), m.group(0)), s)
    for a, b in RGBA.items(): s = s.replace(a, b)
    return s
def rep(s, a, b, n=1):
    assert s.count(a) == n, (s.count(a), a[:90]); return s.replace(a, b)

# ---------------- application ----------------
src = rd("legacy/app.source.html")
css = src[src.index("<style>") + 7: src.index("</style>")]
seed = re.search(r'<script type="application/json" id="demo-seed">(.*?)</script>', src, re.S).group(1).replace("<\\/", "</")
js = src[src.rindex("<script>") + 8: src.rindex("</script>")]
markup = src[src.index("</style>") + 8: src.index('<script type="application/json"')].strip()

# login gradient used emerald; make it sapphire -> ruby
css = css.replace("linear-gradient(135deg,#2d5bd7,#0f9d6b)", "linear-gradient(135deg,#2d5bd7,#c8264e)")
css = recolor(css)
css = ":root{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}body{margin:0;font:14px system-ui,-apple-system,sans-serif}img{max-width:100%}[hidden]{display:none!important}\n" + css
css = css.replace("the teal accent is for actions only", "the indigo accent is for actions only")
js = recolor(js)

# Supabase sign-in: the in-app check stays, then a real Supabase session is opened so row-level security lets data through.
js = rep(js, '  S.session = { sid: st.id, name: st.name, role: st.role, hall: st.hall, email: st.email, at: Date.now() };\n',
 '  if (window.__fcAuth) { const authErr = await window.__fcAuth(st.email, pw); if (authErr) return authErr; }\n  S.session = { sid: st.id, name: st.name, role: st.role, hall: st.hall, email: st.email, at: Date.now() };\n')
js = rep(js, 'function signOut(reason) { audit(reason || "Signed out", S.session && S.session.email); S.session = null;',
 'function signOut(reason) { audit(reason || "Signed out", S.session && S.session.email); if (window.__fcSignOut) setTimeout(window.__fcSignOut, 400); S.menuOpen = false; S.session = null;')
# AI features hide themselves when no AI key is configured (same behaviour as the offline build).
js = rep(js, 'const can = p => { const r = S.session && PERMS[S.session.role] || []; return r.includes(p); };',
 'const can = p => { if (p === "ai" && window.__STANDALONE) return false; const r = S.session && PERMS[S.session.role] || []; return r.includes(p); };')
# After sign-in on an empty database, offer to load the fictional facility.
js = rep(js, '  if (!S.session) return loginView();',
 '  if (!S.session) return loginView();\n  if (S.loaded.res && !Object.keys(S.res).length && !S.locked) return `<div class="loading" style="max-width:560px;margin:10vh auto;text-align:left;display:grid;gap:14px"><div class="brand-mark" style="width:48px;height:48px;font-size:1.4rem">F</div><h1>Load the demo facility</h1><p class="muted">You\'re signed in, but this database has no residents yet. Load Gemstone Gardens: four halls and 79 residents. Every person and record is fictional.</p><div><button class="btn pri" data-act="loaddemo">Load the demo facility</button> <button class="btn" data-act="signout">Sign out</button></div><p class="faint small">Takes about a minute. Keep this page open while it loads.</p></div>`;', 2 if js.count('  if (!S.session) return loginView();') == 2 else 1)
js = js.replace("Not connected to the facility database. Reopen the page while signed in to claude.ai.", "Not connected to the facility database. Check your connection and reload the page.")
js = js.replace("Your access to save records was removed. Reopen the page from claude.ai.", "Your session ended. Sign in again to save records.")
js = js.replace("Downloading isn't available in this view. Open the page in claude.ai to save files.", "Downloading isn't available in this browser.")

wr("public/facet/app.css", css); wr("public/facet/app.js", js); wr("public/facet/seed.json", seed); wr("lib/app-markup.ts", "export const APP_MARKUP = " + json.dumps(markup) + ";\n")

# ---------------- website ----------------
site = rd("legacy/site.source.html")
scss = recolor(site[site.index("<style>") + 7: site.index("</style>")])
sjs = site[site.rindex("<script>") + 8: site.rindex("</script>")]
body = site[site.index("</style>") + 8: site.rindex("<script>")].strip()
body = recolor(body).replace('href="https://claude.ai/artifact/DC5XFHxTAcFbcLDNMAKYa5" target="_blank" rel="noopener"', 'href="/app"').replace(" ↗", "")
# drop the owner-only inbox (requests are read in Supabase) and swap the form's storage for Supabase
a = body.index('<section class="band-alt" id="inbox">'); b = body.index("</section>", a) + 10; body = body[:a] + body[b:]
a = sjs.index("function renderInbox"); sjs = sjs[:a].rstrip() + "\n"
sjs = rep(sjs, 'if (db && myId) { await db.doc("demo_requests/" + myId).set({ ...d, ts: Date.now() }); saved = true; }', 'if (window.__fcDemoRequest) { saved = await window.__fcDemoRequest(d); }')
sjs = sjs.replace("let db = null, user = null, myId = null;", "")
sjs = recolor(sjs).replace("https://claude.ai/artifact/DC5XFHxTAcFbcLDNMAKYa5", "/app").replace(' target="_blank" rel="noopener"', "").replace(" ↗", "")
scss = "body{margin:0}img{max-width:100%}[hidden]{display:none!important}\n" + scss
wr("public/site/site.css", scss); wr("public/site/site.js", "(() => {\n" + sjs + "\n})();\n"); wr("lib/site-markup.ts", "export const SITE_MARKUP = " + json.dumps(body) + ";\n")
