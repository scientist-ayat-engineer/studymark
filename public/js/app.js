(() => {
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const IC = { chart: '<path d="M3 3v18h18"/><path d="M7 15l4-5 3 3 5-7"/>', target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-4 3-6 7-6s7 2 7 6"/><circle cx="17" cy="9" r="2.5"/>', spark: '<path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z"/>',
  home: '<path d="M3 11l9-8 9 8v9H3z"/>' };
const ic = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
// Demo formula for this preview; the real platform serves a trained model from FastAPI.
const MODEL = { b: 4.3, h: 3.24, a: .18, s: 1.3, p: .297 }; // defaults; replaced by the trained model from /api/model
const pred = (f) => Math.round(Math.min(100, Math.max(0, MODEL.b + MODEL.h * f.h + MODEL.a * f.a + MODEL.s * Math.min(f.s, 8) + MODEL.p * f.p)) * 10) / 10;
const API = { on: false, token: null };
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} }, del: (k) => { try { localStorage.removeItem(k); } catch {} } };
async function api(path, o = {}) {
  const r = await fetch("/api" + path, { method: o.method || "GET", headers: { "Content-Type": "application/json", ...(API.token ? { Authorization: "Bearer " + API.token } : {}) }, body: o.body ? JSON.stringify(o.body) : undefined });
  if (!r.ok) { let m = "Something went wrong"; try { const j = await r.json(); m = typeof j.detail === "string" ? j.detail : "Please check the values you entered"; } catch {} throw new Error(m); }
  return r.status === 204 ? null : r.json();
}
const fmtDate = (iso) => new Date(iso + "T00:00:00").toLocaleDateString("en", { month: "short", day: "2-digit" });
const mapPred = (x) => ({ id: x.id, h: x.hours, a: x.attendance, s: x.sleep, p: x.previous, d: fmtDate(x.date) });
async function loadAll() {
  if (!API.on || !S.user) return;
  const [hist, goals, week] = await Promise.all([api("/predictions"), api("/goals"), api("/week")]);
  S.hist = hist.map(mapPred); S.goals = goals.map((g) => ({ id: g.id, t: g.title, d: g.done })); S.week = week.hours;
  if (S.user.role === "teacher") S.cls = (await api("/admin/students")).map((x) => ({ n: x.name, h: x.hours, a: x.attendance, s: x.sleep, p: x.previous }));
}
async function finishLogin(r) { API.token = r.token; store.set("sm_token", r.token); S.user = { name: r.user.name, role: r.user.role }; await loadAll(); if (location.hash === "#/dashboard") route(); else location.hash = "#/dashboard"; }
async function doAuth(form) {
  const su = S.tab === "signup", em = $("#em").value, pw = $("#pw").value, role = form.role.value, nm = $("#nm") ? $("#nm").value : "";
  if (!API.on) { S.user = { name: nm || em.split("@")[0], role }; location.hash = "#/dashboard"; return; }
  try { await finishLogin(await api(su ? "/auth/signup" : "/auth/login", { method: "POST", body: su ? { name: nm, email: em, password: pw, role } : { email: em, password: pw } })); } catch (err) { toast(err.message); }
}
async function demoLogin() { try { await finishLogin(await api("/auth/login", { method: "POST", body: { email: "student@demo.com", password: "demo1234" } })); } catch (err) { toast(err.message); } }
async function saveHist() {
  if (!API.on) { S.hist.push({ ...S.P, d: new Date().toLocaleDateString("en", { month: "short", day: "2-digit" }) }); toast("Prediction saved to your history"); return; }
  try { S.hist.push(mapPred(await api("/predictions", { method: "POST", body: { hours: S.P.h, attendance: S.P.a, sleep: S.P.s, previous: S.P.p } }))); toast("Prediction saved to your history"); } catch (err) { toast(err.message); }
}
async function boot() {
  try {
    await api("/health"); API.on = true;
    const m = await api("/model"); Object.assign(MODEL, { b: m.intercept, h: m.coefficients.hours, a: m.coefficients.attendance, s: m.coefficients.sleep, p: m.coefficients.previous });
    const t = store.get("sm_token");
    if (t) { API.token = t; try { const me = await api("/auth/me"); S.user = { name: me.name, role: me.role }; await loadAll(); } catch { API.token = null; store.del("sm_token"); } }
  } catch { API.on = false; }
  route();
}
const grade = (m) => (m >= 80 ? ["A", "Excellent", "good"] : m >= 70 ? ["B", "Good", "good"] : m >= 60 ? ["C", "Fair", "warn"] : m >= 50 ? ["D", "Needs work", "warn"] : ["F", "At risk", "bad"]);
const S = { target: 75, lang: "en", theme: "dark", user: null, tab: "login", P: { h: 5, a: 80, s: 7, p: 60 }, onlyRisk: false,
  hist: [[3,70,6,55,"Oct 20"],[3.5,72,6.5,55,"Oct 27"],[4,75,7,58,"Nov 03"],[4.5,78,7,60,"Nov 10"],[5,80,7,60,"Nov 17"],[5.5,84,7.5,62,"Nov 24"]].map(([h,a,s,p,d]) => ({ h, a, s, p, d })),
  goals: [{ t: "Finish the regression chapter", d: true }, { t: "Solve 20 practice questions", d: false }, { t: "Revise formulas before Friday", d: false }],
  week: [2, 3, 1, 4, 2, 0, 3],
  cls: [["Ayesha K.",6,92,7.5,74],["Bilal R.",2,58,5,48],["Hira S.",4,81,7,66],["Usman T.",5,76,6.5,61],["Sana M.",7,95,8,82],["Daniyal A.",1.5,52,5.5,45],["Mahnoor F.",4.5,88,7,70],["Zain H.",3,64,6,52]].map(([n,h,a,s,p]) => ({ n, h, a, s, p })) };
const toast = (m) => { const t = $("#toast"); t.textContent = m; t.classList.add("on"); setTimeout(() => t.classList.remove("on"), 2000); };

function lineChart(vals, labels) {
  const W = 620, H = 250, l = 36, b = 28, x = (i) => l + i * ((W - l - 12) / Math.max(vals.length - 1, 1)), y = (v) => H - b - (v / 100) * (H - b - 12);
  let g = "";[0, 25, 50, 75, 100].forEach((v) => g += `<line x1="${l}" x2="${W-8}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${l-8}" y="${y(v)+4}" text-anchor="end" font-size="11" fill="var(--muted)">${v}</text>`);
  const pts = vals.map((v, i) => `${x(i)},${y(v)}`).join(" ");
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto" role="img" aria-label="Predicted marks over time">${g}
  <polygon points="${x(0)},${y(0)} ${pts} ${x(vals.length-1)},${y(0)}" fill="rgba(255,77,141,.16)"/><polyline points="${pts}" fill="none" stroke="var(--blue)" stroke-width="3" stroke-linejoin="round"/>
  ${vals.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="5" fill="#fff" stroke="var(--blue)" stroke-width="3"/><text x="${x(i)}" y="${H-8}" text-anchor="middle" font-size="11" fill="var(--muted)">${labels[i]}</text>`).join("")}</svg>`;
}

const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
function landing() {
  const title = (S.lang === "ur" ? "اپنے نمبروں کی منزل امتحان سے پہلے جانیے۔" : "Know where your marks are headed, before the exam.").split(" ").map((w, i) => `<span class="w" style="--d:${200 + i * 85}ms">${w}</span>`).join(" ");
  const feats = [["chart", "Prediction dashboard", "Every prediction on a timeline, so the trend is obvious.", "linear-gradient(135deg,#FF9A3D,#FF4D8D)"], ["target", "Study planner", "Set goals, tick them off and plan your week in hours.", "linear-gradient(135deg,#2EE6A6,#1B9CFF)"], ["spark", "Smart advice", "Find the one factor that would lift your marks the most.", "linear-gradient(135deg,#FF4D8D,#7B3FF2)"], ["users", "Teacher panel", "A class overview that flags students who need help early.", "linear-gradient(135deg,#FFB84D,#FF6B6B)"]];
  const chips = ["Study hours", "Attendance", "Sleep", "Previous marks", "Instant prediction", "Goal tracking", "Class insights", "Grade A to F"];
  const mq = [...chips, ...chips].map((c) => `<span>${c}</span>`).join("");
  return `<div id="spot"></div>
  <div class="nav2" id="nav2"><a class="brand" href="#/"><span class="logo">${ic("spark")}</span>StudyMark</a><nav><button class="lk" data-scroll="feat">Features</button><button class="lk" data-scroll="how">How it works</button><button class="lk" data-scroll="teach">Teachers</button>${tools()}<a class="btn ghost sm" href="#/login">Log in</a><a class="btn sm" href="#/login" data-signup>Get started</a></nav></div>
  <section class="h-hero"><h1 class="h-title">${title}</h1>
    <p class="h-sub">StudyMark predicts your result from study hours, attendance, sleep and past marks, then turns it into a plan you can follow.</p>
    <div class="cta"><a class="btn" href="#/login" data-signup>Create free account</a><a class="btn ghost" href="#/login" data-demo>Try the demo</a></div>
    <div class="stage"><canvas id="h3" aria-hidden="true"></canvas><div class="orb-fb" id="fb"></div>
      <div class="live-wrap"><div class="card live" data-tilt><div class="muted">Move the slider: hours studied per day</div>
        <div style="display:flex;justify-content:space-between;align-items:baseline;margin-top:6px"><div class="big" id="lm">66</div><span class="badge" id="lg">C</span></div>
        <div class="bar" style="margin:12px 0"><i id="lb" style="width:66%"></i></div><input id="ls" type="range" min="0" max="12" step=".5" value="5" aria-label="Hours studied per day"><div class="muted" id="lh">5 hours a day, 80% attendance, 7 hours sleep</div></div></div></div></section>
  <div class="marq" aria-hidden="true"><div>${mq}</div></div>
  <section class="sec" id="feat"><h2 class="rv">Everything a student needs.<br>Everything a teacher wants.</h2><p class="lead rv">One platform for predicting, planning and tracking progress.</p>
    <div class="feats">${feats.map(([i, t, p, c], k) => `<div class="rv" style="--d:${k * 90}ms"><div class="card feat" data-tilt><div class="ic" style="background:${c}">${ic(i)}</div><h3>${t}</h3><p>${p}</p></div></div>`).join("")}</div></section>
  <section class="sec" id="how"><h2 class="rv">Three steps to a clearer result.</h2><p class="lead rv">No setup. Enter your numbers and go.</p>
    <div class="steps">${[["Enter your numbers", "Study hours, attendance, sleep and your previous marks."], ["Get your prediction", "See the predicted mark, grade and what drives it."], ["Plan and improve", "Turn the advice into goals and a weekly study plan."]].map(([t, p], k) => `<div class="rv" style="--d:${k * 120}ms"><div class="card step" data-tilt><div class="n">${k + 1}</div><h3>${t}</h3><p>${p}</p></div></div>`).join("")}</div></section>
  <section class="sec" id="teach"><div class="split"><div class="rv"><h3>Support starts weeks before results.</h3><p>The teacher panel lists every student with a predicted mark and a risk level, so you know who to help first.</p><a class="btn" href="#/login" data-signup>Open the teacher panel</a></div>
    <div class="rv" style="--d:140ms"><div class="card" data-tilt>${[["Sana M.", 82, "On track", "good"], ["Hira S.", 66, "On track", "good"], ["Usman T.", 61, "Watch", "warn"], ["Bilal R.", 48, "At risk", "bad"]].map(([n, m, s, c]) => `<div class="mrow"><b>${n}</b><div class="bar"><i style="width:${m}%"></i></div><span class="badge b-${c}">${s}</span></div>`).join("")}</div></div></div></section>
  <section class="cta2 rv"><h2>Start predicting today.</h2><p>Create a free account and see where your marks are headed.</p><a class="btn" href="#/login" data-signup>Get started</a></section>
  <footer class="f">Built by Anushay Ayat · FastAPI, scikit-learn, Docker, Vercel</footer>`;
}

function init3D() {
  const cv = $("#h3"); if (!cv) return;
  if (!window.THREE) { $("#fb").style.display = "block"; cv.style.display = "none"; return; }
  const T = THREE, r = new T.WebGLRenderer({ canvas: cv, alpha: true, antialias: true });
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  const sc = new T.Scene(), cam = new T.PerspectiveCamera(45, 1, .1, 100); cam.position.z = 6.2;
  const U = { uT: { value: 0 }, uL: { value: .66 } }, g = new T.Group(); sc.add(g);
  const orb = new T.Mesh(new T.SphereGeometry(1.4, 96, 96), new T.ShaderMaterial({ uniforms: U, transparent: true,
    vertexShader: "varying vec3 vN;varying vec3 vP;void main(){vN=normalize(normalMatrix*normal);vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: "varying vec3 vN;varying vec3 vP;uniform float uT;uniform float uL;void main(){float f=pow(1.-max(dot(vN,vec3(0.,0.,1.)),0.),2.2);float s=sin(vP.x*2.2+uT)+sin(vP.y*2.6-uT*1.3)+sin(vP.z*2.4+uT*.8);vec3 a=vec3(1.,.6,.24),b=vec3(1.,.3,.55),c=vec3(.48,.25,.95);vec3 col=mix(mix(a,b,.5+.5*sin(s)),c,.5+.5*sin(s*1.7+uT*.5));col=col*(.6+.5*uL)+f*vec3(1.,.6,.9)*1.1;gl_FragColor=vec4(col,.94);}" }));
  g.add(orb);
  const ring = (rad, col, rx) => { const m = new T.Mesh(new T.TorusGeometry(rad, .014, 16, 220), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: .75 })); m.rotation.x = rx; g.add(m); return m; };
  const r1 = ring(2.2, 0xFF9A3D, 1.1), r2 = ring(2.7, 0xFF4D8D, .5);
  const N = 520, pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { const rad = 2.8 + Math.random() * 2.4, a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1); pos[i * 3] = rad * Math.sin(b) * Math.cos(a); pos[i * 3 + 1] = rad * Math.sin(b) * Math.sin(a) * .7; pos[i * 3 + 2] = rad * Math.cos(b); }
  const pg = new T.BufferGeometry(); pg.setAttribute("position", new T.BufferAttribute(pos, 3));
  const pts = new T.Points(pg, new T.PointsMaterial({ size: .035, color: 0xFFC2E0, transparent: true, opacity: .85 })); sc.add(pts);
  const mouse = { x: 0, y: 0 }; addEventListener("pointermove", (e) => { mouse.x = e.clientX / innerWidth - .5; mouse.y = e.clientY / innerHeight - .5; });
  const size = () => { const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  size(); addEventListener("resize", size);
  let lvl = .66, t0 = performance.now(); window.__lvl = (v) => { window.__tl = v; }; window.__tl = .66;
  (function loop() {
    if (!document.body.contains(cv)) { r.dispose(); return; }
    requestAnimationFrame(loop);
    const t = reduce ? 0 : (performance.now() - t0) / 1000; U.uT.value = t; lvl += (window.__tl - lvl) * .06; U.uL.value = lvl;
    orb.scale.setScalar(.78 + lvl * .42);
    g.rotation.y += (mouse.x * 1.3 - g.rotation.y) * .05; g.rotation.x += (mouse.y * .9 - g.rotation.x) * .05;
    r1.rotation.z = t * .3; r2.rotation.y = t * .22; pts.rotation.y = t * .05 + scrollY * .0007;
    r.render(sc, cam);
  })();
}

function initLanding() {
  init3D();
  const s = $("#ls"); if (s) { const f = () => window.__lvl && window.__lvl(pred({ h: +s.value, a: 80, s: 7, p: 60 }) / 100); s.addEventListener("input", f); f(); }
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: .12 });
  document.querySelectorAll(".rv").forEach((n) => io.observe(n));
}
addEventListener("scroll", () => { const n = $("#nav2"); if (n) n.classList.toggle("sc", scrollY > 30); }, { passive: true });
addEventListener("pointermove", (e) => { const sp = $("#spot"); if (sp) sp.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; });
document.addEventListener("click", (e) => { const b = e.target.closest("[data-scroll]"); if (b) { const el = document.getElementById(b.dataset.scroll); if (el) el.scrollIntoView({ behavior: reduce ? "auto" : "smooth" }); } });
document.addEventListener("pointermove", (e) => {
  const c = e.target.closest && e.target.closest("[data-tilt]"); if (!c || reduce) return;
  const b = c.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
  c.style.transform = `perspective(900px) rotateX(${(.5 - y) * 10}deg) rotateY(${(x - .5) * 12}deg)`; c.style.setProperty("--mx", x * 100 + "%"); c.style.setProperty("--my", y * 100 + "%");
});
document.addEventListener("pointerout", (e) => { const c = e.target.closest && e.target.closest("[data-tilt]"); if (c && !c.contains(e.relatedTarget)) c.style.transform = ""; });

function login() {
  const su = S.tab === "signup";
  return `<div class="nav2" style="position:static"><a class="brand" href="#/"><span class="logo">${ic("spark")}</span>StudyMark</a><nav>${tools()}</nav></div>
  <div class="auth"><div class="card"><h2 style="margin-bottom:14px">${su ? "Create your account" : "Welcome back"}</h2>
  <div class="tabs" role="tablist"><button class="${su ? "" : "on"}" data-tab="login">Log in</button><button class="${su ? "on" : ""}" data-tab="signup">Sign up</button></div>
  <form id="af">${su ? `<label class="f" for="nm">Full name</label><input class="in" id="nm" required placeholder="Anushay Ayat">` : ""}
  <label class="f" for="em">Email</label><input class="in" id="em" type="email" required placeholder="you@school.edu">
  <label class="f" for="pw">Password</label><input class="in" id="pw" type="password" required minlength="6" placeholder="At least 6 characters">
  <div class="roles" style="margin:14px 0"><label><input type="radio" name="role" value="student" checked>Student</label><label><input type="radio" name="role" value="teacher">Teacher</label></div>
  <button class="btn" style="width:100%">${su ? "Create account" : "Log in"}</button></form>
  <p class="muted" style="text-align:center;margin:14px 0 0">Demo only: any email and password works.</p></div></div>`;
}

function shell(on, inner) {
  const u = S.user, nav = [["dashboard", "Dashboard", "chart"], ["predict", "Predict", "spark"], ["planner", "Planner", "target"]];
  if (u.role === "teacher") nav.push(["admin", "Teacher panel", "users"]);
  return `<div class="app"><aside><a class="brand" href="#/"><span class="logo">${ic("spark")}</span>StudyMark</a>
  ${nav.map(([k, t, i]) => `<a class="nv ${on === k ? "on" : ""}" href="#/${k}">${ic(i)}${t}</a>`).join("")}
  ${tools()}<div class="me"><span class="av">${esc(u.name[0].toUpperCase())}</span><div>${esc(u.name)}<small>${u.role === "teacher" ? "Teacher" : "Student"}</small></div><button id="lo">Log out</button></div></aside><main class="main">${inner}</main></div>`;
}

function trendChart(vals, labels, target) {
  const W = 700, H = 300, l = 38, r = 14, t = 16, b = 30, x = (i) => l + i * ((W - l - r) / Math.max(vals.length - 1, 1)), y = (v) => H - b - (v / 100) * (H - b - t);
  const pts = vals.map((v, i) => [x(i), y(v)]); let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], mx = (x0 + x1) / 2; d += `C${mx} ${y0} ${mx} ${y1} ${x1} ${y1}`; }
  const grid = [0, 25, 50, 75, 100].map((v) => `<line x1="${l}" x2="${W - r}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${l - 8}" y="${y(v) + 4}" text-anchor="end" font-size="11" fill="var(--muted)">${v}</text>`).join("");
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto" role="img" aria-label="Predicted marks over time"><defs><linearGradient id="tg" x1="0" x2="1"><stop offset="0" stop-color="#FF9A3D"/><stop offset=".6" stop-color="#FF4D8D"/><stop offset="1" stop-color="#7B3FF2"/></linearGradient><linearGradient id="ta" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF4D8D" stop-opacity=".35"/><stop offset="1" stop-color="#FF4D8D" stop-opacity="0"/></linearGradient></defs>${grid}
  <line x1="${l}" x2="${W - r}" y1="${y(target)}" y2="${y(target)}" stroke="var(--teal)" stroke-dasharray="6 6" stroke-width="1.6"/><text x="${W - r}" y="${y(target) - 8}" text-anchor="end" font-size="12" fill="var(--teal)" font-weight="700">Target ${target}</text>
  <path d="${d} L${pts[pts.length - 1][0]} ${y(0)} L${pts[0][0]} ${y(0)}Z" fill="url(#ta)"/><path class="dline" pathLength="1" d="${d}" fill="none" stroke="url(#tg)" stroke-width="4" stroke-linecap="round"/>
  ${pts.map(([px, py], i) => `<circle class="dot2" cx="${px}" cy="${py}" r="6" data-tip="${labels[i]} · ${vals[i]} marks"/><text x="${px}" y="${H - 8}" text-anchor="middle" font-size="11" fill="var(--muted)">${labels[i]}</text>`).join("")}</svg>`;
}
function dashboard() {
  if (!S.hist.length) return shell("dashboard", `<div class="dhead"><div><h1>Hello, ${esc(S.user.name.split(" ")[0])}</h1><p class="muted" style="margin:4px 0 0">Your dashboard fills up as you make predictions.</p></div></div><div class="card" style="text-align:center;padding:56px 24px"><h2 style="margin-bottom:8px">Make your first prediction</h2><p class="muted" style="margin:0 auto 20px;max-width:44ch">Enter your study hours, attendance, sleep and previous marks to see where your marks are headed.</p><a class="btn" href="#/predict">Start predicting</a></div>`);
  const H = S.hist, ms = H.map(pred), n = ms.length, last = ms[n - 1], prev = n > 1 ? ms[n - 2] : last, d = Math.round((last - prev) * 10) / 10,
    avg = Math.round(ms.reduce((a, b) => a + b, 0) / n * 10) / 10, best = Math.max(...ms), g = grade(last), done = S.goals.filter((x) => x.d).length, wk = S.week.reduce((a, b) => a + b, 0),
    L = H[n - 1], pts = parts(L), tot = pts.reduce((a, p) => a + p[1], 0), cols = ["#FF9A3D", "#FF4D8D", "#7B3FF2", "#2EE6A6"], lever = gains(L).slice().sort((a, b) => b[1] - a[1])[0],
    gap = Math.round((S.target - last) * 10) / 10, streak = (() => { let c = 0; for (let i = n - 1; i > 0 && ms[i] > ms[i - 1]; i--) c++; return c; })(),
    first = esc(S.user.name.split(" ")[0]), C = 339.29, days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    delta = d === 0 ? `<span class="badge b-warn">Steady</span>` : `<span class="badge b-${d > 0 ? "good" : "bad"}">${d > 0 ? "▲" : "▼"} ${Math.abs(d)}</span>`;
  const ins = [[d >= 0 ? "good" : "bad", d === 0 ? "Your prediction is steady." : `${d > 0 ? "Up" : "Down"} ${Math.abs(d)} marks since ${H[Math.max(n - 2, 0)].d}.`, "chart"],
    ["warn", `Biggest lever: ${lever[0]} adds about ${lever[1].toFixed(1)} marks.`, "spark"], [gap <= 0 ? "good" : "warn", gap <= 0 ? `You have reached your target of ${S.target}.` : `${gap} marks to reach your target of ${S.target}.`, "target"]];
  if (streak >= 2) ins.push(["good", `${streak} predictions in a row have improved.`, "chart"]);
  const kpi = (t, v, dec, unit, sub, extra) => `<div class="card kpi" data-tilt><span class="muted">${t}</span><div class="kv"><b data-count="${v}" data-dec="${dec}">0</b><small>${unit}</small></div><div class="kx">${extra}</div><span class="muted ks">${sub}</span></div>`;
  return shell("dashboard", `<div class="dhead"><div><h1>Hello, ${first}</h1><p class="muted" style="margin:4px 0 0">${new Date().toLocaleDateString("en", { weekday: "long", month: "long", day: "numeric" })}</p></div><div class="dact"><a class="btn sm" href="#/predict">New prediction</a><a class="btn ghost sm" href="#/planner">Open planner</a></div></div>
  <div class="dg"><div class="card s4 stand" data-tilt><div class="muted">Where you stand</div><div class="ringw"><svg viewBox="0 0 140 140" aria-hidden="true"><defs><linearGradient id="dgr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FF9A3D"/><stop offset=".55" stop-color="#FF4D8D"/><stop offset="1" stop-color="#7B3FF2"/></linearGradient></defs><circle cx="70" cy="70" r="54" fill="none" stroke="var(--line)" stroke-width="12"/><circle class="ring2" cx="70" cy="70" r="54" fill="none" stroke="url(#dgr)" stroke-width="12" stroke-linecap="round" stroke-dasharray="${C}" style="stroke-dashoffset:${C}" data-off="${(C * (1 - last / 100)).toFixed(1)}" transform="rotate(-90 70 70)"/></svg><div class="rc"><b data-count="${last}" data-dec="1">0</b><span class="muted">out of 100</span></div></div>
      <div class="sline"><span class="badge b-${g[2]}">${g[0]} · ${g[1]}</span>${delta}</div><div class="bar" style="margin:14px 0 6px"><i style="width:${Math.min(100, last / S.target * 100)}%"></i></div><span class="muted">${gap <= 0 ? "Target reached" : gap + " marks to your target of " + S.target}</span></div>
    <div class="s8 kgrid">${kpi("Average prediction", avg, 1, "/100", `${n} predictions`, spark(ms, 100))}${kpi("Best prediction", best, 1, "/100", "Your personal high", spark(ms.map((v) => Math.min(v, best)), 100))}
      ${kpi("Goals completed", done, 0, `/${S.goals.length}`, "Keep ticking them off", `<div class="bar"><i style="width:${S.goals.length ? done / S.goals.length * 100 : 0}%"></i></div>`)}${kpi("Study this week", wk, 0, "h", "Weekly plan of 20 h", `<div class="bar"><i style="width:${Math.min(100, wk / 20 * 100)}%"></i></div>`)}</div></div>
  <div class="dg"><div class="card s8"><div class="ch"><h3>Prediction history</h3><span class="muted">Hover a dot for details</span></div>${trendChart(ms, H.map((x) => x.d), S.target)}</div>
    <div class="card s4"><h3>What drives your marks</h3><p class="muted" style="margin:4px 0 14px">Share of the latest prediction</p><div class="stack">${pts.map((p, i) => `<i style="--w:${(p[1] / tot * 100).toFixed(1)}%;background:${cols[i]}"></i>`).join("")}</div>
      <div style="margin-top:16px">${pts.map((p, i) => `<div class="leg"><span><i style="background:${cols[i]}"></i>${p[0]}</span><b>${(p[1] / tot * 100).toFixed(0)}%</b></div>`).join("")}</div></div></div>
  <div class="dg"><div class="card s4"><div class="ch"><h3>Study this week</h3><b>${wk} h</b></div><div class="hist h7">${S.week.map((h, i) => `<div><span>${h}</span><i style="height:${h / 8 * 100}%"></i><em>${days[i]}</em></div>`).join("")}</div></div>
    <div class="card s4"><div class="ch"><h3>Your goals</h3><a class="muted" href="#/planner">Open planner</a></div>${S.goals.slice(0, 4).map((x) => `<div class="gl ${x.d ? "d" : ""}"><span class="ck">${x.d ? "✓" : ""}</span>${esc(x.t)}</div>`).join("") || '<p class="muted">No goals yet.</p>'}</div>
    <div class="card s4"><h3 style="margin-bottom:8px">Insights</h3>${ins.map(([c, t, i]) => `<div class="ins"><span class="ic2 b-${c}">${ic(i)}</span><p>${t}</p></div>`).join("")}</div></div>
  <div class="card"><div class="ch"><h3>Recent predictions</h3><a class="btn ghost sm" href="#/predict">New prediction</a></div><div class="scroll"><table><tr><th>Date</th><th>Hours</th><th>Attendance</th><th>Sleep</th><th>Prev. marks</th><th>Predicted</th><th>Grade</th></tr>
  ${H.slice(-5).reverse().map((x) => { const m = pred(x), q = grade(m); return `<tr><td>${x.d}</td><td>${x.h}</td><td>${x.a}%</td><td>${x.s} h</td><td>${x.p}</td><td style="min-width:150px"><div style="display:flex;gap:10px;align-items:center"><b style="width:38px">${m}</b><div class="bar" style="flex:1"><i style="width:${m}%"></i></div></div></td><td><span class="badge b-${q[2]}">${q[0]}</span></td></tr>`; }).join("")}</table></div></div>`);
}
function countUps() {
  document.querySelectorAll(".ring2").forEach((r) => setTimeout(() => { r.style.strokeDashoffset = r.dataset.off; }, 150));
  document.querySelectorAll(".stack i").forEach((i) => setTimeout(() => { i.style.width = i.style.getPropertyValue("--w"); }, 200));
  document.querySelectorAll("[data-count]").forEach((el) => {
    const to = +el.dataset.count, dec = +(el.dataset.dec || 0); if (reduce) { el.textContent = to.toFixed(dec); return; }
    const t0 = performance.now(); (function f(now) { const k = Math.min((now - t0) / 1100, 1); el.textContent = (to * (1 - Math.pow(1 - k, 3))).toFixed(dec); if (k < 1) requestAnimationFrame(f); })(t0);
  });
}
function tipInit() {
  if ($("#tip2")) return; const t = document.createElement("div"); t.id = "tip2"; t.className = "tip2"; document.body.append(t);
  document.addEventListener("pointermove", (e) => { const el = e.target.closest && e.target.closest("[data-tip]"); t.style.opacity = el ? 1 : 0; if (el) { t.textContent = el.dataset.tip; t.style.left = e.clientX + 14 + "px"; t.style.top = e.clientY + 14 + "px"; } });
}

const FIELDS = [["h", "Study hours per day", 0, 12, .5, " h"], ["a", "Attendance", 0, 100, 1, "%"], ["s", "Sleep per night", 3, 10, .5, " h"], ["p", "Previous exam marks", 0, 100, 1, ""]];
function predictView() {
  return shell("predict", `<h1>Predict your marks</h1><p class="muted">Adjust the four factors and see the prediction update.</p>
  <div class="two"><div class="card"><h3>Your inputs</h3>${FIELDS.map(([k, t, mn, mx, st, u]) => `<div class="sl"><div><label for="f-${k}">${t}</label><span id="v-${k}">${S.P[k]}${u}</span></div><input id="f-${k}" data-f="${k}" type="range" min="${mn}" max="${mx}" step="${st}" value="${S.P[k]}"></div>`).join("")}</div>
  <div class="card"><div class="muted">Predicted marks</div><div style="display:flex;justify-content:space-between;align-items:baseline"><span id="pm" style="font-size:4rem;font-weight:800;letter-spacing:-.05em">–</span><span class="badge" id="pg"></span></div>
  <div class="bar" style="margin:10px 0 18px"><i id="pb"></i></div><div id="ct"></div><div class="tip" id="tp"></div><div style="margin-top:16px;display:flex;gap:10px;flex-wrap:wrap"><button class="btn sm" id="sv">Save to history</button><button class="btn ghost sm" id="rp">Report and share card</button></div></div></div><div class="card" id="wi"></div>`);
}
function updatePredict() {
  const P = S.P, m = pred(P), g = grade(m);
  FIELDS.forEach(([k, , , , , u]) => { const e = $("#v-" + k); if (e) e.textContent = P[k] + u; });
  $("#pm").textContent = m; $("#pb").style.width = m + "%"; $("#pg").className = "badge b-" + g[2]; $("#pg").textContent = g[0] + " · " + g[1];
  const parts = [["Study hours", MODEL.h * P.h], ["Attendance", MODEL.a * P.a], ["Sleep", MODEL.s * Math.min(P.s, 8)], ["Previous marks", MODEL.p * P.p]], mx = Math.max(...parts.map((x) => x[1]), 1);
  $("#ct").innerHTML = parts.map(([n, v]) => `<div class="contrib"><span>${n}</span><div class="bar"><i style="width:${v / mx * 100}%"></i></div><b>+${v.toFixed(1)}</b></div>`).join("");
  const room = [["study hours", P.h / 8], ["attendance", P.a / 100], ["sleep", Math.min(P.s, 8) / 8], ["previous marks", P.p / 100]].sort((a, b) => a[1] - b[1])[0];
  $("#tp").innerHTML = room[1] >= .95 ? "<b>Strong across the board.</b> Keep this routine going." : `<b>Biggest room to grow: ${room[0]}.</b> Raising it is the quickest way to add marks.`; renderWhatIf();
}

function planner() {
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], tot = S.week.reduce((a, b) => a + b, 0), pct = Math.min(100, tot / 20 * 100), done = S.goals.filter((g) => g.d).length;
  return shell("planner", `<h1>Study planner</h1><p class="muted">Plan your hours and keep your goals in one place.</p>
  <div class="two"><div class="card"><h3>Goals <span class="muted" style="font-weight:500">· ${done} of ${S.goals.length} done</span></h3>
  <div class="bar" style="margin:12px 0"><i style="width:${S.goals.length ? done / S.goals.length * 100 : 0}%"></i></div>
  ${S.goals.map((g, i) => `<div class="goal ${g.d ? "done" : ""}"><input type="checkbox" data-g="${i}" ${g.d ? "checked" : ""} aria-label="Mark done"><span>${esc(g.t)}</span><button data-x="${i}" aria-label="Delete goal">✕</button></div>`).join("")}
  <form id="gf" style="display:flex;gap:10px;margin-top:16px"><input class="in" id="gt" placeholder="Add a new goal" required><button class="btn">Add</button></form></div>
  <div class="card"><h3>This week <span class="muted" style="font-weight:500">· ${tot} of 20 h</span></h3><div class="bar" style="margin:12px 0"><i style="width:${pct}%"></i></div>
  <p class="muted" style="margin:0">Tap a day to add an hour. It resets after 8.</p>
  <div class="week">${S.week.map((h, i) => `<button data-d="${i}" aria-label="${days[i]}: ${h} hours"><span>${h}h</span><i style="height:${h / 8 * 100}%"></i>${days[i]}</button>`).join("")}</div></div></div>`);
}

function admin() {
  const rows = S.cls.map((x) => ({ ...x, m: pred(x) })), risk = rows.filter((r) => r.m < 50).length, avg = (rows.reduce((a, r) => a + r.m, 0) / rows.length).toFixed(1), att = Math.round(rows.reduce((a, r) => a + r.a, 0) / rows.length);
  const show = S.onlyRisk ? rows.filter((r) => r.m < 65) : rows;
  return shell("admin", `<h1>Teacher panel</h1><p class="muted">Class 10-B · predictions from each student’s latest inputs.</p>
  <div class="grid4"><div class="card stat"><b>${rows.length}</b><span>Students</span></div><div class="card stat"><b>${avg}</b><span>Class average (predicted)</span></div><div class="card stat"><b style="color:var(--rose)">${risk}</b><span>At risk (below 50)</span></div><div class="card stat"><b>${att}%</b><span>Average attendance</span></div></div>
  <div class="card"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><h3>Students</h3><button class="btn ghost sm" id="rf">${S.onlyRisk ? "Show everyone" : "Show at risk and watch list"}</button></div>
  <div class="scroll"><table><tr><th>Student</th><th>Hours</th><th>Attendance</th><th>Sleep</th><th>Prev.</th><th>Predicted</th><th>Status</th></tr>
  ${show.map((r) => { const s = r.m < 50 ? ["bad", "At risk"] : r.m < 65 ? ["warn", "Watch"] : ["good", "On track"]; return `<tr><td><b>${r.n}</b></td><td>${r.h}</td><td>${r.a}%</td><td>${r.s} h</td><td>${r.p}</td><td style="min-width:150px"><div style="display:flex;gap:10px;align-items:center"><b style="width:38px">${r.m}</b><div class="bar" style="flex:1"><i style="width:${r.m}%"></i></div></div></td><td><span class="badge b-${s[0]}">${s[1]}</span></td></tr>`; }).join("")}</table></div></div>${hist(rows)}`);
}

function liveLanding() {
  const s = $("#ls"); if (!s) return;
  const u = () => { const h = +s.value, m = pred({ h, a: 80, s: 7, p: 60 }), g = grade(m); $("#lm").textContent = Math.round(m); $("#lb").style.width = m + "%"; $("#lg").className = "badge b-" + g[2]; $("#lg").textContent = g[0]; $("#lh").textContent = `${h} hours a day, 80% attendance, 7 hours sleep`; };
  s.oninput = u; u();
}

function route() {
  const r = (location.hash.replace("#/", "") || "").split("?")[0], root = $("#root");
  if (["dashboard", "predict", "planner", "admin"].includes(r) && !S.user) return (location.hash = "#/login");
  if (r === "admin" && S.user.role !== "teacher") return (location.hash = "#/dashboard");
  if (r === "login" && S.user) return (location.hash = "#/dashboard");
  root.innerHTML = { "": landing, login, dashboard, predict: predictView, planner, admin }[r in { login: 1, dashboard: 1, predict: 1, planner: 1, admin: 1 } ? r : ""]();
  applyLang(); coachInit(); countUps(); tipInit(); window.scrollTo(0, 0); document.title = "StudyMark – " + (r || "performance platform");
  if (r === "") { liveLanding(); initLanding(); } if (r === "predict") updatePredict();
}
const UR = { "Features": "خصوصیات", "How it works": "یہ کیسے کام کرتا ہے", "Teachers": "اساتذہ", "Log in": "لاگ اِن", "Get started": "شروع کریں", "Create free account": "مفت اکاؤنٹ بنائیں", "Try the demo": "ڈیمو آزمائیں",
  "StudyMark predicts your result from study hours, attendance, sleep and past marks, then turns it into a plan you can follow.": "اسٹڈی مارک مطالعے کے گھنٹوں، حاضری، نیند اور پچھلے نمبروں سے آپ کا نتیجہ بتاتا ہے، اور اسے ایک قابلِ عمل منصوبے میں بدل دیتا ہے۔",
  "Move the slider: hours studied per day": "سلائیڈر ہلائیں: روزانہ مطالعے کے گھنٹے", "Everything a student needs.": "وہ سب کچھ جو طالب علم کو چاہیے۔", "Everything a teacher wants.": "وہ سب کچھ جو استاد چاہتا ہے۔",
  "One platform for predicting, planning and tracking progress.": "پیش گوئی، منصوبہ بندی اور پیش رفت کی نگرانی کے لیے ایک پلیٹ فارم۔", "Three steps to a clearer result.": "واضح نتیجے کے تین قدم۔", "No setup. Enter your numbers and go.": "کوئی سیٹ اپ نہیں۔ اپنے اعدادوشمار درج کریں اور شروع کریں۔",
  "Enter your numbers": "اپنے اعدادوشمار درج کریں", "Get your prediction": "اپنی پیش گوئی حاصل کریں", "Plan and improve": "منصوبہ بنائیں اور بہتر ہوں", "Prediction dashboard": "پیش گوئی ڈیش بورڈ", "Study planner": "اسٹڈی پلانر", "Smart advice": "سمارٹ مشورہ", "Teacher panel": "ٹیچر پینل",
  "Support starts weeks before results.": "مدد نتیجے سے ہفتوں پہلے شروع ہوتی ہے۔", "Open the teacher panel": "ٹیچر پینل کھولیں", "Start predicting today.": "آج ہی پیش گوئی شروع کریں۔", "Create a free account and see where your marks are headed.": "مفت اکاؤنٹ بنائیں اور دیکھیں کہ آپ کے نمبر کس طرف جا رہے ہیں۔",
  "Study hours": "مطالعے کے گھنٹے", "Attendance": "حاضری", "Sleep": "نیند", "Previous marks": "پچھلے نمبر", "Instant prediction": "فوری پیش گوئی", "Goal tracking": "اہداف کی نگرانی", "Class insights": "کلاس کی معلومات", "Grade A to F": "گریڈ A سے F",
  "Welcome back": "خوش آمدید", "Create your account": "اپنا اکاؤنٹ بنائیں", "Sign up": "سائن اپ", "Full name": "پورا نام", "Email": "ای میل", "Password": "پاس ورڈ", "Student": "طالب علم", "Teacher": "استاد", "Create account": "اکاؤنٹ بنائیں", "Demo only: any email and password works.": "صرف ڈیمو: کوئی بھی ای میل اور پاس ورڈ چلے گا۔",
  "Dashboard": "ڈیش بورڈ", "Predict": "پیش گوئی", "Planner": "پلانر", "Log out": "لاگ آؤٹ", "Prediction history": "پیش گوئی کی تاریخ", "All predictions": "تمام پیش گوئیاں", "New prediction": "نئی پیش گوئی", "Latest prediction": "تازہ ترین پیش گوئی", "Average so far": "اب تک کی اوسط", "Goals completed": "مکمل اہداف", "Planned this week": "اس ہفتے کا منصوبہ",
  "Date": "تاریخ", "Hours": "گھنٹے", "Grade": "گریڈ", "Predicted": "متوقع", "Prev. marks": "پچھلے نمبر", "Predict your marks": "اپنے نمبروں کی پیش گوئی کریں", "Your inputs": "آپ کی معلومات", "Study hours per day": "روزانہ مطالعے کے گھنٹے", "Sleep per night": "رات کی نیند", "Previous exam marks": "پچھلے امتحان کے نمبر", "Predicted marks": "متوقع نمبر",
  "Save to history": "ہسٹری میں محفوظ کریں", "Report and share card": "رپورٹ اور شیئر کارڈ", "What if I change something?": "اگر میں کچھ بدلوں تو؟", "Impact of a small boost": "چھوٹی بہتری کا اثر", "Goals": "اہداف", "This week": "یہ ہفتہ", "Add": "شامل کریں",
  "Students": "طلبہ", "Status": "حیثیت", "At risk": "خطرے میں", "Watch": "نگرانی", "On track": "درست راستے پر", "How the class is distributed": "کلاس کی تقسیم", "Excellent": "شاندار", "Good": "اچھا", "Fair": "مناسب", "Needs work": "محنت درکار", "Study coach": "اسٹڈی کوچ", "Send": "بھیجیں" };
Object.assign(UR, { "Where you stand": "آپ کہاں ہیں", "Prediction history": "پیش گوئی کی تاریخ", "What drives your marks": "آپ کے نمبر کس سے بنتے ہیں", "Study this week": "اس ہفتے کی پڑھائی", "Your goals": "آپ کے اہداف", "Open planner": "پلانر کھولیں", "Insights": "نتائج و مشورے", "Recent predictions": "حالیہ پیش گوئیاں", "Average prediction": "اوسط پیش گوئی", "Best prediction": "بہترین پیش گوئی", "Goals completed": "مکمل اہداف" });
const T = (en, ur) => (S.lang === "ur" ? ur : en);
const tools = () => `<span class="tools"><button class="tl" data-lang="${S.lang === "en" ? "ur" : "en"}" aria-label="Language">${S.lang === "en" ? "اردو" : "EN"}</button><button class="tl" data-theme="${S.theme === "dark" ? "light" : "dark"}" aria-label="Toggle theme">${S.theme === "dark" ? "☀" : "☾"}</button></span>`;
function applyLang() {
  const h = document.documentElement; h.lang = S.lang; h.dir = S.lang === "ur" ? "rtl" : "ltr"; h.dataset.theme = S.theme;
  if (S.lang !== "ur" || !$("#root")) return;
  const w = document.createTreeWalker($("#root"), NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) { const k = n.nodeValue.trim(); if (UR[k]) n.nodeValue = n.nodeValue.replace(k, UR[k]); }
}

S.W = { h: 1, a: 5, s: 0 };
const gains = (P) => { const b = pred(P); return [["+1 study hour", pred({ ...P, h: Math.min(12, P.h + 1) }) - b], ["+10% attendance", pred({ ...P, a: Math.min(100, P.a + 10) }) - b], ["+1 hour of sleep", pred({ ...P, s: Math.min(10, P.s + 1) }) - b], ["+10 previous marks", pred({ ...P, p: Math.min(100, P.p + 10) }) - b]]; };
const WF = [["h", "Study hours per day", -3, 4, .5, " h"], ["a", "Attendance", -20, 20, 1, "%"], ["s", "Sleep per night", -2, 2, .5, " h"]];
function renderWhatIf() {
  const box = $("#wi"); if (!box) return; const P = S.P, W = S.W;
  if (!$("#wi-h")) box.innerHTML = `<h3>What if I change something?</h3><p class="muted" style="margin:4px 0 0">Try a change and see the effect on your predicted marks.</p><div class="wgrid"><div>
    ${WF.map(([k, t, mn, mx, st, u]) => `<div class="sl"><div><label for="wi-${k}">${t}</label><span id="wv-${k}"></span></div><input id="wi-${k}" data-w="${k}" type="range" min="${mn}" max="${mx}" step="${st}" value="${W[k]}"></div>`).join("")}</div>
    <div class="wres"><div class="muted">Scenario marks</div><div class="wbig" id="wm"></div><span class="badge" id="wd"></span></div></div><div class="wg" id="wg"></div>`;
  const sc = { h: Math.min(12, Math.max(0, P.h + W.h)), a: Math.min(100, Math.max(0, P.a + W.a)), s: Math.min(10, Math.max(3, P.s + W.s)), p: P.p };
  const m0 = pred(P), m1 = pred(sc), d = Math.round((m1 - m0) * 10) / 10;
  $("#wm").textContent = m1; const wd = $("#wd"); wd.textContent = (d > 0 ? "+" : "") + d + " marks"; wd.className = "badge b-" + (d > 0 ? "good" : d < 0 ? "bad" : "warn");
  WF.forEach(([k, , , , , u]) => { $("#wv-" + k).textContent = (W[k] > 0 ? "+" : "") + W[k] + u; });
  const g = gains(P), mx = Math.max(...g.map((x) => x[1]), .1);
  $("#wg").innerHTML = "<h3 style='margin:20px 0 6px'>Impact of a small boost</h3>" + g.map(([n, v]) => `<div class="contrib"><span>${n}</span><div class="bar"><i style="width:${v / mx * 100}%"></i></div><b>+${v.toFixed(1)}</b></div>`).join("");
  applyLang();
}
function hist(rows) {
  const bins = [["Below 40", 0, 40], ["40–49", 40, 50], ["50–59", 50, 60], ["60–69", 60, 70], ["70–79", 70, 80], ["80+", 80, 101]].map(([l, a, b]) => [l, rows.filter((r) => r.m >= a && r.m < b).length]), mx = Math.max(...bins.map((x) => x[1]), 1);
  return `<div class="card" style="margin-top:18px"><h3>How the class is distributed</h3><div class="hist">${bins.map(([l, c]) => `<div><span>${c}</span><i style="height:${c / mx * 100}%"></i><em>${l}</em></div>`).join("")}</div></div>`;
}
function spark(v, mx) {
  const W = 220, H = 70, x = (i) => 6 + i * ((W - 12) / Math.max(v.length - 1, 1)), y = (n) => H - 6 - (n / mx) * (H - 12);
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto" aria-hidden="true"><polyline points="${v.map((n, i) => `${x(i)},${y(n)}`).join(" ")}" fill="none" stroke="var(--blue)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>${v.map((n, i) => `<circle cx="${x(i)}" cy="${y(n)}" r="3.5" fill="var(--blue)"/>`).join("")}</svg>`;
}
function trends() {
  const H = S.hist, c = [["Study hours", H.map((x) => x.h), 12, " h"], ["Attendance", H.map((x) => x.a), 100, "%"], ["Sleep", H.map((x) => x.s), 10, " h"]];
  return `<div class="grid4" style="grid-template-columns:repeat(auto-fit,minmax(220px,1fr))">${c.map(([t, v, m, u]) => `<div class="card"><div class="muted">${t}</div><b style="font-size:1.6rem">${v[v.length - 1]}${u}</b>${spark(v, m)}</div>`).join("")}</div>`;
}

/* Study coach: rule-based here; the deployed app calls the FastAPI /api/coach endpoint (Groq). */
function coach(q) {
  const P = S.P, m = pred(P), s = q.toLowerCase(), g = gains(P), best = g.slice().sort((a, b) => b[1] - a[1])[0], has = (...w) => w.some((x) => s.includes(x));
  if (has("attend", "حاضر")) return T(`Your attendance is ${P.a}%. Every extra 10% adds about ${g[1][1].toFixed(1)} marks in the model.`, `آپ کی حاضری ${P.a}% ہے۔ ہر 10% اضافے سے ماڈل میں تقریباً ${g[1][1].toFixed(1)} نمبر بڑھتے ہیں۔`);
  if (has("sleep", "نیند")) return T(`You sleep ${P.s} hours. The model counts up to 8 hours, and each extra hour below that adds about ${g[2][1].toFixed(1)} marks.`, `آپ ${P.s} گھنٹے سوتے ہیں۔ ماڈل 8 گھنٹے تک گنتا ہے، اور اس سے کم ہر اضافی گھنٹہ تقریباً ${g[2][1].toFixed(1)} نمبر بڑھاتا ہے۔`);
  if (has("hour", "study", "گھنٹ", "مطالع")) return T(`You study ${P.h} hours a day. One more hour adds about ${g[0][1].toFixed(1)} marks, which is the strongest lever in the model.`, `آپ روزانہ ${P.h} گھنٹے پڑھتے ہیں۔ ایک گھنٹہ زیادہ پڑھنے سے تقریباً ${g[0][1].toFixed(1)} نمبر بڑھتے ہیں۔`);
  if (has("plan", "schedule", "exam", "revise", "منصوب")) return T(`Plan: 1) study ${Math.min(12, P.h + 1)} hours a day, 2) attend every class, 3) sleep ${Math.max(7, P.s)} hours, 4) revise past papers twice a week. Add them as goals in the Planner.`, `منصوبہ: 1) روزانہ ${Math.min(12, P.h + 1)} گھنٹے پڑھیں، 2) ہر کلاس میں حاضر ہوں، 3) ${Math.max(7, P.s)} گھنٹے سوئیں، 4) ہفتے میں دو بار پرانے پرچے دہرائیں۔`);
  if (has("why", "mark", "predict", "score", "نمبر", "کیوں")) return T(`Your predicted mark is ${m}, grade ${grade(m)[0]}. It comes from study hours, attendance, sleep and previous marks. The Predict page shows each one’s share.`, `آپ کے متوقع نمبر ${m} ہیں، گریڈ ${grade(m)[0]}۔ یہ مطالعے کے گھنٹوں، حاضری، نیند اور پچھلے نمبروں سے نکلتے ہیں۔`);
  if (has("hi", "hello", "salam", "سلام")) return T("Hello! Ask me how to raise your marks, or for a study plan.", "سلام! مجھ سے پوچھیں کہ نمبر کیسے بڑھائیں یا اسٹڈی پلان مانگیں۔");
  return T(`Your predicted mark is ${m}. The quickest win is ${best[0]}, worth about ${best[1].toFixed(1)} marks. Ask me about attendance, sleep, study hours or an exam plan.`, `آپ کے متوقع نمبر ${m} ہیں۔ سب سے تیز بہتری ${best[0]} سے ہوگی۔ حاضری، نیند، مطالعے یا امتحان کے منصوبے کے بارے میں پوچھیں۔`);
}
async function askCoach(q) {
  try { const r = await fetch("/api/coach", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question: q, lang: S.lang, features: { hours: S.P.h, attendance: S.P.a, sleep: S.P.s, previous: S.P.p } }) }); if (!r.ok) throw 0; const j = await r.json(); if (!j.reply) throw 0; return j.reply; } catch { return coach(q); }
}
function say(who, txt) { const b = document.createElement("div"); b.className = "msg " + who; b.textContent = txt; $("#cmsgs").append(b); $("#cmsgs").scrollTop = 1e6; return b; }
function coachInit() {
  if ($("#cfab")) return;
  const d = document.createElement("div");
  d.innerHTML = `<button id="cfab" aria-label="Open study coach">${ic("spark")}</button><section id="cpanel" hidden aria-label="Study coach"><header><b>Study coach</b><button id="cx" aria-label="Close">✕</button></header><div id="cmsgs" aria-live="polite"></div><div id="cchips"></div><form id="cf"><input class="in" id="cq" placeholder="Ask about your marks" autocomplete="off" required><button class="btn sm">Send</button></form></section>`;
  document.body.append(...d.children); say("bot", T("Hi! I am your study coach. Ask me how to raise your marks.", "سلام! میں آپ کا اسٹڈی کوچ ہوں۔ پوچھیں کہ نمبر کیسے بڑھائیں۔"));
  $("#cchips").innerHTML = [["How can I raise my marks?", "نمبر کیسے بڑھاؤں؟"], ["Make me a study plan", "مجھے اسٹڈی پلان بنا دیں"], ["Why this prediction?", "یہ پیش گوئی کیوں؟"]].map(([e, u]) => `<button type="button">${T(e, u)}</button>`).join("");
}
async function send(q) { say("me", q); const b = say("bot", "…"); const a = await askCoach(q); setTimeout(() => { b.textContent = a; $("#cmsgs").scrollTop = 1e6; }, reduce ? 0 : 450); }

/* Report + share card */
function parts(P) { return [["Study hours", MODEL.h * P.h], ["Attendance", MODEL.a * P.a], ["Sleep", MODEL.s * Math.min(P.s, 8)], ["Previous marks", MODEL.p * P.p]]; }
function showReport() {
  const P = S.P, m = pred(P), g = grade(m), name = S.user ? S.user.name : "Student", best = gains(P).slice().sort((a, b) => b[1] - a[1])[0];
  const cv = document.createElement("canvas"); cv.width = 900; cv.height = 1100; const x = cv.getContext("2d"), F = "Inter,Segoe UI,sans-serif";
  const bg = x.createLinearGradient(0, 0, 900, 1100); bg.addColorStop(0, "#FF9A3D"); bg.addColorStop(.55, "#FF4D8D"); bg.addColorStop(1, "#7B3FF2"); x.fillStyle = bg; x.fillRect(0, 0, 900, 1100);
  x.fillStyle = "rgba(255,255,255,.14)"; x.beginPath(); x.arc(780, 150, 250, 0, 7); x.fill(); x.beginPath(); x.arc(100, 1010, 210, 0, 7); x.fill();
  x.fillStyle = "#fff"; x.font = `800 40px ${F}`; x.fillText("StudyMark", 70, 110); x.font = `500 34px ${F}`; x.fillText(name, 70, 190, 760);
  x.font = `800 300px ${F}`; x.fillText(String(Math.round(m)), 62, 520); x.font = `600 40px ${F}`; x.fillText("predicted marks out of 100", 74, 590);
  x.fillStyle = "rgba(255,255,255,.95)"; x.beginPath(); x.arc(740, 400, 90, 0, 7); x.fill(); x.fillStyle = "#FF4D8D"; x.font = `800 110px ${F}`; x.textAlign = "center"; x.fillText(g[0], 740, 438); x.textAlign = "left";
  x.fillStyle = "rgba(255,255,255,.2)"; x.beginPath(); (x.roundRect ? x.roundRect(70, 650, 760, 330, 30) : x.rect(70, 650, 760, 330)); x.fill();
  x.fillStyle = "#fff"; [["Study hours per day", P.h + " h"], ["Attendance", P.a + "%"], ["Sleep per night", P.s + " h"], ["Previous marks", String(P.p)]].forEach(([k, v], i) => { x.font = `500 34px ${F}`; x.fillText(k, 110, 725 + i * 75); x.font = `800 36px ${F}`; x.textAlign = "right"; x.fillText(v, 790, 725 + i * 75); x.textAlign = "left"; });
  x.font = `500 28px ${F}`; x.fillText("Predicted with StudyMark", 70, 1050);
  const url = cv.toDataURL("image/png"), md = document.createElement("div"); md.id = "modal"; md.setAttribute("role", "dialog"); md.setAttribute("aria-label", "Report");
  md.innerHTML = `<div class="mb"><button class="mx" id="mc" aria-label="Close">✕</button><div class="mgrid"><div class="rep"><h2>Performance report</h2><p>${esc(name)} · ${new Date().toLocaleDateString("en", { year: "numeric", month: "long", day: "numeric" })}</p>
    <div class="big">${m} <span class="badge b-${g[2]}">${g[0]} · ${g[1]}</span></div><table style="margin:14px 0"><tr><th>Input</th><th>Value</th><th>Marks added</th></tr>${[["Study hours per day", P.h + " h"], ["Attendance", P.a + "%"], ["Sleep per night", P.s + " h"], ["Previous marks", P.p]].map(([k, v], i) => `<tr><td>${k}</td><td>${v}</td><td>+${parts(P)[i][1].toFixed(1)}</td></tr>`).join("")}</table>
    <p><b>Advice:</b> the quickest gain is ${best[0]}, worth about ${best[1].toFixed(1)} marks.</p><p style="font-size:.85rem">Predictions come from a Linear Regression model trained on a small dataset. Treat them as guidance, not a guarantee.</p></div>
    <div class="mcard"><img alt="Share card with your predicted marks" src="${url}"><div class="mact"><button class="btn sm" id="mdl">Download card</button><button class="btn ghost sm" id="mpr">Print or save as PDF</button></div></div></div></div>`;
  document.body.append(md); const close = () => md.remove();
  md.addEventListener("click", (e) => { if (e.target === md || e.target.id === "mc") close(); if (e.target.id === "mpr") print(); if (e.target.id === "mdl") { const a = document.createElement("a"); a.href = url; a.download = "studymark-card.png"; a.click(); toast("Card saved. If nothing downloaded, press and hold the card to save it."); } });
  addEventListener("keydown", function k(e) { if (e.key === "Escape") { close(); removeEventListener("keydown", k); } });
}

document.addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.lang) { S.lang = b.dataset.lang; route(); }
  if (b.dataset.theme) { S.theme = b.dataset.theme; applyLang(); document.querySelectorAll(".tl[data-theme]").forEach((t) => { t.dataset.theme = S.theme === "dark" ? "light" : "dark"; t.textContent = S.theme === "dark" ? "☀" : "☾"; }); }
  if (b.id === "rp") showReport();
  if (b.id === "cfab") { const p = $("#cpanel"); p.hidden = !p.hidden; if (!p.hidden) $("#cq").focus(); }
  if (b.id === "cx") $("#cpanel").hidden = true;
  if (b.closest("#cchips")) send(b.textContent);
});
document.addEventListener("input", (e) => { const k = e.target.dataset.w; if (k) { S.W[k] = +e.target.value; renderWhatIf(); } });
document.addEventListener("submit", (e) => { if (e.target.id === "cf") { const i = $("#cq"), q = i.value.trim(); i.value = ""; if (q) send(q); } });

addEventListener("hashchange", route);

document.addEventListener("click", (e) => {
  const t = e.target.closest("button,a"); if (!t) return;
  if (t.dataset.signup !== undefined) S.tab = "signup";
  if (t.dataset.demo !== undefined) { if (API.on) { e.preventDefault(); demoLogin(); } else S.user = { name: "Demo Student", role: "student" }; }
  if (t.dataset.tab) { S.tab = t.dataset.tab; route(); }
  if (t.id === "lo") { S.user = null; if (API.on) { API.token = null; store.del("sm_token"); } location.hash = "#/"; }
  if (t.id === "sv") saveHist();
  if (t.id === "rf") { S.onlyRisk = !S.onlyRisk; route(); }
  if (t.dataset.x !== undefined) { const [g] = S.goals.splice(+t.dataset.x, 1); route(); if (API.on && g.id) api("/goals/" + g.id, { method: "DELETE" }).catch(() => {}); }
  if (t.dataset.d !== undefined) { const i = +t.dataset.d; S.week[i] = S.week[i] >= 8 ? 0 : S.week[i] + 1; route(); if (API.on) api("/week", { method: "PUT", body: { hours: S.week } }).catch(() => {}); }
});
document.addEventListener("input", (e) => { const k = e.target.dataset.f; if (k) { S.P[k] = +e.target.value; updatePredict(); } });
document.addEventListener("change", (e) => { if (e.target.dataset.g !== undefined) { const g = S.goals[+e.target.dataset.g]; g.d = e.target.checked; route(); if (API.on && g.id) api("/goals/" + g.id, { method: "PATCH", body: { done: g.d } }).catch(() => {}); } });
document.addEventListener("submit", (e) => {
  e.preventDefault();
  if (e.target.id === "af") doAuth(e.target);
  if (e.target.id === "gf") { const g = { t: $("#gt").value, d: false }; S.goals.push(g); route(); if (API.on) api("/goals", { method: "POST", body: { title: g.t } }).then((x) => { g.id = x.id; }).catch((er) => toast(er.message)); }
});
boot();
})();
