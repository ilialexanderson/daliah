// projekat: behaviour for one case study page. No dependencies.
// The case study text is Bosnian only; the interface around it follows the EN/BS switch.
(() => {
  const I18N = {
    bs: { all: "svi radovi", about: "mi smo", backall: "nazad na sve radove", contact: "kontakt", client: "klijent", year: "godina", services: "usluge", read: "čitanje", next: "još jedan projekat",
      play: "pogledaj film", open: "otvori", visit: "posjeti", foot: "imate projekat? <a href=\"../../#kontakt\"><em>hajmo na kafu</em></a>.", other: "EN", close: "zatvori", ep: "epizoda", reel: "pogledaj reel", igopen: "otvori na Instagramu",
      tags: { integrisane: "integrisane kampanje", "foto-video": "foto i video", dizajn: "dizajn", social: "društvene mreže", web: "web" } },
    en: { all: "all work", about: "we are", backall: "back to all our work", contact: "contact", client: "client", year: "year", services: "services", read: "read", next: "another project",
      play: "watch the film", open: "open", visit: "visit", foot: "got a project? <a href=\"../../#kontakt\"><em>let's grab a coffee</em></a>.", other: "BS", close: "close", ep: "episode", reel: "watch the reel", igopen: "open on Instagram",
      tags: { integrisane: "integrated campaigns", "foto-video": "photo and video", dizajn: "design", social: "social media", web: "web" } },
  };
  let LANG = "bs";
  try {
    const q = new URLSearchParams(location.search).get("lang");
    if (q === "en" || q === "bs") localStorage.setItem("lang", q);
    LANG = localStorage.getItem("lang") === "en" ? "en" : "bs";
  } catch {}
  const T = I18N[LANG];
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  // English: every case study is built in both languages; the English copy sits in a <template> and replaces the Bosnian text
  if (LANG === "en") {
    const tpl = document.getElementById("en-content");
    if (tpl) {
      const d = tpl.dataset;
      document.documentElement.lang = "en";
      document.title = `${d.seo || d.title} · daliah`;
      document.querySelector('meta[name="description"]')?.setAttribute("content", d.desc || "");
      const h1 = document.querySelector(".p-title"); if (h1) h1.textContent = d.title;
      const tg = document.querySelector(".p-tagline"); if (tg) tg.textContent = d.tagline;
      document.querySelector(".story")?.replaceChildren(tpl.content.cloneNode(true));
    }
  }
  $$("[data-t]").forEach((el) => { if (T[el.dataset.t]) el.textContent = T[el.dataset.t]; });
  $$("[data-yt-open], [data-ig-open]").forEach((b) => b.setAttribute("aria-label", `${b.dataset.igOpen ? T.reel : T.play}: ${b.querySelector(".vv-t")?.textContent || ""}`));
  $$("[data-t-html]").forEach((el) => { if (T[el.dataset.tHtml]) el.innerHTML = T[el.dataset.tHtml]; });
  $$("[data-tag]").forEach((el) => { el.textContent = T.tags[el.dataset.tag] || el.textContent; });
  const lang = document.getElementById("lang");
  lang.textContent = T.other;
  lang.setAttribute("aria-label", LANG === "en" ? "BS, bosanski" : "EN, English");
  lang.addEventListener("click", () => {
    try { localStorage.setItem("lang", LANG === "en" ? "bs" : "en"); sessionStorage.setItem("toTop", "1"); } catch {}
    const u = new URL(location.href); u.hash = ""; u.searchParams.delete("lang"); location.href = u.toString();
  });
  try { if (sessionStorage.getItem("toTop")) { sessionStorage.removeItem("toTop"); history.scrollRestoration = "manual"; scrollTo(0, 0); } } catch {}

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(pointer: fine)").matches && !reduce;
  const wide = () => innerWidth > 860;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  // ---- split headings into words ----
  $$("[data-split]").forEach((el, k) => {
    const words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words.map((w, i) => `<span class="w" style="--d:${k * 260 + i * 55}">${w.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</span>`).join(" ");
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add("in")));
  });

  // ---- ghost frames: a faint outline per image, each side randomly inside or outside ----
  let seed = [...(document.currentScript?.dataset.slug || "x")].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0;
  const rnd = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const frames = $$("[data-frame]").map((el) => {
    const fr = document.createElement("span"); fr.className = "fr"; fr.setAttribute("aria-hidden", "true"); el.appendChild(fr);
    const sides = [0, 1, 2, 3].map(() => (rnd() < 0.5 ? -1 : 1) * (0.25 + rnd() * 0.75));
    return { el, fr, sides };
  });
  function sizeFrames() {
    for (const f of frames) {
      const r = f.el.getBoundingClientRect(), m = clamp(Math.min(r.width, r.height) * 0.035, 6, 22);
      const [l, rr, t, b] = f.sides.map((s) => (s * m).toFixed(1) + "px");
      f.fr.style.cssText = `--fl:${l};--fr:${rr};--ft:${t};--fb:${b}`;
    }
  }
  sizeFrames();

  // full-width bands: a label that says it opens, and the photo pans inside the band as it passes
  const bands = $$(".m--full .m-cell").map((cell) => cell.querySelector("img"));

  // images that open full size: with a mouse the cursor turns into a square magnifier that follows the pointer
  // (it replaces the browser's zoom cursor); on touch screens a faint icon sits in the image's corner instead
  const ZOOM_SVG = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"><circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5.5 5.5M10.5 8v5M8 10.5h5"/></svg>';
  if (fine) {
    const cur = document.createElement("div"); cur.className = "zoom-cur"; cur.setAttribute("aria-hidden", "true"); cur.innerHTML = ZOOM_SVG; document.body.appendChild(cur);
    const pos = { x: 0, y: 0, tx: 0, ty: 0, r: 0, on: false };
    let raf = 0, lx = -1, ly = -1;
    // it trails the pointer and leans into the movement, like the next-project preview: as if it hangs from the cursor
    const loop = () => {
      const px = pos.x;
      pos.x = lerp(pos.x, pos.tx, 0.1); pos.y = lerp(pos.y, pos.ty, 0.1);
      pos.r = lerp(pos.r, clamp((pos.x - px) * 1.4, -9, 9), 0.12);
      cur.style.transform = `translate3d(${pos.x.toFixed(1)}px, ${pos.y.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${pos.r.toFixed(2)}deg)`;
      raf = pos.on || Math.hypot(pos.x - pos.tx, pos.y - pos.ty) > 0.5 || Math.abs(pos.r) > 0.05 ? requestAnimationFrame(loop) : 0;
    };
    const check = (x, y) => {
      pos.tx = x; pos.ty = y;
      const on = !!document.elementFromPoint(x, y)?.closest("[data-lb]");
      if (on && !pos.on) { pos.x = x; pos.y = y; }  // it appears at the pointer
      if (on !== pos.on) { pos.on = on; cur.classList.toggle("on", on); }
      if (!raf && on) raf = requestAnimationFrame(loop);
    };
    addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") { lx = e.clientX; ly = e.clientY; check(lx, ly); } }, { passive: true });
    addEventListener("scroll", () => { if (lx >= 0) check(lx, ly); }, { passive: true });
    document.documentElement.addEventListener("pointerleave", () => { pos.on = false; cur.classList.remove("on"); });
    addEventListener("pointerdown", () => cur.classList.add("press"));
    addEventListener("pointerup", () => cur.classList.remove("press"));
  } else {
    $$("[data-lb]").forEach((el) => {
      if (getComputedStyle(el).position === "static") el.style.position = "relative";
      const ic = document.createElement("span"); ic.className = "zoom-ic"; ic.setAttribute("aria-hidden", "true"); ic.innerHTML = ZOOM_SVG; el.appendChild(ic);
    });
  }

  // ---- design hero: equal visual weight per piece (width ∝ √aspect), laid out as one row when fanned ----
  const pieces = $$(".hd-piece");
  function layoutPieces() {
    if (!pieces.length) return;
    const ars = pieces.map((p) => { const im = p.querySelector("img"); return im.naturalWidth ? im.naturalWidth / im.naturalHeight : 1; });
    // the pieces overlap a little (negative gap), which lets them be larger than a strict row
    const gap = -Math.min(innerWidth * 0.035, 60), roots = ars.map(Math.sqrt), sum = roots.reduce((a, b) => a + b, 0);
    const avail = Math.min(innerWidth - 2 * (parseFloat(getComputedStyle(document.querySelector("main")).paddingLeft) || 40), 1500);
    const base = Math.min((avail - gap * (pieces.length - 1)) / sum, innerHeight * 0.5);
    const ws = roots.map((r) => r * base), total = ws.reduce((a, b) => a + b, 0) + gap * (pieces.length - 1);
    let x = -total / 2;
    pieces.forEach((p, i) => { p.style.setProperty("--w", ws[i].toFixed(1) + "px"); p.style.setProperty("--x", (x + ws[i] / 2).toFixed(1) + "px"); x += ws[i] + gap; });
    const tallest = Math.max(...ws.map((w, i) => w / ars[i]));
    pieces[0].closest(".hd-stage").style.setProperty("--stage-h", (tallest + innerHeight * 0.08).toFixed(0) + "px");
  }
  pieces.forEach((p) => p.querySelector("img").addEventListener("load", layoutPieces));
  layoutPieces();
  addEventListener("resize", layoutPieces);

  $$(".ch-title, .ch-body > *").forEach((el) => el.setAttribute("data-reveal", ""));

  // ---- reveal, lit (grade lifts when an image is well in view), count-up ----
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add("in");
    $$(".fr", e.target).forEach((f) => f.classList.add("in"));
    $$(".m-img", e.target).forEach((m) => m.classList.add("in"));
    $$("[data-count]", e.target).forEach(countUp);
    io.unobserve(e.target);
  }), { rootMargin: "0px 0px -12% 0px" });
  $$("[data-reveal], .hero, .hs-item, .hd-piece").forEach((el) => io.observe(el));
  const lit = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle("is-lit", e.intersectionRatio > 0.55)), { threshold: [0, 0.55, 1] });
  $$(".m-cell, .hv, .hs-item, .duo-item, .hd-piece, .browser").forEach((el) => lit.observe(el));
  setTimeout(() => $$(".hero .fr").forEach((f) => f.classList.add("in")), 500);

  function countUp(el) {
    const raw = el.dataset.count;
    const m = raw.match(/^([+]?)([\d.,]+)(.*)$/);
    if (!m || raw.includes("/") || reduce) return;
    const target = parseInt(m[2].replace(/[.,]/g, ""), 10), dots = m[2].includes("."), commas = /,\d{3}/.test(m[2]); // 2.000+ (Bosnian) or 2,000+ (English)
    const fmt = (n) => (dots ? n.toLocaleString("de-DE") : commas ? n.toLocaleString("en-US") : String(n));
    const t0 = performance.now(), dur = 1600;
    const step = (t) => {
      const k = clamp((t - t0) / dur, 0, 1), e = 1 - Math.pow(1 - k, 4);
      el.textContent = m[1] + fmt(Math.round(target * e)) + m[3];
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // ---- cursor: tilt for media, follow for the play pill, the duo split, the next-project image ----
  const tilts = fine ? $$("[data-tilt]").map((el) => ({ el, fr: el.querySelector(".fr"), x: 0, y: 0, tx: 0, ty: 0 })) : [];
  tilts.forEach((t) => {
    t.el.addEventListener("pointermove", (e) => {
      const r = t.el.getBoundingClientRect();
      t.tx = ((e.clientX - r.left) / r.width - 0.5) * 2; t.ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
    });
    t.el.addEventListener("pointerleave", () => { t.tx = 0; t.ty = 0; });
  });

  const stage = document.querySelector("[data-tilt-area]");
  const stageT = { x: 0, y: 0, tx: 0, ty: 0 };
  if (stage && fine) {
    addEventListener("pointermove", (e) => { stageT.tx = (e.clientX / innerWidth - 0.5) * 2; stageT.ty = (e.clientY / innerHeight - 0.5) * 2; });
  }

  const hv = document.querySelector(".hv");
  if (hv) {
    const pill = hv.querySelector(".hv-play");
    const pos = { x: 0, y: 0, tx: 0, ty: 0, on: false };
    const center = () => { const r = hv.getBoundingClientRect(); pos.tx = r.width / 2; pos.ty = r.height / 2; };
    center(); pos.x = pos.tx; pos.y = pos.ty;
    if (fine) {
      hv.addEventListener("pointermove", (e) => { const r = hv.getBoundingClientRect(); pos.tx = e.clientX - r.left; pos.ty = e.clientY - r.top; });
      hv.addEventListener("pointerleave", center);
      const tick = () => {
        if (!hv.classList.contains("is-playing")) {
          pos.x = lerp(pos.x, pos.tx, 0.16); pos.y = lerp(pos.y, pos.ty, 0.16);
          pill.style.setProperty("--px", pos.x.toFixed(1) + "px"); pill.style.setProperty("--py", pos.y.toFixed(1) + "px");
          requestAnimationFrame(tick);
        }
      };
      requestAnimationFrame(tick);
    }
    const play = () => {
      if (hv.classList.contains("is-playing")) return;
      hv.classList.add("is-playing");
      const f = document.createElement("iframe");
      f.src = `https://www.youtube-nocookie.com/embed/${hv.dataset.yt}?autoplay=1&rel=0&modestbranding=1&playsinline=1`;
      f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen"; f.allowFullscreen = true; f.title = document.title;
      hv.appendChild(f);
    };
    hv.addEventListener("click", play);
  }

  const duo = $$(".duo-item");
  duo.forEach((d) => d.addEventListener("click", () => { if (!fine) { duo.forEach((o) => o.style.setProperty("--g", o === d ? 1.6 : 1)); } }));

  const next = document.querySelector(".next");
  // the end link: another project, picked at random (not the one you just came from)
  if (next?.dataset.others) {
    try {
      const all = JSON.parse(next.dataset.others), here = document.currentScript?.dataset.slug;
      let prev = ""; try { prev = sessionStorage.getItem("lastProject") || ""; sessionStorage.setItem("lastProject", here || ""); } catch {}
      const pool = all.filter((o) => o.slug !== prev).length ? all.filter((o) => o.slug !== prev) : all;
      const o = pool[Math.floor(Math.random() * pool.length)];
      next.href = `../${o.slug}/`; next.style.setProperty("--accent", o.accent);
      next.querySelector(".next-title").textContent = (LANG === "en" && o.title_en) || o.title;
      next.querySelector(".next-img img").src = `../../media/p/${o.slug}/${o.img}`;
    } catch {}
  }
  const nimg = next?.querySelector(".next-img");
  const np = { x: 0, y: 0, tx: 0, ty: 0, r: 0 };
  if (next && fine) {
    next.addEventListener("pointermove", (e) => { const r = next.getBoundingClientRect(); np.tx = e.clientX - r.left; np.ty = e.clientY - r.top; });
    next.addEventListener("pointerenter", (e) => { const r = next.getBoundingClientRect(); np.x = np.tx = e.clientX - r.left; np.y = np.ty = e.clientY - r.top; });
  }

  // ---- pinned heroes: progress through their tall section drives the motion ----
  const set = document.querySelector(".hero--set"), track = set?.querySelector(".hs-track"), setI = set?.querySelector(".hs-i");
  const design = document.querySelector(".hero--design");
  const site = document.querySelector(".hero--site");
  const progress = (el) => { const r = el.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - innerHeight), 0, 1); };
  let lastY = scrollY;

  function frame() {
    // read bar + hide the bar while reading down
    const doc = document.documentElement;
    doc.style.setProperty("--read", (scrollY / Math.max(1, doc.scrollHeight - innerHeight)).toFixed(4));
    if (Math.abs(scrollY - lastY) > 6) { document.body.classList.toggle("bar-hidden", scrollY > lastY && scrollY > 300); lastY = scrollY; }

    if (set && wide() && !reduce) {
      const p = progress(set), max = track.scrollWidth - innerWidth;
      track.style.setProperty("--tx", (-p * max).toFixed(1) + "px");
      set.style.setProperty("--p", p.toFixed(4));
      const n = track.children.length;
      setI.textContent = String(Math.min(n, 1 + Math.floor(p * n * 0.999))).padStart(2, "0");
    }
    if (design && wide() && !reduce) {
      const r = design.getBoundingClientRect(); // 0 as it enters from below, 1 as it leaves at the top
      design.style.setProperty("--p", clamp((innerHeight - r.top) / (innerHeight + r.height), 0, 1).toFixed(4));
    }
    if (site && !reduce && wide()) {
      const p = progress(site);
      site.style.setProperty("--p", p.toFixed(4));
      site.querySelectorAll(".shot").forEach((img) => {
        const view = img.parentElement, max = img.offsetHeight - view.clientHeight;
        img.style.setProperty("--sy", (-Math.max(0, max) * p).toFixed(1) + "px");
      });
    }
    for (const im of bands) {
      const r = im.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) continue;
      const k = clamp((innerHeight - r.top) / (innerHeight + r.height), 0, 1);
      im.style.setProperty("--oy", (15 + k * 70).toFixed(1) + "%");
    }
    for (const t of tilts) {
      t.x = lerp(t.x, t.tx, 0.09); t.y = lerp(t.y, t.ty, 0.09);
      if (Math.abs(t.x) + Math.abs(t.y) < 0.0005 && !t.tx && !t.ty) { t.el.style.transform = ""; continue; }
      const W = t.el.offsetWidth, a = 3 * Math.min(1, 420 / Math.max(W, 1)); // big photos barely lean, small ones a little more
      t.el.style.transform = `perspective(${Math.max(1400, W * 3).toFixed(0)}px) rotateY(${(t.x * a).toFixed(3)}deg) rotateX(${(-t.y * a).toFixed(3)}deg)`;
      if (t.fr) { t.fr.style.setProperty("--fx", (-t.x * 6).toFixed(2) + "px"); t.fr.style.setProperty("--fy", (-t.y * 6).toFixed(2) + "px"); }
    }
    if (stage) {
      stageT.x = lerp(stageT.x, stageT.tx, 0.06); stageT.y = lerp(stageT.y, stageT.ty, 0.06);
      stage.style.setProperty("--mx", stageT.x.toFixed(4)); stage.style.setProperty("--my", stageT.y.toFixed(4));
    }
    if (nimg && fine) {
      const vx = np.tx - np.x;
      np.x = lerp(np.x, np.tx, 0.12); np.y = lerp(np.y, np.ty, 0.12); np.r = lerp(np.r, clamp(vx * 0.08, -12, 12), 0.1);
      nimg.style.setProperty("--nx", np.x.toFixed(1) + "px"); nimg.style.setProperty("--ny", np.y.toFixed(1) + "px"); nimg.style.setProperty("--nr", np.r.toFixed(2) + "deg");
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  addEventListener("resize", sizeFrames);

  // ---- film card: opens the film in a large player over the page; the player loads only on click ----
  const films = $$("[data-yt-open], [data-ig-open]");
  if (films.length) {
    const vl = document.createElement("div");
    vl.className = "vl"; vl.setAttribute("role", "dialog"); vl.setAttribute("aria-modal", "true"); vl.setAttribute("aria-label", "video");
    vl.innerHTML = `<div class="vl-box"></div><button class="vl-x mono" type="button">${T.close} ✕</button><a class="vl-ig mono" target="_blank" rel="noopener" hidden>${T.igopen} ↗</a>`;
    document.body.appendChild(vl);
    const box = vl.querySelector(".vl-box"), igLink = vl.querySelector(".vl-ig");
    let opener = null;
    const close = () => { vl.classList.remove("open"); box.innerHTML = ""; igLink.hidden = true; document.documentElement.style.overflow = ""; opener?.focus?.(); };
    films.forEach((b) => b.addEventListener("click", () => {
      opener = b;
      const f = document.createElement("iframe");
      const ig = b.dataset.igOpen;
      // reels: Instagram's own embed, loaded only on click; a link below opens the reel on Instagram itself
      f.src = ig ? `https://www.instagram.com/reel/${ig}/embed/` : `https://www.youtube-nocookie.com/embed/${b.dataset.ytOpen}?autoplay=1&rel=0&modestbranding=1&playsinline=1`;
      f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen"; f.allowFullscreen = true; f.title = b.getAttribute("aria-label") || document.title;
      vl.classList.toggle("vl--ig", !!ig); igLink.hidden = !ig; if (ig) igLink.href = `https://www.instagram.com/stingray.fit/reel/${ig}/`;
      box.appendChild(f); vl.classList.add("open"); document.documentElement.style.overflow = "hidden"; vl.querySelector(".vl-x").focus();
    }));
    vl.querySelector(".vl-x").onclick = close;
    vl.addEventListener("click", (e) => { if (e.target === vl) close(); });
    addEventListener("keydown", (e) => { if (e.key === "Escape" && vl.classList.contains("open")) close(); });
  }

  // ---- lightbox for every image marked data-lb ----
  const lbItems = $$("[data-lb]");
  if (lbItems.length) {
    const lb = document.createElement("div");
    lb.className = "lb"; lb.setAttribute("role", "dialog"); lb.setAttribute("aria-modal", "true"); lb.setAttribute("aria-label", LANG === "en" ? "gallery" : "galerija");
    lb.innerHTML = `<img alt=""><button class="lb-x mono" type="button">${T.close} ✕</button><button class="lb-p" type="button" aria-label="previous">←</button><button class="lb-n" type="button" aria-label="next">→</button><span class="lb-c mono"></span>`;
    document.body.appendChild(lb);
    const im = lb.querySelector("img"), cnt = lb.querySelector(".lb-c");
    let cur = 0, opener = null;
    const show = (i) => {
      cur = (i + lbItems.length) % lbItems.length;
      const src = lbItems[cur].querySelector("img");
      im.src = src.currentSrc || src.src; im.alt = src.alt;
      cnt.textContent = `${String(cur + 1).padStart(2, "0")} / ${String(lbItems.length).padStart(2, "0")}`;
    };
    const open = (i, el) => { opener = el; show(i); lb.classList.add("open"); lb.querySelector(".lb-x").focus(); document.documentElement.style.overflow = "hidden"; };
    const close = () => { lb.classList.remove("open"); document.documentElement.style.overflow = ""; opener?.focus?.(); };
    lbItems.forEach((el, i) => {
      el.tabIndex = 0; el.setAttribute("role", "button");
      el.addEventListener("click", (e) => { e.preventDefault(); open(i, el); });
      el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(i, el); } });
    });
    lb.querySelector(".lb-x").onclick = close;
    lb.querySelector(".lb-p").onclick = () => show(cur - 1);
    lb.querySelector(".lb-n").onclick = () => show(cur + 1);
    lb.addEventListener("click", (e) => { if (e.target === lb) close(); });
    addEventListener("keydown", (e) => {
      if (!lb.classList.contains("open")) return;
      if (e.key === "Escape") close(); else if (e.key === "ArrowLeft") show(cur - 1); else if (e.key === "ArrowRight") show(cur + 1);
    });
    let sx = null;
    lb.addEventListener("touchstart", (e) => { sx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener("touchend", (e) => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1)); sx = null; });
  }
  // ---- chapter eyebrow (wide screens): one fixed indicator that follows the story ----
  // The number counts to the new chapter, the lit bar glides to its segment and the chapter title
  // slides out and back in, word by word. Narrow screens keep the inline eyebrow above each chapter.
  const chapters = $$(".story .ch"), storyEl = document.querySelector(".story");
  if (chapters.length && storyEl) {
    const N = chapters.length, wideMQ = matchMedia("(min-width: 861px)");
    const titles = chapters.map((c) => c.querySelector(".ch-title > span:last-child")?.textContent.trim() || "");
    const figs = $$(".story .m");
    const hud = document.createElement("div");
    hud.className = "ch-hud"; hud.setAttribute("aria-hidden", "true");
    hud.style.setProperty("--n", N); hud.style.setProperty("--k", 0);
    hud.innerHTML = `<div class="hud-eye mono"><span class="hud-n">01</span><span class="hud-track"><i class="hud-fill"></i>${"<u></u>".repeat(N)}<b class="hud-pill"></b></span></div><div class="hud-title"></div>`;
    document.body.appendChild(hud);
    const nEl = hud.querySelector(".hud-n"), tEl = hud.querySelector(".hud-title");
    const pad = (v) => String(v).padStart(2, "0");
    let cur = -1, shown = 1, numRaf = 0, token = 0, ticking = false;

    const words = (text) => text.split(/\s+/).filter(Boolean).flatMap((w, i, a) => {
      const hw = document.createElement("span"); hw.className = "hw";
      const s = document.createElement("span"); s.textContent = w; hw.appendChild(s);
      return i < a.length - 1 ? [hw, document.createTextNode(" ")] : [hw];
    });
    const inner = () => [...tEl.querySelectorAll(".hw > span")];
    const setInstant = (idx) => {
      token++; cancelAnimationFrame(numRaf);
      shown = idx + 1; nEl.textContent = pad(shown); tEl.replaceChildren(...words(titles[idx]));
    };
    const countTo = (to) => {
      cancelAnimationFrame(numRaf);
      const from = shown;
      if (reduce || from === to) { shown = to; nEl.textContent = pad(to); return; }
      const t0 = performance.now(), dur = 520 + Math.abs(to - from) * 90;
      const step = (t) => {
        const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
        shown = Math.round(from + (to - from) * e); nEl.textContent = pad(shown);
        if (p < 1) numRaf = requestAnimationFrame(step);
      };
      numRaf = requestAnimationFrame(step);
    };
    const swapTitle = (idx) => {
      const mine = ++token, old = inner();
      const put = () => {
        tEl.replaceChildren(...words(titles[idx]));
        if (!reduce) inner().forEach((s, i) => s.animate([{ transform: "translateY(110%)" }, { transform: "translateY(0)" }], { duration: 640, delay: i * 45, easing: "cubic-bezier(.2,.7,.2,1)", fill: "backwards" }));
      };
      if (reduce || !old.length) return put();
      Promise.all(old.map((s, i) => s.animate([{ transform: "translateY(0)" }, { transform: "translateY(-110%)" }], { duration: 300, delay: i * 25, easing: "cubic-bezier(.5,0,.8,.4)", fill: "forwards" }).finished))
        .then(() => { if (mine === token) put(); }).catch(() => {});
    };
    const place = () => { // the fixed box lines up with the title column of the story grid
      const r = storyEl.getBoundingClientRect(), col = (r.width - 11 * 24) / 12;
      hud.style.setProperty("--hx", r.left + "px"); hud.style.setProperty("--hw", col * 4 + 3 * 24 + "px");
    };
    const update = () => {
      ticking = false;
      if (!wideMQ.matches) return;
      const line = innerHeight * 0.42;
      let idx = -1;
      chapters.forEach((c, i) => { if (c.getBoundingClientRect().top <= line) idx = i; });
      let visible = idx >= 0 && chapters[N - 1].getBoundingClientRect().bottom > innerHeight * 0.3;
      if (visible) { // step aside while a wide picture or video passes behind it
        const h = hud.getBoundingClientRect();
        visible = !figs.some((f) => { const b = f.getBoundingClientRect(); return b.bottom > h.top - 24 && b.top < h.bottom + 24 && b.right > h.left - 24 && b.left < h.right + 24; });
      }
      if (idx >= 0 && idx !== cur) {
        const first = cur < 0;
        cur = idx; hud.style.setProperty("--k", idx);
        if (first || !visible) setInstant(idx); else { countTo(idx + 1); swapTitle(idx); }
      }
      hud.classList.toggle("on", visible);
    };
    const sync = () => { document.body.classList.toggle("has-hud", wideMQ.matches); hud.hidden = !wideMQ.matches; place(); update(); };
    addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    addEventListener("resize", () => { place(); update(); });
    wideMQ.addEventListener("change", sync);
    sync();
  }
})();
