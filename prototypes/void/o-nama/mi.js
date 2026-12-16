// mi.: the about page. No dependencies.
// Told the way the home page tells it: one thing on screen at a time, out of the fog. Each case of "mi" gathers
// out of dust inside a ghost frame, bursts when you scroll on, and the case's sentence writes itself where the
// word was. The seven rules close the page, one per screen. Without WebGL or with reduced motion it simply reads.
(() => {
  const I18N = {
    bs: { all: "svi radovi", contact: "kontakt", hint: "skrolaj", foot: "imate projekat? <a href=\"../#kontakt\"><em>hajmo na kafu</em></a>.", other: "EN" },
    en: { all: "all work", contact: "contact", hint: "scroll", foot: "got a project? <a href=\"../#kontakt\"><em>let's grab a coffee</em></a>.", other: "BS" },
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
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const doc = document.documentElement;
  if (reduce) document.body.classList.add("no-motion");

  // ---- the seven rules get their number: a big hairline figure behind the block it belongs to ----
  const nums = $$(".rules > li").map((li, i) => {
    const n = document.createElement("span"); n.className = "num"; n.setAttribute("aria-hidden", "true"); n.textContent = i + 1;
    li.querySelector(".pin").prepend(n);
    return { li, n, say: li.querySelector("[data-write]"), last: -1 };
  });

  // ---- lines that write themselves: split into words (keeps <em>) ----
  const writes = $$("[data-write]").map((el) => {
    const ws = [];
    const walk = (node) => {
      for (const ch of [...node.childNodes]) {
        if (ch.nodeType === 3) {
          const frag = document.createDocumentFragment();
          ch.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            const s = document.createElement("span"); s.className = "w"; s.textContent = part; frag.appendChild(s); ws.push(s);
          });
          ch.replaceWith(frag);
        } else if (ch.nodeType === 1 && ch.tagName !== "BR") walk(ch);
      }
    };
    walk(el);
    return { el, ws, last: -1 };
  });
  const writeOf = new Map(writes.map((w) => [w.el, w]));
  // scrub: q 0..1 writes the line in, a few words overlapping, the way the home page's line arrives out of the blur
  function scrub(w, q) {
    q = clamp(q, 0, 1);
    if (Math.abs(q - w.last) < 0.002) return;
    w.last = q;
    const n = w.ws.length, over = Math.min(3, n);
    w.ws.forEach((s, i) => {
      const r = clamp(q * (n + over) - i, 0, over) / over;
      const e = 1 - Math.pow(1 - r, 2);
      s.style.opacity = e.toFixed(3);
      s.style.filter = e > 0.995 ? "none" : `blur(${((1 - e) * 12).toFixed(1)}px)`;
      s.style.transform = e > 0.995 ? "none" : `translateY(${((1 - e) * 0.32).toFixed(3)}em)`;
    });
  }

  // ---- the rest of a case arrives as you read ----
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }),
    { rootMargin: "0px 0px -12% 0px" });
  $$(".rest > :not(.nots)").forEach((el) => io.observe(el));

  // ---- under each word, a dictionary entry for its case ----
  const DICT = {
    bs: {
      _: ["mi", "zamj.", "lična zamjenica, prvo lice množine. vidi i: <b>daliah</b>."],
      nominativ: ["no·mi·na·tiv", "im. m.", "padež onoga ko nešto radi."],
      genitiv: ["ge·ni·tiv", "im. m.", "padež porijekla i pripadanja."],
      dativ: ["da·tiv", "im. m.", "padež onoga kome je nešto namijenjeno."],
      akuzativ: ["a·ku·za·tiv", "im. m.", "padež onoga na što je radnja usmjerena."],
      vokativ: ["vo·ka·tiv", "im. m.", "padež dozivanja. upotreba: kad nekoga zovete na kafu."],
      instrumental: ["in·stru·men·tal", "im. m.", "padež društva i sredstva."],
      lokativ: ["lo·ka·tiv", "im. m.", "padež mjesta i onoga o čemu se priča."],
      asks: "pita",
    },
    en: {
      _: ["we", "pron.", "first person plural. see also: <b>daliah</b>."],
      nominative: ["nom·i·na·tive", "n.", "the case of whoever does the thing."],
      genitive: ["gen·i·tive", "n.", "the case of origin and belonging."],
      dative: ["da·tive", "n.", "the case of whoever something is meant for."],
      accusative: ["ac·cu·sa·tive", "n.", "the case of whatever the action lands on."],
      vocative: ["voc·a·tive", "n.", "the case of calling out. usage: asking someone out for coffee."],
      instrumental: ["in·stru·men·tal", "n.", "the case of company and of means."],
      locative: ["loc·a·tive", "n.", "the case of place, and of what is being talked about."],
      asks: "asks",
    },
  }[LANG];
  function entry(sc) {
    const d = DICT[sc.cs || "_"];
    if (!d) return "";
    const asks = sc.q && sc.q !== sc.word ? ` ${DICT.asks}: <b>${sc.q}</b>` : "";
    return `<span class="dw">${d[0]}</span><span class="pos">${d[1]}</span><span class="def">${d[2]}${asks}</span>`;
  }

  // ---- scenes: one per case; the word on the left belongs to whichever case is up ----
  const TILTS = [-3.2, 2.4, -2, 3.4, -4, 2.2, -2.8, 3]; // like the cards on the home page: each sits a little differently
  const scenes = $$(".sc").map((sc, k) => ({
    sc, word: sc.dataset.word, cs: sc.dataset.case || "", q: sc.dataset.q || "",
    hej: sc.classList.contains("sc--hej"), withUs: sc.dataset.case === "instrumental",
    tilt: TILTS[k % TILTS.length],
  }));
  const mf = $(".mf");
  const forms = [...new Set(scenes.map((s) => s.word))];

  // ---- the word on stage ----
  const wordEl = $("#word"), noteEl = $("#note"), card = $("#card"), stage = $("#stage"), flash = $(".flash");
  const FONT_W = 500, LS = -0.05;
  const mctx = document.createElement("canvas").getContext("2d");
  const font = (size) => `${FONT_W} ${size}px "Plus Jakarta Sans", system-ui, sans-serif`;
  const advance = (w, size) => { mctx.font = font(size); return [...w].map((c) => mctx.measureText(c).width); };
  const widthOf = (w, size) => advance(w, size).reduce((a, b) => a + b, 0) + LS * size * [...w].length;
  // each form as big as the left half allows: the short "mi." and "nas" land huge, "o nama" smaller
  let size = 200;
  const sizes = {};
  function fit() {
    forms.forEach((w) => { sizes[w] = Math.floor(Math.min((innerWidth * (phone() ? 0.8 : 0.4)) / widthOf(w, 100) * 100, innerHeight * (phone() ? 0.17 : 0.33))); });
    if (cur) setSize(cur.word);
  }
  const setSize = (w) => { size = sizes[w] || size; stage.style.setProperty("--ws", size + "px"); };

  // where the letters actually are inside the word's box (for the frame when there is no dust to ask)
  function inkOf(w) {
    const adv = advance(w, size), ls = LS * size, cv = document.createElement("canvas");
    cv.width = Math.ceil(adv.reduce((a, b) => a + b, 0) + size * 0.3); cv.height = Math.ceil(size * 1.3);
    const c = cv.getContext("2d", { willReadFrequently: true }), pad = size * 0.15;
    c.font = font(size);
    const m = c.measureText(w), fa = m.fontBoundingBoxAscent ?? size, fd = m.fontBoundingBoxDescent ?? size * 0.26;
    let x = pad; [...w].forEach((ch, i) => { c.fillText(ch, x, pad + (size - (fa + fd)) / 2 + fa); x += adv[i] + ls; });
    const d = c.getImageData(0, 0, cv.width, cv.height).data;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let y = 0; y < cv.height; y += 2) for (let X = 0; X < cv.width; X += 2) if (d[(y * cv.width + X) * 4 + 3] > 140) { x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    return [x0 - pad, y0 - pad, x1 - pad, y1 - pad];
  }

  // frames, the way the home cards have them: the word gets its card edge (the same air on all four sides of the letters)
  // and a ghost frame a little off it, each side inside or outside by its own amount, like a second print slightly out of register.
  // both come up together with the dust as the letters land. they live outside the tilted card and take the tilt
  // from their corners, so the lines stay sharp instead of stair-stepping
  const SVGNS = "http://www.w3.org/2000/svg";
  const frSvg = document.createElementNS(SVGNS, "svg"); frSvg.setAttribute("class", "wfr"); frSvg.setAttribute("aria-hidden", "true");
  const frEdge = document.createElementNS(SVGNS, "path"), frGhost = document.createElementNS(SVGNS, "path");
  frEdge.setAttribute("class", "edge"); frGhost.setAttribute("class", "ghost");
  frSvg.append(frEdge, frGhost); stage.appendChild(frSvg);
  // each word keeps its own ghost offsets, so coming back to a case shows the same frame
  const ghostOf = (w) => { let h = [...w].reduce((a, c) => Math.imul(a ^ c.charCodeAt(0), 2654435761) >>> 0, 2166136261);
    const r = () => { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0; return ((h ^= h >>> 16) >>> 0) / 4294967296; };
    return [0, 1, 2, 3].map(() => (r() < 0.5 ? -1 : 1) * (0.02 + r() * 0.05)); };
  let inkBox = null, edgeLocal = null;
  function placeFrame() {
    if (!inkBox || !cur) return;
    const [x0, y0, x1, y1] = inkBox, m = clamp(size * 0.13, 14, 40);
    const w = card.offsetWidth, h = card.offsetHeight, cx = card.offsetLeft + w / 2, cy = card.offsetTop + h / 2;
    const an = cur.tilt * Math.PI / 180, co = Math.cos(an), si = Math.sin(an);
    const pt = (x, y) => { const dx = x - w / 2, dy = y - h / 2; return (cx + dx * co - dy * si).toFixed(2) + " " + (cy + dx * si + dy * co).toFixed(2); };
    // the edge is drawn from its top-left corner, the ghost from the opposite one
    const rect = (l, t, r, b) => `M${pt(l, t)}L${pt(r, t)}L${pt(r, b)}L${pt(l, b)}Z`;
    const back = (l, t, r, b) => `M${pt(r, b)}L${pt(l, b)}L${pt(l, t)}L${pt(r, t)}Z`;
    const L = x0 - m, T = y0 - m, R = x1 + m, B = y1 + m, W = R - L, H = B - T, u = Math.min(W, H);
    // positive = inside the edge, negative = outside; scaled to the short side so a long word doesn't get a lopsided frame
    const [gl, gr, gt, gb] = ghostOf(cur.word).map((v) => v * u);
    frEdge.setAttribute("d", rect(L, T, R, B));
    edgeLocal = [L - w / 2, T - h / 2, R - w / 2, B - h / 2];
    frGhost.setAttribute("d", back(L + gl, T + gt, R - gr, B - gb));
  }
  // like the home cards (see makeDust): dust traces the outline, the sharp line comes up, then the ghost frame,
  // while the letters gather inside, at the home page's pace
  function drawFrame() {
    if (!cur) return;
    placeFrame();
    frSvg.style.opacity = 1;
    const full = reduce || !dust ? 1 : 0;
    frEdge.style.opacity = full; frGhost.style.opacity = full;
  }




  let current = null, cur = null, settled = false;
  function clearWord() { settled = false; frSvg.style.opacity = 0; noteEl.classList.remove("on"); wordEl.classList.remove("solid"); }
  // a scene takes the stage: its word gathers out of the dust (or out of the last word, with a burst)
  function show(sc) {
    cur = sc; current = sc.word;
    clearWord();
    setSize(sc.word);
    wordEl.textContent = sc.word;
    card.style.setProperty("--tilt", sc.tilt + "deg");
    noteEl.innerHTML = entry(sc);
    requestAnimationFrame(() => noteEl.classList.add("on"));
    if (dust) { dust.morph(sc.word, sc.tilt); drawFrame(); }
    else { inkBox = null; requestAnimationFrame(() => { wordEl.classList.add("solid"); settle(); }); }
  }
  // the stage empties: scrolling on, the word bursts into dust; scrolling back, it just lets go
  function leave(burst) {
    cur = null; current = null;
    clearWord();
    if (burst && !reduce) { flash.classList.remove("go"); void flash.offsetWidth; flash.classList.add("go"); }
    if (dust) dust.release(burst);
  }
  function settle() {
    if (settled || !cur) return;
    settled = true;
    if (!inkBox) inkBox = inkOf(cur.word);
    if (!dust) drawFrame();
  }

  // ---- scroll: which case is up, how far each line has written ----
  // lines write as they rise from the bottom of the screen; on arrival, the ones already in view write in over a second or two
  let t0 = 0, ramp = 0;
  function onScroll() {
    const vh = innerHeight, line = vh * (phone() ? 0.62 : 0.58);
    ramp = clamp((performance.now() - t0 - 700) / 1700, 0, 1);
    for (const w of writes) {
      const r = w.el.getBoundingClientRect();
      if (r.top > vh * 1.1 || r.bottom < -vh * 0.5) { if (r.top > vh) scrub(w, 0); continue; }
      scrub(w, Math.min(ramp, (vh * 0.92 - r.top) / (vh * 0.32)));
    }
    // numbers: they come up out of the blur with their rule, and drift a little slower than the text
    for (const k of nums) {
      const r = k.li.getBoundingClientRect();
      if (r.bottom < -vh * 0.5 || r.top > vh * 1.5) continue;
      const q = clamp(Math.min(ramp, (vh * 1.02 - r.top) / (vh * 0.45)), 0, 1);
      const e = 1 - Math.pow(1 - q, 2);
      k.n.style.opacity = e.toFixed(3);
      k.n.style.filter = e > 0.99 ? "none" : `blur(${((1 - e) * 18).toFixed(1)}px)`;
      k.n.style.setProperty("--ny", ((r.top + r.height / 2 - vh / 2) * -0.22).toFixed(1) + "px");
    }
    let active = null;
    if (mf.getBoundingClientRect().top > line) { active = scenes[0]; for (const s of scenes) if (s.sc.getBoundingClientRect().top < line) active = s; }
    if (active !== cur) {
      if (active) show(active);
      else leave(true);
    }
    doc.style.setProperty("--read", (scrollY / Math.max(1, doc.scrollHeight - vh)).toFixed(4));
    document.body.classList.toggle("scrolled", scrollY > 40);
    if (ramp < 1) requestAnimationFrame(onScroll);
  }

  // ---- fog: the home page's noise fog (drifting clouds, a light with shafts through them), drawn small and scaled up.
  // The light leans toward the pointer. Without WebGL the CSS clouds in #fog stay as they were.
  function makeFog() {
    const host = $("#fog"), cv = document.createElement("canvas"), g = cv.getContext("webgl", { alpha: false, antialias: false, premultipliedAlpha: false });
    let lx = 0.5, ly = 0.45, tx = 0.5, ty = 0.45, pulse = 0;
    addEventListener("pointermove", (e) => { tx = e.clientX / innerWidth; ty = e.clientY / innerHeight; }, { passive: true });
    if (!g) return { resize() {}, pulse: () => {} };
    const vs = "attribute vec2 p; varying vec2 vUv; void main(){ vUv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }";
    const fs = `precision highp float;
      varying vec2 vUv;
      uniform float uTime, uScroll, uPulse, uDim;
      uniform vec2 uRes, uCam, uLight;
      float hash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float noise(vec3 x){
        vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
      }
      float fbm(vec3 p, int oct){
        float a = 0.5, s = 0.0;
        for (int i = 0; i < 6; i++){ if (i >= oct) break; s += a * noise(p); p = p * 2.03 + vec3(1.7, 9.2, 3.1); a *= 0.5; }
        return s;
      }
      float fog(vec2 uv){
        vec2 p = (uv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
        float t = uTime, d = 0.0;
        for (int i = 0; i < 3; i++){
          float fi = float(i);
          float sc = 1.1 + fi * 0.85;
          vec2 q = p * sc + uCam * (0.05 + fi * 0.07) + vec2(t * (0.011 + fi * 0.007), t * (0.003 - fi * 0.002) + uScroll * (0.25 + fi * 0.2));
          float w = fbm(vec3(q * 0.7, t * 0.018 + fi * 5.0), 2);
          float f = fbm(vec3(q + w * 1.1, t * 0.026 + fi * 3.1), 4);
          d += smoothstep(0.38, 0.82, f) * (0.7 - fi * 0.17);
        }
        return d;
      }
      float fogLite(vec2 uv){
        vec2 q = (uv - 0.5) * vec2(uRes.x / uRes.y, 1.0) * 1.3 + uCam * 0.06 + vec2(uTime * 0.012, uScroll * 0.3);
        return smoothstep(0.3, 0.8, fbm(vec3(q, uTime * 0.026), 2));
      }
      void main(){
        vec2 uv = vUv, asp = vec2(uRes.x / uRes.y, 1.0);
        float dens = fog(uv);
        float ld = length((uv - uLight) * asp);
        float glow = exp(-ld * 2.4) * 0.6 + exp(-ld * 9.0) * 0.35;
        vec2 stepv = (uLight - uv) / 8.0, s = uv; float occ = 0.0;
        for (int i = 0; i < 8; i++){ s += stepv; occ += fogLite(s); }
        float shaft = exp(-occ * 0.32);
        vec2 dir = normalize((uv - uLight) * asp + 1e-5);
        float rays = 0.6 + 0.4 * noise(vec3(dir * 5.0, uTime * 0.05)) * noise(vec3(dir * 11.0, uTime * 0.03 + 4.0));
        rays = mix(1.0, rays, smoothstep(0.04, 0.35, ld));
        // the home page's colours and mix, line for line (its hook, once the fog has come up), then its vignette
        vec3 base = vec3(0.082, 0.043, 0.090);                // #150b17
        vec3 fogCol = vec3(0.215, 0.120, 0.235);              // #642969, lifted into the fog
        vec3 lightCol = vec3(0.600, 0.470, 0.660);            // lavender light behind it
        vec3 col = base;
        col += fogCol * dens * (0.55 + 0.45 * shaft) * uDim;
        col += lightCol * glow * shaft * rays * (0.36 + uPulse * 0.3);
        col += lightCol * exp(-ld * 1.1) * shaft * rays * 0.07;
        col += lightCol * glow * dens * 0.22 * uDim;
        col *= mix(0.72, 1.06, smoothstep(0.0, 1.0, uv.y));
        vec2 q = (uv - 0.5) * asp;
        col *= mix(0.5, 1.0, smoothstep(1.2, 0.2, length(q * vec2(0.9, 1.1))));
        gl_FragColor = vec4(col, 1.0);
      }`;
    const sh = (t, src) => { const o = g.createShader(t); g.shaderSource(o, src); g.compileShader(o); return o; };
    const pr = g.createProgram(); g.attachShader(pr, sh(g.VERTEX_SHADER, vs)); g.attachShader(pr, sh(g.FRAGMENT_SHADER, fs)); g.linkProgram(pr);
    if (!g.getProgramParameter(pr, g.LINK_STATUS)) return { resize() {}, pulse: () => {} };
    g.useProgram(pr);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    const lp = g.getAttribLocation(pr, "p"); g.enableVertexAttribArray(lp); g.vertexAttribPointer(lp, 2, g.FLOAT, false, 0, 0);
    const U = (n) => g.getUniformLocation(pr, n);
    const uDim = U("uDim"), uTime = U("uTime"), uScroll = U("uScroll"), uPulse = U("uPulse"), uRes = U("uRes"), uCam = U("uCam"), uLight = U("uLight");
    host.textContent = ""; host.appendChild(cv);
    cv.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
    const resize = () => {
      const k = phone() ? 0.3 : 0.36; // drawn small: the fog is soft anyway, and the scale-up smooths it further
      cv.width = Math.max(2, Math.round(innerWidth * k)); cv.height = Math.max(2, Math.round(innerHeight * k));
      g.viewport(0, 0, cv.width, cv.height); g.uniform2f(uRes, cv.width, cv.height);
    };
    resize();
    const t0 = performance.now();
    const frame = (t) => {
      lx += (tx - lx) * 0.02; ly += (ty - ly) * 0.02; pulse *= 0.95;
      g.uniform1f(uTime, (t - t0) / 1000 + 40);
      const T = (t - t0) / 1000 + 40;
      g.uniform1f(uScroll, 0.25 + scrollY / innerHeight * 0.08);
      g.uniform1f(uPulse, pulse * 2.4);
      g.uniform1f(uDim, 1);
      g.uniform2f(uCam, (lx - 0.5) * 2, (0.5 - ly) * 2);
      g.uniform2f(uLight, 0.64 + Math.sin(T * 0.045) * 0.07, 0.8 + Math.cos(T * 0.06) * 0.05); // drifts like the home light
      g.drawArrays(g.TRIANGLES, 0, 3);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    return { resize, pulse: () => { pulse = 0.5; } };
  }

  // ---- progress: how far down the page, 000 to 100, as on the home page ----
  function progress() {
    const num = $("#progress-num"), fill = $("#progress-fill");
    if (!num || !fill) return;
    let last = -1;
    const set = () => {
      const p = clamp(scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight), 0, 1), n = Math.round(p * 100);
      fill.style.transform = `scaleX(${p.toFixed(4)})`;
      if (n !== last) { last = n; num.textContent = String(n).padStart(3, "0"); }
    };
    addEventListener("scroll", set, { passive: true }); addEventListener("resize", set); set();
  }

  // ---- grain: the home page's moving film grain (whole 2px cells, a new pattern 12 times a second), over the dust ----
  function makeGrain() {
    const cv = document.createElement("canvas"), g = cv.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: true });
    if (!g) return null;
    const fs = `precision highp float;
      uniform vec2 uRes; uniform float uT, uAmt;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } // the home page's hash, at full precision
      void main(){
        vec2 gp = floor(gl_FragCoord.xy / 3.0);
        float gr = h(gp + fract(uT * 0.2317) * 311.0) + h(gp * 1.37 + fract(uT * 0.173) * 97.0) - 1.0;
        float a = abs(gr) * uAmt;
        gl_FragColor = vec4(vec3(gr > 0.0 ? a : 0.0), a); // premultiplied: light specks and dark specks
      }`;
    const sh = (t, src) => { const o = g.createShader(t); g.shaderSource(o, src); g.compileShader(o); return o; };
    const pr = g.createProgram();
    g.attachShader(pr, sh(g.VERTEX_SHADER, "attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }"));
    g.attachShader(pr, sh(g.FRAGMENT_SHADER, fs)); g.linkProgram(pr);
    if (!g.getProgramParameter(pr, g.LINK_STATUS)) return null;
    g.useProgram(pr);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    const lp = g.getAttribLocation(pr, "p"); g.enableVertexAttribArray(lp); g.vertexAttribPointer(lp, 2, g.FLOAT, false, 0, 0);
    const uRes = g.getUniformLocation(pr, "uRes"), uT = g.getUniformLocation(pr, "uT"), uAmt = g.getUniformLocation(pr, "uAmt");
    g.uniform1f(uAmt, 0.018 * 1.6); // the home page's grain (its dark specks show less here, so a touch more)
    cv.id = "grain"; cv.setAttribute("aria-hidden", "true");
    $("#dust").after(cv);
    const resize = () => {
      const d = Math.min(devicePixelRatio || 1, phone() ? 1.5 : 1.75);
      cv.width = Math.round(innerWidth * d); cv.height = Math.round(innerHeight * d);
      g.viewport(0, 0, cv.width, cv.height); g.uniform2f(uRes, cv.width, cv.height); last = -1;
    };
    let last = -1;
    resize();
    const frame = (t) => {
      const step = Math.floor(t / 1000 * 12);
      if (step !== last) { last = step; g.uniform1f(uT, step); g.drawArrays(g.TRIANGLES, 0, 3); }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    return { resize };
  }

  // ---- dust ----
  let dust = null, fog = null, grain = null;
  function makeDust() {
    const canvas = $("#dust");
    const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) return null;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, `
      attribute vec4 a; attribute float b; uniform vec2 uRes; uniform float uDpr; varying float vA, vB;
      void main() {
        gl_Position = vec4(a.x / uRes.x * 2.0 - 1.0, 1.0 - a.y / uRes.y * 2.0, 0.0, 1.0);
        gl_PointSize = a.z * uDpr * 2.2; vA = a.w; vB = b;
      }`));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, `
      precision mediump float; varying float vA, vB;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        if (vB >= 0.0) { // the home page's dust: a soft point in focus, an even disc out of it (same shader maths)
          if (d > 1.0) discard;
          float focused = exp(-d * d * 5.0);
          float disc = smoothstep(1.0, 0.82, d) * (0.7 + 0.3 * smoothstep(0.55, 0.95, d));
          float h = mix(focused, disc, vB) * vA;
          gl_FragColor = vec4(vec3(0.82, 0.74, 0.88) * h, h);
          return;
        }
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
    gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, 20, 0);
    const locB = gl.getAttribLocation(prog, "b");
    gl.enableVertexAttribArray(locB);
    gl.vertexAttribPointer(locB, 1, gl.FLOAT, false, 20, 16);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);

    const NW = phone() ? 5180 : 11100, NO = phone() ? 1300 : 2800, N = NW + NO; // NO grains trace the frame (unseen until they fly)
    // the air: the home page's dust, drawn the same way. Its grains fill a 30 x 18 box at depths 1.5 to 50, so only part of
    // them is ever in view, and far fewer near ones than far ones: keep exactly the ones the home camera would see.
    const HZ = [], ASP = innerWidth / innerHeight, TAN0 = Math.tan(22.5 * Math.PI / 180);
    for (let c = 0, n = phone() ? 6000 : 16000; c < n; c++) {
      const near = Math.random() < 0.025, z = 8 - (near ? 2 + Math.random() * 4.5 : -42 + Math.pow(Math.random(), 0.8) * 44);
      const view = Math.min(1, (2 * z * TAN0 * 1.08) * (2 * z * TAN0 * 1.08 * ASP) / 540); // share of the box this depth shows
      if (Math.random() < view) HZ.push(z);
    }
    const HD = HZ.length;
    const per = new Float32Array(NO), osx = new Float32Array(NO), osy = new Float32Array(NO), owx = new Float32Array(NO), owy = new Float32Array(NO);
    for (let j = 0; j < NO; j++) { per[j] = Math.random(); owx[j] = rand(-1, 1) * 40; owy[j] = rand(-1, 1) * 40; }
    // traced the way the home cards are: around the edge from the top-left corner, each grain flying straight to its spot
    const ost = new Uint8Array(NO), thr = new Float32Array(NW), wasRel = new Uint8Array(NW);
    for (let i = 0; i < NW; i++) thr[i] = 0.3 + Math.random() * 0.55; // like the home cards: the fill starts at 30% of the way
    const FORM_MS = 2190; // = 1.6 / (2.8 burst units over 0.23 / 0.06 s) on the home page
    let oOn = false, qs = 0, qStart = Infinity; // qs: how far this case has formed, 0..1, following the scroll (smoothed)
    const sstep = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
    const x = new Float32Array(N), y = new Float32Array(N), vx = new Float32Array(N), vy = new Float32Array(N);
    const arr = new Uint8Array(NW), gd = new Float32Array(NW), tx = new Float32Array(NW), ty = new Float32Array(NW), rel = new Float32Array(NW), kk = new Float32Array(NW);
    const sz = new Float32Array(N), seed = new Float32Array(N), depth = new Float32Array(N);
    const out = new Float32Array((N + HD) * 5);
    let psx = 0, psy = 0; // the pointer, smoothed (moves the camera a little, like on the home page)
    // the air, built like the home page's dust: world positions in front of a camera at z 8, focused at 7.2 (fov 45)
    const hx = new Float32Array(HD), hy = new Float32Array(HD), hz = new Float32Array(HD), hs = new Float32Array(HD * 4);
    for (let k = 0; k < HD; k++) {
      hx[k] = Math.random() * 2 - 1; hy[k] = Math.random() * 2 - 1; hz[k] = HZ[k]; // anywhere on screen, at a depth the home page would show
      for (let q = 0; q < 4; q++) hs[k * 4 + q] = Math.random();
    }
    const CAMZ = 8, FOCUS = 17, TAN = Math.tan(22.5 * Math.PI / 180), TAU = Math.PI * 2;
    const ss = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
    let airIn = 0;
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
      sz[i] = i < NW ? rand(0.7, 1.45) : 0.95;
      if (i < NW) { kk[i] = rand(0.035, 0.07); rel[i] = 0; }
      vx[i] = rand(-0.12, 0.12); vy[i] = rand(-0.1, 0.06);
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
      const step = Math.max(1.2, size / 160), pts = [];
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (let py = 0; py < cv.height; py += step) for (let px = 0; px < cv.width; px += step) {
        const ix = (Math.round(py) * cv.width + Math.round(px)) * 4 + 3;
        if (img[ix] > 140) {
          const X = px - pad, Y = py - pad;
          pts.push(X + rand(-step, step) * 0.45, Y + rand(-step, step) * 0.45);
          if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y;
        }
      }
      const res = new Float32Array(NW * 2), n = pts.length / 2;
      for (let i = 0; i < NW; i++) { const j = !n ? 0 : n >= NW ? Math.floor((i * n) / NW) : i < n ? i : Math.floor(Math.random() * n); res[i * 2] = pts[j * 2] || 0; res[i * 2 + 1] = pts[j * 2 + 1] || 0; }
      for (let i = NW - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [res[i * 2], res[j * 2]] = [res[j * 2], res[i * 2]]; [res[i * 2 + 1], res[j * 2 + 1]] = [res[j * 2 + 1], res[i * 2 + 1]]; }
      const out = { p: res, box: [x0, y0, x1, y1] };
      cache.set(key, out);
      return out;
    }

    let solidAt = Infinity, first = true, on = false, TC = 1, TS = 0, lastW = null;
    function morph(w, tilt) {
      const s = sample(w), p = s.p;
      inkBox = s.box;
      TC = Math.cos(tilt * Math.PI / 180); TS = Math.sin(tilt * Math.PI / 180);
      const was = on, same = was && w === lastW;
      lastW = w;
      on = true;
      if (same) return true;
      arr.fill(0);
      for (let i = 0; i < NW; i++) {
        tx[i] = p[i * 2]; ty[i] = p[i * 2 + 1]; wasRel[i] = 0;
        if (first || !was) continue;
        const a = rand(0, Math.PI * 2), sp = rand(2, 10);
        vx[i] += Math.cos(a) * sp; vy[i] += Math.sin(a) * sp - 1.5;
      }
      if (oOn) for (let j = 0; j < NO; j++) { const a = rand(0, Math.PI * 2), sp = 1.5 + Math.pow(Math.random(), 1.8) * 22; vx[NW + j] = Math.cos(a) * sp; vy[NW + j] = Math.sin(a) * sp; }
      ost.fill(0); oOn = true; qs = 0; solidAt = Infinity;
      qStart = performance.now() + (first ? 600 : 330); // a beat for the burst first, like the home page's hold
      first = false;
      return false;
    }
    // the word lets go: a burst outwards from where it stood (soft when you scroll back up)
    function release(burst) {
      on = false; lastW = null; solidAt = Infinity; arr.fill(0);
      if (oOn) for (let j = 0; j < NO; j++) { const a = rand(0, Math.PI * 2), sp = burst ? 1.5 + Math.pow(Math.random(), 1.8) * 22 : rand(0.3, 3); vx[NW + j] = Math.cos(a) * sp; vy[NW + j] = Math.sin(a) * sp; }
      oOn = false; ost.fill(0); qs = 0;
      const r = wordEl.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      for (let i = 0; i < NW; i++) {
        let dx = x[i] - cx, dy = y[i] - cy; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
        const sp = burst ? 1.5 + Math.pow(Math.random(), 1.8) * 30 : rand(0.5, 5); // uneven, so the cloud fills in instead of leaving a ring
        vx[i] = dx * sp + rand(-1, 1) * sp * 0.35; vy[i] = dy * sp + rand(-1, 1) * sp * 0.35;
      }
      if (burst && fog) fog.pulse();
    }
    function resample() { cache.clear(); if (current) { const s = sample(current); inkBox = s.box; for (let i = 0; i < NW; i++) { tx[i] = s.p[i * 2]; ty[i] = s.p[i * 2 + 1]; } placeFrame(); } }

    let mx = -1e4, my = -1e4, touchUntil = 0;
    addEventListener("pointermove", (e) => { mx = e.clientX; my = e.clientY; if (e.pointerType !== "mouse") touchUntil = performance.now() + 500; }, { passive: true });
    addEventListener("pointerdown", (e) => { mx = e.clientX; my = e.clientY; touchUntil = performance.now() + 700; }, { passive: true });
    document.addEventListener("pointerleave", () => { mx = my = -1e4; });
    const fine = matchMedia("(pointer: fine)");

    let lastT = performance.now(), lastScroll = scrollY, err = 1e9;
    function frame(t) {
      const dt = Math.min(2, (t - lastT) / 16.67); lastT = t;
      const ds = scrollY - lastScroll; lastScroll = scrollY;
      const r = wordEl.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2, hw = wordEl.offsetWidth / 2, hh = wordEl.offsetHeight / 2;
      if (on && t > solidAt && (err < 2.5 || t > solidAt + 1800)) settle(); // the real letters show once the dust has actually landed
      const hej = !!(cur && cur.hej);
      const pointerLive = fine.matches || t < touchUntil;
      const withUs = !!(cur && cur.withUs), R = (hej ? 380 : withUs ? 480 : 220) * (fine.matches ? 1.45 : 1), F = (hej ? 2.6 : withUs ? -0.55 : 0.9) * (fine.matches ? 1.5 : 1), R2 = R * R; // with a mouse the word reacts from further away, and a bit harder // 's nama': the letters lean toward you
      { const live = pointerLive && mx > -1e3; psx += ((live ? mx / W - 0.5 : 0) - psx) * 0.04 * dt; psy += ((live ? my / H - 0.5 : 0) - psy) * 0.04 * dt; }
      const damp = Math.pow(0.82, dt), drift = Math.pow(0.985, dt), hold = Math.pow(0.95, dt);
      let o = 0, errSum = 0;
      // how far the case has formed: at the home cards' own pace (their burst plays locked at a fixed speed:
      // one card takes 1.6 of its units at 0.06 of the scroll per second, about 2.2 s), not at the speed of the scroll
      if (on && cur) {
        qs = clamp((t - qStart) / FORM_MS, 0, 1);
        frEdge.style.opacity = sstep(0.3, 0.45, qs).toFixed(3);   // the home card's line: right after the dust has traced it
        frGhost.style.opacity = sstep(0.5, 0.85, qs).toFixed(3);  // and its ghost frame
        if (qs > 0.97 && solidAt === Infinity) solidAt = t + 250;
        if (qs < 0.9) { solidAt = Infinity; if (settled) { settled = false; wordEl.classList.remove("solid"); } }
      }
      const tracing = oOn && on && edgeLocal;
      let eL = 0, eT = 0, eR = 0, eB = 0, eW = 0, eH = 0, eP = 1;
      if (tracing) { [eL, eT, eR, eB] = edgeLocal; eW = eR - eL; eH = eB - eT; eP = 2 * (eW + eH); }
      const handoff = 1 - 0.85 * sstep(0.88, 1, qs); // the traced dust stays until the word is whole, then mostly hands over to the line
      for (let i = 0; i < N; i++) {
        const isW = i < NW, j = i - NW;
        if (tracing && j >= 0 && j < NO) {
          let d = per[j] * eP, lx, ly;
          if (d < eW) { lx = eL + d; ly = eT; } else if ((d -= eW) < eH) { lx = eR; ly = eT + d; } else if ((d -= eH) < eW) { lx = eR - d; ly = eB; } else { lx = eL; ly = eB - (d - eW); }
          const gx = cx + lx * TC - ly * TS, gy = cy + lx * TS + ly * TC;
          const l = clamp((qs / 0.4 - per[j] * 0.6) / 0.4, 0, 1), fe = l * l * (3 - 2 * l), arc = Math.sin(fe * Math.PI); // Ilia's outline timing, as is
          if (l <= 0) { if (ost[j]) { ost[j] = 0; vx[i] = rand(-1.5, 1.5); vy[i] = rand(-1.5, 1.5); } }
          else {
          if (!ost[j]) { ost[j] = 1; osx[j] = x[i]; osy[j] = y[i]; }
          if (l < 1) { x[j + NW] = osx[j] + (gx - osx[j]) * fe + owx[j] * arc; y[j + NW] = osy[j] + (gy - osy[j]) * fe + owy[j] * arc; }
          else { const k = Math.min(1, 0.35 * dt); x[i] += (gx - x[i]) * k; y[i] += (gy - y[i]) * k; }
          vx[i] = 0; vy[i] = 0;
          out[o++] = x[i]; out[o++] = y[i]; out[o++] = 0.95;
          out[o++] = (0.35 + 0.6 * fe) * Math.min(1, l * 5) * (l < 1 ? 1 : handoff); // fades in as it leaves
          out[o++] = -1;
          continue;
          }
        }
        if (isW && on) {
          if (qs >= thr[i]) {
            wasRel[i] = 1;
            const lx = tx[i] - hw, ly = ty[i] - hh, gx = cx + lx * TC - ly * TS, gy = cy + lx * TS + ly * TC;
            vx[i] += (gx - x[i]) * kk[i] * dt; vy[i] += (gy - y[i]) * kk[i] * dt; vx[i] *= damp; vy[i] *= damp;
            const e1 = Math.abs(gx - x[i]) + Math.abs(gy - y[i]); errSum += e1; gd[i] = e1; if (e1 < 40) arr[i] = 1;
          } else {
            if (wasRel[i]) { wasRel[i] = 0; arr[i] = 0; vx[i] += rand(-3, 3); vy[i] += rand(-3, 3); } // scrolled back: it lets go again
            vx[i] *= hold; vy[i] *= hold; errSum += 99;
          }
        } else {
          // free dust: a slow drift, with a little parallax against the scroll
          const k = isW ? 0.45 : depth[i];
          vx[i] += Math.sin(t * 0.0003 + seed[i]) * 0.004 * dt; vy[i] += Math.cos(t * 0.00025 + seed[i]) * 0.004 * dt;
          vx[i] *= isW ? Math.pow(0.955, dt) : drift; vy[i] *= isW ? Math.pow(0.955, dt) : drift;
          y[i] -= ds * (isW ? 0.12 + k * 0.3 : 0.05 + k * k * 0.85); // near dust rushes past with the scroll, far dust barely moves
        }
        if (pointerLive) {
          const dx = x[i] - mx, dy = y[i] - my, d2 = dx * dx + dy * dy;
          if (d2 < R2 && d2 > 0.01 && (F > 0 || isW)) { const d = Math.sqrt(d2), f = (1 - d / R) * F * dt * (isW ? 1 : 0.5 + depth[i]); vx[i] += (dx / d) * f; vy[i] += (dy / d) * f; }
        }
        x[i] += vx[i] * dt; y[i] += vy[i] * dt;
        if (!(isW && on)) { if (x[i] < -24) x[i] += W + 48; else if (x[i] > W + 24) x[i] -= W + 48; if (y[i] < -24) y[i] += H + 48; else if (y[i] > H + 24) y[i] -= H + 48; }
        let a;
        if (isW) {
          const sp = Math.abs(vx[i]) + Math.abs(vy[i]);
          a = on && qs >= thr[i] ? (0.85 + (hej ? 0.15 : 0)) * (arr[i] ? 1 : ss(420, 30, gd[i])) // a grain appears out of the air as it nears its place
            : Math.min(0.5, Math.max(0, sp - 0.4) * 0.12); // loose grains are invisible, except while a burst throws them
        } else a = 0; // the frame's grains show only while they trace it
        const shk = isW && on ? (hej ? 1.4 : 0.35) : 0;
        out[o++] = x[i] + Math.sin(t * 0.0021 + seed[i]) * shk;
        out[o++] = y[i] + Math.cos(t * 0.0017 + seed[i] * 1.3) * shk;
        out[o++] = sz[i];
        out[o++] = a;
        out[o++] = -1;
      }
      err = errSum / NW;
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      // the air: the home page's dust maths, projected here (sizes in device pixels, as the home shader has them)
      { const T = t / 1000, Hd = H * dpr, f = H / (2 * TAN), camX = psx * 1.1, camY = -psy * 1.1, camS = scrollY * 0.3 * FOCUS / f;
        airIn = Math.min(1, airIn + 0.012 * dt);
        const R = 0.55 * H / 2, live = pointerLive && mx > -1e3;
        for (let k = 0; k < HD; k++) {
          const s0 = hs[k * 4], s1 = hs[k * 4 + 1], s2 = hs[k * 4 + 2], s3 = hs[k * 4 + 3];
          const z = Math.max(0.3, hz[k] - Math.sin(T * 0.035 + s3 * TAU) * 0.7), vh = z * TAN, vw = vh * W / H; // half the view at this depth, in world units
          // the home page's drift, in world units, turned into a fraction of the view at this depth (near grains move faster)
          let nx = hx[k] + (Math.sin(T * 0.07 * (0.4 + s0) + s1 * TAU) * 0.9 + T * 0.045 - camX) / vw;
          let ny = hy[k] + (Math.cos(T * 0.05 * (0.4 + s2) + s0 * TAU) * 0.55 + T * 0.03 * (0.3 + s3) + camS - camY) / vh;
          nx = ((nx + 1.08) % 2.16 + 2.16) % 2.16 - 1.08; ny = ((ny + 1.08) % 2.16 + 2.16) % 2.16 - 1.08;
          let sx = W / 2 + nx * W / 2, sy = H / 2 - ny * H / 2;
          const sharp = (0.5 + 1.8 * s3 * s3) * Hd * 0.0105 / z, coc = clamp(Math.abs(z - FOCUS) / z * 1.35, 0, 1);
          const size = Math.min(sharp + coc * Hd * (0.003 + 0.013 * s1 * s1) * (z < 3 ? 2.5 : 1), z < 3 ? 72 : 34);
          const tw = 0.65 + 0.35 * Math.sin(T * (0.4 + s0 * 1.7) + s2 * 40);
          const a = airIn * ss(46, 16, z) * ss(0.25, 1.4, z) * tw * clamp(0.9 * (sharp * sharp) / (size * size) + 0.06 * coc, 0, 1) * (0.45 + 0.55 * s2) * 0.85;
          if (live) { // the pointer parts the air a little, the near grains more (as on the home page)
            const dx = sx - mx, dy = sy - my, dl = Math.hypot(dx, dy);
            if (dl < R && dl > 0.01) { const push = ss(R, 0, dl) * 0.09 * H / 2 * clamp(7 / z, 0.35, 1.6); sx += dx / dl * push; sy += dy / dl * push; }
          }
          const bk = ss(0.08, 0.5, coc); // the home page's grain pass hides most of its soft discs; here they are dimmed instead
          out[o++] = sx; out[o++] = sy; out[o++] = size / (dpr * 2.2); out[o++] = Math.min(1, a * 1.6 * (1 - 0.25 * bk)); out[o++] = bk; // a little stronger than the home page's: no grain pass here
        }
      }
      gl.bufferData(gl.ARRAY_BUFFER, out, gl.DYNAMIC_DRAW);
      gl.drawArrays(gl.POINTS, 0, N + HD);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    return { morph, release, resize, resample };
  }

  // the stage leans a little toward the pointer, like the cards on the home page
  function parallax() {
    let px = 0, py = 0, tx = 0, ty = 0;
    addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse") return; tx = (e.clientX / innerWidth - 0.5); ty = (e.clientY / innerHeight - 0.5); }, { passive: true });
    const f = () => { px += (tx - px) * 0.05; py += (ty - py) * 0.05; stage.style.transform = `translate(${(px * -14).toFixed(2)}px, ${(py * -10).toFixed(2)}px)`; requestAnimationFrame(f); };
    requestAnimationFrame(f);
  }

  const start = () => {
    fit();
    if (!reduce) { dust = makeDust(); fog = makeFog(); grain = makeGrain(); if (grain) document.body.classList.add("live-grain"); parallax(); }
    progress();
    document.body.classList.add(dust ? "has-dust" : "no-dust");
    t0 = performance.now();
    onScroll();
    let ticking = false;
    addEventListener("scroll", () => { if (ticking) return; ticking = true; requestAnimationFrame(() => { ticking = false; onScroll(); }); }, { passive: true });
    let rt;
    let lastW = innerWidth;
    addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => {
      const widthChanged = innerWidth !== lastW; lastW = innerWidth;
      if (dust) dust.resize(); if (fog) fog.resize(); if (grain) grain.resize();
      if (widthChanged || !phone()) { fit(); if (dust) dust.resample(); }
      placeFrame();
      onScroll();
    }, 150); });
    requestAnimationFrame(() => document.body.classList.add("is-ready"));
  };
  const sampleText = forms.join("") + "čćšžđ";
  (document.fonts?.load ? Promise.all([document.fonts.load(font(100), sampleText), document.fonts.ready]) : Promise.resolve()).then(start, start);
})();
