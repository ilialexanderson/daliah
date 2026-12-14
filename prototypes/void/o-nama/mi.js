// mi.: the about page. No dependencies.
// The big word on the left is "mi" declined through the seven cases. Dust particles (plain WebGL points)
// gather into each form when its chapter reaches the reading line; once they land, the real letters fade in
// over them. Without WebGL or with reduced motion the word simply changes.
(() => {
  const I18N = {
    bs: { all: "svi radovi", contact: "kontakt", foot: "imate projekat? <em>hajmo na kafu</em>.", other: "EN" },
    en: { all: "all work", contact: "contact", foot: "got a project? <em>let's grab a coffee</em>.", other: "BS" },
  };
  let LANG = "bs";
  try {
    const q = new URLSearchParams(location.search).get("lang");
    if (q === "en" || q === "bs") localStorage.setItem("lang", q);
    LANG = localStorage.getItem("lang") === "en" ? "en" : "bs";
  } catch {}
  const T = I18N[LANG];
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // English: the whole page is written in both languages; the English copy sits in a <template>
  if (LANG === "en") {
    const tpl = $("#en-content");
    if (tpl) {
      document.documentElement.lang = "en";
      document.title = tpl.dataset.title;
      $('meta[name="description"]')?.setAttribute("content", tpl.dataset.desc);
      $("#mi").replaceChildren(tpl.content.cloneNode(true));
    }
  }
  $$("[data-t]").forEach((el) => { if (T[el.dataset.t]) el.textContent = T[el.dataset.t]; });
  $$("[data-t-html]").forEach((el) => { if (T[el.dataset.tHtml]) el.innerHTML = T[el.dataset.tHtml]; });
  const langBtn = $("#lang");
  langBtn.textContent = T.other;
  langBtn.setAttribute("aria-label", LANG === "en" ? "BS, bosanski" : "EN, English");
  langBtn.addEventListener("click", () => {
    try { localStorage.setItem("lang", LANG === "en" ? "bs" : "en"); sessionStorage.setItem("toTop", "1"); } catch {}
    const u = new URL(location.href); u.hash = ""; u.searchParams.delete("lang"); location.href = u.toString();
  });
  try { if (sessionStorage.getItem("toTop")) { sessionStorage.removeItem("toTop"); history.scrollRestoration = "manual"; scrollTo(0, 0); } } catch {}

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const phone = () => innerWidth <= 860;
  const rand = (a, b) => a + Math.random() * (b - a);

  // ---- split lines into words (keeps <em>) ----
  $$("[data-split]").forEach((el) => {
    let i = 0;
    const walk = (node) => {
      for (const ch of [...node.childNodes]) {
        if (ch.nodeType === 3) {
          const frag = document.createDocumentFragment();
          ch.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            const s = document.createElement("span"); s.className = "w"; s.style.setProperty("--d", i++ * 45); s.textContent = part; frag.appendChild(s);
          });
          ch.replaceWith(frag);
        } else if (ch.nodeType === 1) walk(ch);
      }
    };
    walk(el);
  });

  // ---- reveal on arrival ----
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }),
    { rootMargin: "0px 0px -10% 0px" });
  $$(".ch > *, [data-split]").forEach((el) => io.observe(el));

  // ---- chrome: reading bar, the bar hides while scrolling down ----
  const doc = document.documentElement;
  let lastY = scrollY;
  const chrome = () => {
    doc.style.setProperty("--read", (scrollY / Math.max(1, doc.scrollHeight - innerHeight)).toFixed(4));
    if (Math.abs(scrollY - lastY) > 6) { document.body.classList.toggle("bar-hidden", scrollY > lastY && scrollY > 300); lastY = scrollY; }
  };
  addEventListener("scroll", chrome, { passive: true });
  chrome();

  // ---- the word ----
  const wordEl = $("#word"), stage = $(".stage"), chapters = $$(".ch");
  const forms = [...new Set(chapters.map((c) => c.dataset.word))];
  const FONT_W = 500, LS = -0.05;
  const mctx = document.createElement("canvas").getContext("2d");
  const font = (size) => `${FONT_W} ${size}px "Plus Jakarta Sans", system-ui, sans-serif`;
  const advance = (w, size) => { mctx.font = font(size); return [...w].map((c) => mctx.measureText(c).width); };
  const widthOf = (w, size) => advance(w, size).reduce((a, b) => a + b, 0) + LS * size * [...w].length;
  // every form gets its own size: as big as the column allows, so the short "mi." lands huge and "o nama" smaller
  let size = 200;
  const sizes = {};
  const setSize = (w) => { size = sizes[w] || size; stage.style.setProperty("--ws", size + "px"); };
  function fit() {
    const cs = getComputedStyle(stage);
    const availW = stage.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const availH = stage.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    const capH = phone() ? availH * 0.78 : innerHeight * 0.5;
    forms.forEach((w) => { sizes[w] = Math.floor(Math.min((availW * 0.97) / widthOf(w, 100) * 100, capH)); });
    if (current) setSize(current);
  }

  let current = null, hej = false;
  function activeChapter() {
    const line = innerHeight * (phone() ? 0.6 : 0.55);
    let c = chapters[0];
    for (const ch of chapters) { if (ch.getBoundingClientRect().top < line) c = ch; else break; }
    return c;
  }
  function update() {
    const ch = activeChapter();
    hej = ch.classList.contains("ch--hej");
    const w = ch.dataset.word;
    if (w === current) return;
    current = w;
    wordEl.classList.remove("solid");
    setSize(w);
    wordEl.textContent = w;
    if (dust) dust.morph(w);
    else requestAnimationFrame(() => wordEl.classList.add("solid"));
  }

  // ---- dust ----
  let dust = null;
  function makeDust() {
    const canvas = $("#dust");
    const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) return null;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, `
      attribute vec4 a; uniform vec2 uRes; uniform float uDpr; varying float vA;
      void main() {
        gl_Position = vec4(a.x / uRes.x * 2.0 - 1.0, 1.0 - a.y / uRes.y * 2.0, 0.0, 1.0);
        gl_PointSize = a.z * uDpr * 2.2; vA = a.w;
      }`));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, `
      precision mediump float; varying float vA;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float k = smoothstep(1.0, 0.0, d); k *= k;
        vec3 c = mix(vec3(0.79, 0.64, 0.83), vec3(0.98, 0.95, 0.99), k);
        gl_FragColor = vec4(c * k * vA, k * vA);
      }`));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    gl.useProgram(prog);
    const uRes = gl.getUniformLocation(prog, "uRes"), uDpr = gl.getUniformLocation(prog, "uDpr");
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    const loc = gl.getAttribLocation(prog, "a");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);

    const N = phone() ? 5200 : 11000, NW = Math.round(N * 0.78);
    const x = new Float32Array(N), y = new Float32Array(N), vx = new Float32Array(N), vy = new Float32Array(N);
    const tx = new Float32Array(NW), ty = new Float32Array(NW), rel = new Float32Array(NW), kk = new Float32Array(NW);
    const sz = new Float32Array(N), seed = new Float32Array(N), depth = new Float32Array(N);
    const out = new Float32Array(N * 4);
    let W = 0, H = 0, dpr = 1;
    function resize() {
      dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uRes, W, H); gl.uniform1f(uDpr, dpr);
    }
    resize();
    for (let i = 0; i < N; i++) {
      x[i] = rand(0, W); y[i] = rand(0, H); seed[i] = rand(0, 1000); depth[i] = Math.random();
      sz[i] = i < NW ? rand(0.9, 1.9) : 0.6 + depth[i] * 1.8;
      if (i < NW) { kk[i] = rand(0.035, 0.07); rel[i] = 0; }
      else { vx[i] = rand(-0.12, 0.12); vy[i] = rand(-0.1, 0.06); }
    }

    // where each particle lands: points sampled from the word drawn the way CSS draws it
    const cache = new Map();
    function sample(w) {
      const key = w + "@" + size;
      if (cache.has(key)) return cache.get(key);
      const adv = advance(w, size), ls = LS * size, pad = Math.ceil(size * 0.15);
      const width = adv.reduce((a, b) => a + b, 0) + ls * adv.length;
      const cv = document.createElement("canvas");
      cv.width = Math.ceil(width + pad * 2); cv.height = Math.ceil(size + pad * 2);
      const c = cv.getContext("2d", { willReadFrequently: true });
      c.font = font(size);
      const m = c.measureText(w);
      const fa = m.fontBoundingBoxAscent ?? size * 1.0, fd = m.fontBoundingBoxDescent ?? size * 0.26;
      const base = (size - (fa + fd)) / 2 + fa; // a line box of exactly one font size, as with line-height: 1
      c.fillStyle = "#fff"; c.textBaseline = "alphabetic";
      let cx = pad;
      [...w].forEach((ch, i) => { c.fillText(ch, cx, pad + base); cx += adv[i] + ls; });
      const img = c.getImageData(0, 0, cv.width, cv.height).data;
      const step = Math.max(1.6, size / 120), pts = [];
      for (let py = 0; py < cv.height; py += step) for (let px = 0; px < cv.width; px += step) {
        const ix = (Math.round(py) * cv.width + Math.round(px)) * 4 + 3;
        if (img[ix] > 140) pts.push(px - pad + rand(-step, step) * 0.45, py - pad + rand(-step, step) * 0.45);
      }
      const res = new Float32Array(NW * 2), n = pts.length / 2;
      for (let i = 0; i < NW; i++) { const j = n ? (i < n ? i : Math.floor(Math.random() * n)) : 0; res[i * 2] = pts[j * 2] || 0; res[i * 2 + 1] = pts[j * 2 + 1] || 0; }
      // shuffle so a short word does not leave its tail particles in one corner
      for (let i = NW - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [res[i * 2], res[j * 2]] = [res[j * 2], res[i * 2]]; [res[i * 2 + 1], res[j * 2 + 1]] = [res[j * 2 + 1], res[i * 2 + 1]]; }
      cache.set(key, res);
      return res;
    }

    let solidAt = 0, first = true;
    function morph(w) {
      const t = performance.now(), p = sample(w);
      wordEl.classList.remove("solid");
      for (let i = 0; i < NW; i++) {
        tx[i] = p[i * 2]; ty[i] = p[i * 2 + 1];
        if (first) { rel[i] = t + rand(150, 1100); continue; }
        // a burst outwards, then each particle is pulled to its place in the new word, a little after the others
        const a = rand(0, Math.PI * 2), s = rand(2, 10);
        vx[i] += Math.cos(a) * s; vy[i] += Math.sin(a) * s - 1.5;
        rel[i] = t + rand(120, 520);
      }
      solidAt = t + (first ? 2100 : 1350);
      first = false;
    }
    function resample() { cache.clear(); if (current) { const p = sample(current); for (let i = 0; i < NW; i++) { tx[i] = p[i * 2]; ty[i] = p[i * 2 + 1]; } } }

    // pointer: particles step aside around it; on "hej!" they notice you properly
    let mx = -1e4, my = -1e4, touchUntil = 0;
    addEventListener("pointermove", (e) => { mx = e.clientX; my = e.clientY; if (e.pointerType !== "mouse") touchUntil = performance.now() + 500; }, { passive: true });
    addEventListener("pointerdown", (e) => { mx = e.clientX; my = e.clientY; touchUntil = performance.now() + 700; }, { passive: true });
    document.addEventListener("pointerleave", () => { mx = my = -1e4; });

    let lastT = performance.now(), lastScroll = scrollY, glow = 1, wasOn = true;
    function frame(t) {
      const dt = Math.min(2, (t - lastT) / 16.67); lastT = t;
      const ds = scrollY - lastScroll; lastScroll = scrollY;
      const r = wordEl.getBoundingClientRect();
      const onStage = r.bottom > -40 && r.top < H + 40;
      if (wasOn && !onStage) for (let i = 0; i < NW; i++) { const a = rand(0, Math.PI * 2), s = rand(3, 16); vx[i] = Math.cos(a) * s; vy[i] = Math.sin(a) * s; } // the word leaves: its dust scatters
      wasOn = onStage;
      const solid = onStage && t > solidAt;
      if (solid && !wordEl.classList.contains("solid")) wordEl.classList.add("solid");
      glow += ((solid ? 0.3 : 1) - glow) * 0.04 * dt;
      const pointerLive = matchMedia("(pointer: fine)").matches || t < touchUntil;
      const R = hej ? 230 : 110, F = hej ? 2.6 : 0.9, R2 = R * R;
      const damp = Math.pow(0.82, dt);
      let o = 0;
      for (let i = 0; i < N; i++) {
        const isW = i < NW;
        if (isW && onStage) {
          if (t >= rel[i]) { vx[i] += (r.left + tx[i] - x[i]) * kk[i] * dt; vy[i] += (r.top + ty[i] - y[i]) * kk[i] * dt; vx[i] *= damp; vy[i] *= damp; }
          else { vx[i] *= Math.pow(0.95, dt); vy[i] *= Math.pow(0.95, dt); }
        } else {
          // free dust: a slow drift, with a little parallax against the scroll
          const k = isW ? 0.4 : depth[i];
          vx[i] += Math.sin(t * 0.0003 + seed[i]) * 0.004 * dt; vy[i] += Math.cos(t * 0.00025 + seed[i]) * 0.004 * dt;
          vx[i] *= Math.pow(0.985, dt); vy[i] *= Math.pow(0.985, dt);
          y[i] -= ds * (0.15 + k * 0.35);
        }
        if (pointerLive) {
          const dx = x[i] - mx, dy = y[i] - my, d2 = dx * dx + dy * dy;
          if (d2 < R2 && d2 > 0.01) { const d = Math.sqrt(d2), f = (1 - d / R) * F * dt; vx[i] += (dx / d) * f; vy[i] += (dy / d) * f; }
        }
        x[i] += vx[i] * dt; y[i] += vy[i] * dt;
        if (!(isW && onStage)) { if (x[i] < -10) x[i] += W + 20; else if (x[i] > W + 10) x[i] -= W + 20; if (y[i] < -10) y[i] += H + 20; else if (y[i] > H + 10) y[i] -= H + 20; }
        let a;
        if (isW) a = onStage ? (t >= rel[i] ? 0.85 * glow + (hej ? 0.15 : 0) : 0.5) : 0.22;
        else a = 0.12 + depth[i] * 0.3;
        const sh = isW && onStage ? (hej ? 1.4 : 0.35) : 0;
        out[o++] = x[i] + Math.sin(t * 0.0021 + seed[i]) * sh;
        out[o++] = y[i] + Math.cos(t * 0.0017 + seed[i] * 1.3) * sh;
        out[o++] = sz[i];
        out[o++] = a;
      }
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bufferData(gl.ARRAY_BUFFER, out, gl.DYNAMIC_DRAW);
      gl.drawArrays(gl.POINTS, 0, N);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    return { morph, resize, resample };
  }

  const start = () => {
    fit();
    if (!reduce) dust = makeDust();
    document.body.classList.add(dust ? "has-dust" : "no-dust");
    update();
    addEventListener("scroll", update, { passive: true });
    let rt;
    addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { fit(); if (dust) { dust.resize(); dust.resample(); } }, 150); });
  };
  const sampleText = forms.join("") + "čćšžđ";
  (document.fonts?.load ? Promise.all([document.fonts.load(font(100), sampleText), document.fonts.ready]) : Promise.resolve()).then(start, start);
})();
