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
# Editorial palette (navy, slate blue, warm beige) applied on top of the first pass.
ED = {
 "#f4f5fa":"#f5f2ed","#eceef6":"#edf1f6","#1a1f36":"#172b49","#4b5270":"#526071","#7a819c":"#74808f","#e0e3ee":"#dce2e9",
 "#3d4fd6":"#42658c","#e7eafc":"#e6edf5","#2c3aa8":"#172b49","#4c5fe0":"#42658c","#e9ecfb":"#f0ebe2","#5f6682":"#657184","#edeff5":"#eef1f4",
 "#0e1020":"#0f1826","#151830":"#162235","#1c203c":"#1d2c44","#e6e8f5":"#e8edf4","#a7acc8":"#a9b6c8","#8086a6":"#8090a6","#272c4a":"#2a3a55",
 "#8c9bff":"#8fb0d6","#0b0f2e":"#0c1626","#1e2452":"#1f3350","#aab5ff":"#b5cdea","#7286ff":"#7fa3cc","#1a1f45":"#1a2a40","#9aa0bd":"#9aa8bb","#1f233c":"#1c2a3f",
 "#141a3d":"#172b49","#b3bbe6":"#c3cfdf","#eef0fc":"#ffffff","#090b1a":"#0b1320","#9aa3d6":"#9fb0c8",
 "#7f8cff":"#c5ab83","#c9d0ff":"#e4d4b9","#0b0f2a":"#13243c","#2a2f6b":"#223957",
}
ED_RGBA = {"238,240,252":"255,255,255","230,232,245":"232,237,244","26,31,54":"23,43,73","179,187,230":"195,207,223"}
def editorial(s):
    s = s.replace("linear-gradient(135deg,#7f8cff,#3d4fd6)", "linear-gradient(135deg,#c5ab83,#8b7351)")
    s = s.replace("linear-gradient(135deg,#2d5bd7,#c8264e)", "linear-gradient(135deg,#e4d4b9,#8b7351)").replace("linear-gradient(135deg,#2d5bd7,#0f9d6b)", "linear-gradient(135deg,#e4d4b9,#8b7351)")
    s = re.sub(r"#[0-9a-fA-F]{6}\b", lambda m: ED.get(m.group(0).lower(), m.group(0)), s)
    for a, b in ED_RGBA.items(): s = s.replace(a, b)
    return s
ED_CSS = """
/* ===== Editorial look: serif headings, squared corners, navy and warm beige ===== */
:root{--f-display:Georgia,"Times New Roman",serif;--f-body:Arial,Helvetica,sans-serif;--r:6px}
h1,h2,.ms-greet h1,.page-head h1{font-weight:400;letter-spacing:-.01em}
h3{font-family:var(--f-body);font-weight:600}
.btn,.btn.sm,.seg,.seg button,.chips-row .chip{border-radius:4px}
.panel,.ms-hero,.pc,.pulse-h,.stat,.tile{border-radius:6px}
.btn.pri{background:#172b49;color:#fff}
.top .brand b,.brand b{font-family:var(--f-display);font-weight:400;letter-spacing:-.01em}
.rail a .ct,.cov-d i.o{background:#e4d4b9;color:#172b49}
.pc.hot{box-shadow:inset 0 0 0 2px #e4d4b9}
.role-strip{background:#f0ebe2}
.stat .v,.pulse-h b,.strip-in b{font-weight:400}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]) .btn.pri{background:#e4d4b9;color:#172b49}:root:not([data-theme="light"]) .role-strip{background:#1a2a40}}
:root[data-theme="dark"] .btn.pri{background:#e4d4b9;color:#172b49}
:root[data-theme="dark"] .role-strip{background:#1a2a40}
"""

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
css = editorial(recolor(css)) + ED_CSS
css = ":root{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}body{margin:0;font:14px system-ui,-apple-system,sans-serif}img{max-width:100%}[hidden]{display:none!important}\n" + css
css = css.replace("the teal accent is for actions only", "the slate-blue accent is for actions only")
js = editorial(recolor(js))

# Supabase sign-in: the in-app check stays, then a real Supabase session is opened so row-level security lets data through.
js = rep(js, '  S.session = { sid: st.id, name: st.name, role: st.role, hall: st.hall, email: st.email, at: Date.now() };\n',
 '  if (window.__fcAuth) { const authErr = await window.__fcAuth(st.email, pw); if (authErr) return authErr; }\n  S.session = { sid: st.id, name: st.name, role: st.role, hall: st.hall, email: st.email, at: Date.now() };\n')
js = rep(js, 'function signOut(reason) { audit(reason || "Signed out", S.session && S.session.email); S.session = null;',
 'function signOut(reason) { audit(reason || "Signed out", S.session && S.session.email); if (window.__fcSignOut) setTimeout(window.__fcSignOut, 400); S.menuOpen = false; S.session = null;')
# Passwords are checked by Supabase Auth; the staff directory no longer carries a password hash.
js = rep(js, '  if ((await sha(email + "|" + pw)) !== st.pw) return "That email and password don\'t match an active staff account.";',
 '  if (!window.__fcAuth && (await sha(email + "|" + pw)) !== st.pw) return "That email and password don\'t match an active staff account.";')
# AI features hide themselves when no AI key is configured (same behaviour as the offline build).
js = rep(js, 'const can = p => { const r = S.session && PERMS[S.session.role] || []; return r.includes(p); };',
 'const can = p => { if (p === "ai" && window.__STANDALONE) return false; const r = S.session && PERMS[S.session.role] || []; return r.includes(p); };')
# After sign-in on an empty database, offer to load the fictional facility.
js = rep(js, '  if (!S.session) return loginView();',
 '  if (!S.session) return loginView();\n  if (S.loaded.res && !Object.keys(S.res).length && !S.locked) return `<div class="loading" style="max-width:560px;margin:10vh auto;text-align:left;display:grid;gap:14px"><div class="brand-mark" style="width:48px;height:48px;font-size:1.4rem">F</div><h1>Load the demo facility</h1><p class="muted">You\'re signed in, but this database has no residents yet. Load Gemstone Gardens: four halls and 100 residents. Every person and record is fictional.</p><div>${S.session.role === "DON" ? `<button class="btn pri" data-act="loaddemo">Load the demo facility</button> ` : ""}<button class="btn" data-act="signout">Sign out</button></div><p class="faint small">${S.session.role === "DON" ? "Takes about a minute. Keep this page open while it loads." : "Only the Director of Nursing account can load the demo facility. Sign in as don@facet.demo to load it."}</p></div>`;', 2 if js.count('  if (!S.session) return loginView();') == 2 else 1)
js = js.replace("Not connected to the facility database. Reopen the page while signed in to claude.ai.", "Not connected to the facility database. Check your connection and reload the page.")
js = js.replace("Your access to save records was removed. Reopen the page from claude.ai.", "Your role doesn't have permission to save that, or your session ended. If it keeps happening, sign in again.")
js = js.replace("Downloading isn't available in this view. Open the page in claude.ai to save files.", "Downloading isn't available in this browser.")

wr("public/facet/app.css", css); wr("public/facet/app.js", js); wr("public/facet/seed.json", seed); wr("lib/app-markup.ts", "export const APP_MARKUP = " + json.dumps(markup) + ";\n")

# ---------------- website (editorial design supplied by the owner) ----------------
site = rd("legacy/site.source.html")
scss = "\n".join(re.findall(r"<style>(.*?)</style>", site, re.S))
body = site[site.index("<body>") + 6: site.rindex("<script>")].strip()
sjs = site[site.rindex("<script>") + 8: site.rindex("</script>")]
def srep(t, a, b):
    assert t.count(a) == 1, (t.count(a), a[:80]); return t.replace(a, b)
body = srep(body, '<a class="btn" href="https://facet-care.vercel.app/app">Open existing Facet workspace ↗</a><p class="notice">The existing application is separate from this prototype.</p>', '<a class="btn" href="/app">Open the live demo</a><p class="notice">Sign in with any demo account. Every resident is fictional.</p>')
body = srep(body, '<div class="links"><a href="#platform">Platform</a>', '<div class="links"><a href="/app">Sign in</a><a href="#platform">Platform</a>')
body = srep(body, "<p>Prepare your inquiry. This prototype does not send information to a server.</p>", "<p>Tell us about your facility and we'll be in touch to set a time. Please don't include resident information.</p>")
body = srep(body, '<button type="submit">Prepare inquiry file</button>', '<button type="submit" id="demoSubmit">Request my demo</button>')
body = srep(body, "© 2026 Facet Care · Website concept · No real patient data", "© 2026 Facet Care · Demonstration product · No real patient data")
a = sjs.index("document.querySelector('#demoForm').addEventListener")
sjs = sjs[:a] + """document.querySelector('#demoForm').addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target, data = Object.fromEntries(new FormData(f)), status = document.querySelector('#formStatus'), btn = document.querySelector('#demoSubmit');
  btn.disabled = true; btn.textContent = 'Sending…'; status.textContent = '';
  let saved = false;
  try { if (window.__fcDemoRequest) saved = await window.__fcDemoRequest({ name: data.name, email: data.email, facility: data.org, interests: [data.plan] }); } catch (err) { console.warn(err); }
  btn.disabled = false; btn.textContent = 'Request my demo';
  if (saved) { f.reset(); status.textContent = "Thank you. Your request was received and we'll be in touch."; }
  else status.textContent = "We couldn't send your request just now. Check your connection and try again.";
});
"""
scss = "img{max-width:100%}[hidden]{display:none!important}\n" + scss + "\n.image-tile>h3{padding:0 24px;margin:20px 0 8px}.image-tile>p{padding:0 24px 24px;margin:0}\n"
wr("public/site/site.css", scss); wr("public/site/site.js", sjs); wr("lib/site-markup.ts", "export const SITE_MARKUP = " + json.dumps(body) + ";\n")
