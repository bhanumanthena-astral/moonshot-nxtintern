/* NxtIntern Labs kit: canvas stage, drawing helpers, labelled controls with help, readouts, a live plain-English
   explainer, scroll sync with Back/Next steps, missions (shown in the panel too), interview drill, tooltips and a finish card. */
window.Lab = (() => {
  const $ = (id) => document.getElementById(id);
  const C = { ink: "#1b2440", ink2: "#4b556b", ink3: "#8790a5", rule: "#d3d9e5", paper: "#f6f7fb", fill: "#eef1f7", fill2: "#dfe4ee", steel: "#c4ccda", white: "#ffffff",
    blue: "#3478e5", ochre: "#d48f0a", red: "#e8553e", grey: "#7d869a", green: "#12936f", glass: "rgba(141,188,242,.22)", blueT: "rgba(52,120,229,.14)", redT: "rgba(232,85,62,.13)", ochreT: "rgba(212,143,10,.15)", greenT: "rgba(18,147,111,.14)", accent: "#0f8a7e" };
  // "mono" labels on the canvas use Inter too, so the machine reads like the rest of the page; code blocks keep a real monospace.
  const F = { sans: '"Inter",system-ui,sans-serif', mono: '"Inter",system-ui,sans-serif', code: '"JetBrains Mono",ui-monospace,Menlo,monospace', serif: '"Bricolage Grotesque","Inter",system-ui,sans-serif' };
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const phone = () => matchMedia("(max-width: 960px)").matches;
  let seed = 11;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const reseed = (s) => { seed = s; };
  const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sandboxed: progress lives for this visit */ } } };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

  /* ---------- stage ---------- */
  const stages = [];
  function stage(canvas, draw) {
    const ctx = canvas.getContext("2d");
    const s = { canvas, ctx, W: 0, H: 0, draw };
    const size = () => { const r = canvas.getBoundingClientRect(); const d = Math.min(devicePixelRatio || 1, 2); s.W = r.width; s.H = r.height; canvas.width = Math.round(r.width * d); canvas.height = Math.round(r.height * d); ctx.setTransform(d, 0, 0, d, 0, 0); };
    new ResizeObserver(size).observe(canvas); size();
    s.point = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    stages.push(s);
    return s;
  }
  let last = performance.now(), T = 0, lastVis = 0;
  const conditional = [];
  function visible() { for (const [el, f] of conditional) { let on = true; try { on = !!f(); } catch { /* keep shown */ } if (el.hidden === on) el.hidden = !on; } }
  const tickers = [];
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; T += dt;
    if (!document.hidden) {
      tickers.forEach((f) => f(dt, T));
      stages.forEach((s) => { if (s.W) { s.ctx.clearRect(0, 0, s.W, s.H); s.draw(s.ctx, s.W, s.H, dt, T); } });
      checkGoals(); flushExplain(now); if (now - lastVis > 250) { lastVis = now; visible(); }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  const tick = (f) => tickers.push(f);

  /* ---------- drawing ---------- */
  const D = {
    path(c, pts) { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); },
    rr(c, x, y, w, h, r = 6) { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); },
    box(c, x, y, w, h, o = {}) {
      D.rr(c, x, y, w, h, o.r ?? 6);
      if (o.fill !== null) { c.fillStyle = o.fill ?? C.white; c.fill(); }
      if (o.stroke !== null) { c.setLineDash(o.dash || []); c.lineWidth = o.lw ?? 1.4; c.strokeStyle = o.stroke ?? C.ink; c.stroke(); c.setLineDash([]); }
    },
    line(c, pts, o = {}) { D.path(c, pts); c.setLineDash(o.dash || []); c.lineWidth = o.lw ?? 1.4; c.strokeStyle = o.stroke ?? C.ink; c.lineCap = "round"; c.lineJoin = "round"; c.stroke(); c.setLineDash([]); },
    circ(c, x, y, r, o = {}) { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, Math.PI * 2); if (o.fill !== null) { c.fillStyle = o.fill ?? C.white; c.fill(); } if (o.stroke !== null) { c.setLineDash(o.dash || []); c.lineWidth = o.lw ?? 1.4; c.strokeStyle = o.stroke ?? C.ink; c.stroke(); c.setLineDash([]); } },
    text(c, s, x, y, o = {}) {
      c.font = `${o.italic ? "italic " : ""}${o.weight ?? 500} ${o.size ?? 12}px ${F[o.font ?? "sans"]}`;
      c.fillStyle = o.color ?? C.ink; c.textAlign = o.align ?? "left"; c.textBaseline = o.base ?? "middle";
      if (o.bg) { const w = c.measureText(s).width, h = (o.size ?? 12) + 6, x0 = o.align === "center" ? x - w / 2 : o.align === "right" ? x - w : x; c.fillStyle = o.bg; D.rr(c, x0 - 4, y - h / 2, w + 8, h, 5); c.fill(); c.fillStyle = o.color ?? C.ink; }
      c.fillText(s, x, y);
    },
    arrow(c, x1, y1, x2, y2, o = {}) {
      D.line(c, [[x1, y1], [x2, y2]], o);
      const a = Math.atan2(y2 - y1, x2 - x1), h = o.head ?? 7;
      D.path(c, [[x2 - h * Math.cos(a - 0.45), y2 - h * Math.sin(a - 0.45)], [x2, y2], [x2 - h * Math.cos(a + 0.45), y2 - h * Math.sin(a + 0.45)]]);
      c.lineWidth = o.lw ?? 1.4; c.strokeStyle = o.stroke ?? C.ink; c.stroke();
    },
    /** Callout: numbered dot, label and an elbow leader to (ax, ay). */
    balloon(c, n, label, ax, ay, lx, ly, side = "right") {
      const left = side === "left";
      c.font = `600 11.5px ${F.sans}`; const w = c.measureText(label).width;
      if (left && lx - 24 - w < 6) lx = 30 + w; if (!left && lx + 24 + w > c.canvas.clientWidth - 6) lx = c.canvas.clientWidth - 30 - w;
      D.line(c, [[ax, ay], [lx + (left ? 8 : -8), ly], [lx, ly]], { stroke: "rgba(27,36,64,.55)", lw: 1 });
      D.circ(c, ax, ay, 2.6, { fill: C.accent, stroke: null });
      D.circ(c, lx + (left ? -10 : 10), ly, 9.5, { fill: C.accent, stroke: null });
      D.text(c, String(n), lx + (left ? -10 : 10), ly + 0.5, { size: 10, weight: 700, align: "center", color: "#fff" });
      D.text(c, label, lx + (left ? -24 : 24), ly, { size: 11.5, weight: 600, align: left ? "right" : "left", bg: "rgba(255,255,255,.92)" });
    },
    /** Dial gauge, value 0..1 swept over 240 degrees. red: where the red arc starts (0..1). */
    gauge(c, x, y, r, v, o = {}) {
      const a0 = (-210 * Math.PI) / 180, a1 = (30 * Math.PI) / 180, at = (f) => a0 + (a1 - a0) * clamp(f);
      c.save(); c.shadowColor = "rgba(27,36,64,.18)"; c.shadowBlur = 10; c.shadowOffsetY = 3; D.circ(c, x, y, r + 6, { fill: "#fff", stroke: null }); c.restore();
      D.circ(c, x, y, r + 6, { fill: null, stroke: C.rule, lw: 1 });
      c.beginPath(); c.arc(x, y, r - 2, a0, a1); c.lineWidth = 4; c.strokeStyle = C.fill2; c.lineCap = "round"; c.stroke();
      c.beginPath(); c.arc(x, y, r - 2, a0, at(v)); c.lineWidth = 4; c.strokeStyle = o.red != null && v >= o.red ? C.red : C.accent; c.stroke(); c.lineCap = "butt";
      if (o.red != null) { const a = at(o.red); D.line(c, [[x + Math.cos(a) * (r - 8), y + Math.sin(a) * (r - 8)], [x + Math.cos(a) * (r + 3), y + Math.sin(a) * (r + 3)]], { stroke: C.red, lw: 2 }); }
      const a = at(v);
      D.line(c, [[x - Math.cos(a) * 5, y - Math.sin(a) * 5], [x + Math.cos(a) * (r - 9), y + Math.sin(a) * (r - 9)]], { stroke: C.ink, lw: 2 });
      D.circ(c, x, y, 3.5, { fill: C.ink, stroke: null });
      if (o.value && r >= 26) D.text(c, o.value, x, y + r * 0.52, { size: 12, weight: 700, align: "center" });
      if (o.label) D.text(c, o.label, x, y + r + 17, { size: 10, weight: 600, align: "center", color: C.ink2 });
    },
    hatch(c, x, y, w, h, gap = 7, color = "rgba(27,36,64,.22)") {
      c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.lineWidth = 1; c.strokeStyle = color;
      for (let k = -h; k < w; k += gap) { c.beginPath(); c.moveTo(x + k, y + h); c.lineTo(x + k + h, y); c.stroke(); }
      c.restore();
    },
    pipe(c, pts, o = {}) {
      const w = o.w ?? 10;
      D.line(c, pts, { stroke: C.ink, lw: w + 2.6 }); D.line(c, pts, { stroke: o.fill ?? "#e8f0fb", lw: w });
      if (o.flow) { c.lineDashOffset = -(o.t ?? 0) * (o.speed ?? 40); D.path(c, pts); c.setLineDash([5, 9]); c.lineWidth = Math.max(2, w * 0.35); c.strokeStyle = o.flow; c.lineCap = "round"; c.stroke(); c.setLineDash([]); c.lineDashOffset = 0; }
    },
    along(pts, f) {
      const seg = []; let total = 0;
      for (let k = 1; k < pts.length; k++) { const l = Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); seg.push(l); total += l; }
      let d = clamp(f) * total;
      for (let k = 0; k < seg.length; k++) { if (d <= seg[k] || k === seg.length - 1) { const t = seg[k] ? d / seg[k] : 0; return [lerp(pts[k][0], pts[k + 1][0], t), lerp(pts[k][1], pts[k + 1][1], t)]; } d -= seg[k]; }
      return pts[pts.length - 1];
    },
    gear(c, x, y, r, teeth, angle, o = {}) {
      c.save(); c.translate(x, y); c.rotate(angle); c.beginPath();
      for (let k = 0; k <= teeth * 4; k++) { const a = (k / (teeth * 4)) * Math.PI * 2, rr = k % 4 < 2 ? r : r - (o.depth ?? 4); k ? c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : c.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      c.closePath(); c.fillStyle = o.fill ?? C.fill2; c.fill(); c.lineWidth = 1.3; c.strokeStyle = C.ink; c.stroke();
      D.circ(c, 0, 0, r * 0.28, { fill: "#fff" }); D.line(c, [[0, -r * 0.28], [0, -r + 6]], { stroke: C.accent, lw: 1.8 });
      c.restore();
    },
    lamp(c, x, y, r, on, color = C.red) { if (on) { c.globalAlpha = 0.2; D.circ(c, x, y, r * 2.4, { fill: color, stroke: null }); c.globalAlpha = 1; } D.circ(c, x, y, r, { fill: on ? color : C.fill2, lw: 1.2 }); },
  };

  /* ---------- panel ---------- */
  let steps = [], active = null, stepHandler = null, jumpUntil = 0, defaultExplain = "", pending = null, shown = "", lastFlush = 0;
  function now(num, name, text) {
    const i = active && steps.includes(active) ? steps.indexOf(active) + 1 : Math.min(num, steps.length || num);
    $("pnum").textContent = `Step ${i} of ${steps.length || "?"}`; $("pname").textContent = name;
    defaultExplain = text || ""; pending = defaultExplain;
  }
  /** Live plain-English description of what the machine is doing. Call it every frame; it repaints only when the text changes. */
  function explain(html) { pending = html || defaultExplain; }
  function flushExplain(t) { if (pending === null || pending === shown || t - lastFlush < 280) return; lastFlush = t; shown = pending; const e = $("explainText"); if (e) e.innerHTML = shown; }
  const qmark = (help) => (help ? ` <i class="q" tabindex="0" role="button" aria-label="What is this?" data-tip="${esc(help)}">?</i>` : "");
  function controls(spec) {
    const box = $("ctrls"), acts = $("acts"); box.textContent = ""; if (acts) acts.textContent = "";
    const api = {};
    for (const s of spec) {
      let el;
      if (s.type === "range") {
        el = document.createElement("label"); el.className = "ctl";
        el.innerHTML = `<span class="lab">${esc(s.label)}${qmark(s.help)}</span><input type="range" min="${s.min}" max="${s.max}" step="${s.step ?? 1}" value="${s.value}" aria-label="${esc(s.label)}"><output></output>`;
        const inp = el.querySelector("input"), out = el.querySelector("output");
        const upd = (fire) => { const v = +inp.value; out.textContent = s.fmt ? s.fmt(v) : String(v); inp.style.setProperty("--fill", `${((v - s.min) / (s.max - s.min)) * 100}%`); if (fire) s.on?.(v); };
        inp.addEventListener("input", () => upd(true)); upd(false);
        api[s.id] = { get: () => +inp.value, set: (v, fire = true) => { inp.value = v; upd(fire); } };
      } else if (s.type === "seg") {
        el = document.createElement("div"); el.className = "ctl segw";
        el.innerHTML = `<span class="lab">${esc(s.label)}${qmark(s.help)}</span>`;
        const seg = document.createElement("div"); seg.className = "seg"; seg.setAttribute("role", "group"); seg.setAttribute("aria-label", s.label); el.appendChild(seg);
        let cur = s.value;
        const paint = () => seg.querySelectorAll("button").forEach((b) => { const on = b.dataset.v === String(cur); b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); });
        s.options.forEach(([v, l]) => { const b = document.createElement("button"); b.type = "button"; b.dataset.v = String(v); b.textContent = l; b.onclick = () => { cur = typeof s.value === "number" ? +v : v; paint(); s.on?.(cur); }; seg.appendChild(b); });
        paint();
        api[s.id] = { get: () => cur, set: (v, fire = true) => { cur = v; paint(); if (fire) s.on?.(v); } };
      } else if (s.type === "button") {
        el = document.createElement("button"); el.type = "button"; el.className = "btn" + (s.primary ? " primary" : ""); el.textContent = s.label; el.onclick = () => s.on?.();
        if (s.help) el.dataset.tip = s.help;
        api[s.id] = { el };
        if (s.show) conditional.push([el, s.show]);
        (acts || box).appendChild(el); continue;
      } else if (s.type === "text") {
        el = document.createElement("label"); el.className = "ctl textw"; el.innerHTML = `<span class="lab">${esc(s.label)}${qmark(s.help)}</span><input type="text" value="${esc(s.value ?? "")}" aria-label="${esc(s.label)}" spellcheck="false" autocomplete="off" placeholder="${esc(s.placeholder ?? "")}">`;
        const inp = el.querySelector("input"); inp.addEventListener("keydown", (e) => { if (e.key === "Enter") s.on?.(inp.value); });
        api[s.id] = { get: () => inp.value, set: (v) => { inp.value = v; } };
      }
      if (s.show) conditional.push([el, s.show]);
      box.appendChild(el);
    }
    return api;
  }
  function readouts(spec) {
    const box = $("ro"); box.textContent = ""; box.style.setProperty("--n", spec.length);
    const els = {};
    spec.forEach(([k, label, help]) => { const d = document.createElement("div"); d.innerHTML = `<dt>${esc(label)}${qmark(help)}</dt><dd></dd>`; box.appendChild(d); els[k] = d.querySelector("dd"); });
    return (k, text, cls = "") => { const e = els[k]; if (!e) return; if (e.textContent !== text) e.textContent = text; if (e.className !== cls) e.className = cls; };
  }
  let toastT = 0, lastStatus = "";
  function status(msg) { if (msg === lastStatus) return; lastStatus = msg; const e = $("status"); if (e) e.textContent = msg; }
  function toast(msg, win = false) { const t = $("toast"); if (!t) return; t.textContent = msg; t.classList.toggle("win", win); t.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), win ? 3400 : 2600); }
  function confetti() {
    const b = document.querySelector(".bench"); if (!b || reduce) return;
    const cols = [C.accent, C.blue, C.ochre, C.red, C.green];
    for (let k = 0; k < 22; k++) { const s = document.createElement("i"); s.className = "confetti"; s.style.background = cols[k % cols.length]; s.style.setProperty("--x", `${(Math.random() - 0.5) * 360}px`); s.style.setProperty("--y", `${-80 - Math.random() * 200}px`); s.style.setProperty("--r", `${(Math.random() - 0.5) * 720}deg`); b.appendChild(s); setTimeout(() => s.remove(), 1400); }
  }

  /* ---------- steps, scroll sync, Back / Next ---------- */
  function setActive(sec) {
    active = sec;
    document.querySelectorAll(".ch.active").forEach((s) => s !== sec && s.classList.remove("active"));
    sec?.classList.add("active");
    document.querySelectorAll(".toc a").forEach((a) => { const on = a.hash === `#${sec?.id}`; a.classList.toggle("on", on); if (on) a.classList.add("seen"); });
    const nx = $("next"); if (nx) { const n = nextOf(sec); nx.textContent = n ? (steps.includes(n) ? "Next step →" : `${n.dataset.label || "Next"} →`) : "Top ↑"; }
  }
  const sections = () => [...document.querySelectorAll(".prose .ch")];
  function nextOf(sec) { const all = sections(); const i = all.indexOf(sec); return all[i + 1] || null; }
  function prevOf(sec) { const all = sections(); const i = all.indexOf(sec); return i > 0 ? all[i - 1] : null; }
  function go(sec) {
    if (!sec) { window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }); return; }
    setActive(sec); jumpUntil = performance.now() + 1100;
    if (sec.dataset.step && stepHandler && ($("follow")?.checked ?? true)) stepHandler(sec.dataset.step, sec);
    sec.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }
  function follow(handler) {
    stepHandler = handler;
    const box = $("follow");
    const io = new IntersectionObserver((es) => {
      for (const e of es) {
        if (!e.isIntersecting || e.target === active || performance.now() < jumpUntil) continue;
        setActive(e.target);
        if (box && !box.checked) continue;
        if (e.target.dataset.step) handler(e.target.dataset.step, e.target);
      }
    }, { rootMargin: phone() ? "-58% 0px -34% 0px" : "-42% 0px -52% 0px" });
    sections().forEach((s) => io.observe(s));
    document.querySelectorAll("[data-do]").forEach((b) => b.addEventListener("click", () => {
      const sec = b.closest(".ch"); if (sec && sec !== active) setActive(sec);
      handler(b.dataset.do, b, true);
      const n = sec?.querySelector("details.notice"); if (n) setTimeout(() => { n.open = true; }, 900);
    }));
  }

  /* ---------- missions ---------- */
  let goals = [], goalKey = "";
  function experiments(key, spec) {
    goalKey = `lab-goals-${key}`;
    const done = store.get(goalKey, {});
    goals = spec.map((g, i) => ({ ...g, i, done: !!done[g.id] }));
    const ol = $("exp"); ol.textContent = "";
    goals.forEach((g) => {
      const li = document.createElement("li"); g.el = li;
      li.innerHTML = `<span class="tick" aria-hidden="true"></span><span><span class="what"></span><span class="hint"></span></span><span class="state"></span>`;
      li.querySelector(".what").textContent = g.text; li.querySelector(".hint").textContent = g.hint ? `How: ${g.hint}` : "";
      ol.appendChild(li);
    });
    paintGoals();
  }
  function paintGoals() {
    const nextG = goals.find((g) => !g.done), n = goals.filter((g) => g.done).length;
    goals.forEach((g) => { g.el.classList.toggle("done", g.done); g.el.classList.toggle("next", g === nextG); g.el.querySelector(".tick").textContent = g.done ? "✓" : String(g.i + 1); g.el.querySelector(".state").textContent = g.done ? "Done" : g === nextG ? "Up next" : "To do"; });
    const p = $("expProg"); if (p) p.innerHTML = `<span>${n} of ${goals.length} missions done</span><span class="bar" style="--p:${(n / Math.max(1, goals.length)) * 100}%"><i></i></span>`;
    const m = $("mission");
    if (m) {
      const dots = goals.map((g) => `<i class="${g.done ? "done" : ""}"></i>`).join("");
      m.classList.toggle("all", !nextG);
      m.innerHTML = `<span class="mdots">${dots}</span><span class="mtext">${nextG ? `<b>Mission ${nextG.i + 1}:</b> ${esc(nextG.text)}` : "<b>All missions done.</b> Try the interview drill next."}</span>`;
      if (nextG?.hint) m.dataset.tip = `How: ${nextG.hint}`; else delete m.dataset.tip;
    }
    finishCard();
  }
  function checkGoals() {
    let changed = false;
    for (const g of goals) {
      if (g.done || !g.test) continue;
      let ok = false; try { ok = g.test(); } catch { ok = false; }
      if (!ok) continue;
      g.done = true; changed = true;
      const all = store.get(goalKey, {}); all[g.id] = 1; store.set(goalKey, all);
      toast(`Mission ${g.i + 1} complete: ${g.text}`, true); confetti();
    }
    if (changed) paintGoals();
  }

  /* ---------- interview drill ---------- */
  let drillGot = 0, drillN = 0;
  function drill(items) {
    const box = $("drill"); box.textContent = ""; drillN = items.length;
    const upd = () => { const p = $("drillProg"); if (p) p.innerHTML = `<span>${drillGot} of ${items.length} answered well</span><span class="bar" style="--p:${(drillGot / items.length) * 100}%"><i></i></span>`; finishCard(); };
    items.forEach(([q, a], i) => {
      const card = document.createElement("div"); card.className = "card";
      card.innerHTML = `<div class="qnum">Question ${i + 1}</div><div class="qq"></div><div class="a"></div><div class="acts"><button type="button" class="btn show-a">Show a good answer</button><button type="button" class="btn primary got" hidden>I had that</button><span class="say">Say your answer out loud first.</span></div>`;
      card.querySelector(".qq").textContent = q; card.querySelector(".a").textContent = a;
      const sa = card.querySelector(".show-a"), g = card.querySelector(".got"), say = card.querySelector(".say");
      sa.onclick = () => { const o = card.classList.toggle("open"); sa.textContent = o ? "Hide the answer" : "Show a good answer"; g.hidden = !o || card.classList.contains("got"); say.hidden = o; };
      g.onclick = () => { card.classList.add("got"); g.hidden = true; drillGot++; upd(); };
      box.appendChild(card);
    });
    upd();
  }

  /* ---------- tooltips ---------- */
  function tooltips() {
    const tip = document.createElement("div"); tip.className = "tip"; tip.setAttribute("role", "tooltip"); document.body.appendChild(tip);
    let owner = null;
    const show = (el) => { owner = el; tip.innerHTML = esc(el.dataset.tip); tip.classList.add("on"); const r = el.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight; let x = r.left + r.width / 2 - w / 2; x = clamp(x, 8, innerWidth - w - 8); let y = r.top - h - 8; if (y < 8) y = r.bottom + 8; tip.style.left = `${x}px`; tip.style.top = `${y}px`; };
    const hide = () => { owner = null; tip.classList.remove("on"); };
    document.querySelectorAll("dfn[data-tip]").forEach((d) => { d.tabIndex = 0; });
    const find = (e) => e.target.closest?.("[data-tip]");
    document.addEventListener("mouseover", (e) => { const el = find(e); if (el && el !== owner) show(el); else if (!el && owner) hide(); });
    document.addEventListener("focusin", (e) => { const el = find(e); if (el) show(el); });
    document.addEventListener("focusout", hide);
    document.addEventListener("click", (e) => { const el = find(e); if (el && el.matches("dfn,.q")) { if (owner === el) hide(); else show(el); } else if (!el) hide(); });
    addEventListener("scroll", hide, { passive: true });
  }

  /* ---------- page decoration ---------- */
  const PLAY = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>';
  function finishCard() {
    const f = $("finishScore"); if (!f) return;
    f.innerHTML = `<span>${goals.filter((g) => g.done).length} of ${goals.length} missions</span><span>${drillGot} of ${drillN} drill answers</span>`;
  }
  function decorate() {
    const prose = document.querySelector(".prose"); if (!prose) return;
    steps = [...prose.querySelectorAll(".ch[data-step]")];
    sections().forEach((sec, i) => {
      const k = sec.querySelector(".kicker");
      const label = k ? k.textContent.trim() : `Part ${i + 1}`;
      if (!sec.id) sec.id = sec.querySelector("#exp") ? "missions" : sec.querySelector("#drill") ? "drill-sec" : sec.querySelector(".cheat") ? "cheat-sec" : sec.dataset.step ? `step-${sec.dataset.step}` : `part-${i + 1}`;
      sec.dataset.label = sec.id === "missions" ? "Missions" : sec.id === "drill-sec" ? "Interview drill" : sec.id === "cheat-sec" ? "Cheat sheet" : label;
      if (k) { const n = steps.indexOf(sec); k.innerHTML = `${n >= 0 ? `<span class="stepno">Step ${n + 1}</span>` : ""}<span class="topic">${k.innerHTML}</span>`; }
      sec.querySelectorAll(".row").forEach((row) => { if (!row.querySelector("[data-do]") || row.parentElement.classList.contains("try")) return; const t = document.createElement("div"); t.className = "try"; t.innerHTML = `<div class="try-h">${PLAY}Try it on the machine <span>${phone() ? "(at the top)" : "(on the right)"}</span></div>`; row.replaceWith(t); t.appendChild(row); });
      sec.querySelectorAll("div.notice").forEach((n) => { const d = document.createElement("details"); d.className = "notice"; d.innerHTML = `<summary>${esc(n.dataset.title || "What should I notice?")}</summary><div class="nb"></div>`; d.querySelector(".nb").innerHTML = n.innerHTML; n.replaceWith(d); });
    });
    const toc = $("toc");
    if (toc) toc.innerHTML = sections().filter((s) => s.dataset.step || s.dataset.toc || ["missions", "drill-sec", "cheat-sec"].includes(s.id)).map((s) => { const n = steps.indexOf(s); return `<a href="#${s.id}"><i>${n >= 0 ? n + 1 : s.dataset.toc ? esc(s.dataset.toc) : s.id === "missions" ? "★" : s.id === "drill-sec" ? "?" : "≡"}</i>${esc(s.dataset.label)}</a>`; }).join("");
    toc?.addEventListener("click", (e) => { const a = e.target.closest("a"); if (!a) return; e.preventDefault(); go(document.querySelector(a.hash)); });
    const fin = document.createElement("section"); fin.className = "ch finish"; fin.id = "finish"; fin.dataset.label = "Finish";
    fin.innerHTML = `<h2>You've reached the end of the lab</h2><p>Go back to any step, finish the missions you skipped, or try the drill again tomorrow. Spaced practice sticks.</p><div class="score" id="finishScore"></div><button type="button" class="btn" id="toTop">Back to step 1</button>`;
    prose.querySelector("footer.end")?.before(fin);
    $("toTop").onclick = () => go(steps[0]);
    finishCard();
    $("next")?.addEventListener("click", () => go(nextOf(active) ?? (active ? null : steps[1])));
    $("prev")?.addEventListener("click", () => go(prevOf(active) ?? steps[0]));
    $("mission")?.addEventListener("click", () => go($("missions")));
    $("ctlToggle")?.addEventListener("click", () => { const r = document.querySelector(".rig"); const o = r.classList.toggle("ctl-open"); $("ctlToggle").textContent = o ? "Done" : "Controls"; });
    C.accent = getComputedStyle(document.body).getPropertyValue("--accent").trim() || C.accent;
    const rig = document.querySelector(".rig"), panel = document.querySelector(".panel");
    if (rig && panel) new ResizeObserver(() => rig.style.setProperty("--ph", `${panel.offsetHeight}px`)).observe(panel);
    if (!active && steps[0]) setActive(steps[0]);
    tooltips();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", decorate); else decorate();
  document.addEventListener("DOMContentLoaded", () => { if (!steps.length) return; const p = $("pnum"); if (p && /\?/.test(p.textContent)) p.textContent = `Step ${Math.max(1, steps.indexOf(active) + 1)} of ${steps.length}`; });

  return { C, F, D, $, clamp, lerp, ease, rnd, reseed, reduce, stage, tick, now, explain, controls, readouts, toast, status, follow, experiments, drill, store };
})();
