/* BridgePoint scroll storytelling.
   Built on native browser features only (IntersectionObserver, position: sticky),
   so touch scrolling stays native on phones and there are no third-party scripts.
   Visitors who ask their device for reduced motion get a calm, static page. */
(() => {
  const root = document.documentElement;
  const main = document.querySelector("main");
  if (!main) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Reading progress bar */
  const bar = document.createElement("div");
  bar.className = "scroll-progress";
  bar.setAttribute("aria-hidden", "true");
  document.body.appendChild(bar);

  /* Each top-level section is a "page" in the story */
  const scenes = [...main.children].filter((el) => el.matches("section, article"));
  const pageBg = getComputedStyle(document.body).backgroundColor;
  scenes.forEach((s, i) => {
    s.classList.add("scene");
    if (i === 0 || !s.previousElementSibling || !s.previousElementSibling.matches("section, article")) s.classList.add("scene-first");
    if (getComputedStyle(s).backgroundColor === "rgba(0, 0, 0, 0)") s.style.backgroundColor = pageBg;
    s.style.zIndex = String(i + 1);
  });

  /* Sticky in-page menu: keep linked sections clear of it and highlight where you are */
  const pageNav = main.querySelector(".country-nav, nav.beige");
  const setOffset = () => root.style.setProperty("--snap-offset", (pageNav && getComputedStyle(pageNav).position === "sticky" ? pageNav.offsetHeight : 0) + "px");
  setOffset();
  window.addEventListener("resize", setOffset);
  if (pageNav && "IntersectionObserver" in window) {
    const links = [...pageNav.querySelectorAll('a[href^="#"]')];
    const byId = new Map(links.map((a) => [a.getAttribute("href").slice(1), a]));
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        links.forEach((a) => a.classList.remove("is-active"));
        const a = byId.get(e.target.id);
        if (a) a.classList.add("is-active");
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    byId.forEach((_, id) => { const t = document.getElementById(id); if (t) spy.observe(t); });
  }

  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const max = root.scrollHeight - innerHeight;
      bar.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
      if (!reduce) recede();
    });
  };
  window.addEventListener("scroll", onScroll, { passive: true });

  if (reduce || !("IntersectionObserver" in window)) { onScroll(); return; }
  root.classList.add("motion");

  /* Progressive reveal: the smallest meaningful blocks fade and rise into place, staggered */
  const candidates = new Set(main.querySelectorAll(
    ".wrap > *, .split > *, .grid > *, .grid-3 > *, .grid-4 > *, .stats > *, .steps > li, .prose > *, .tw-grid > *, .tw-base, .tw figcaption, .actions > *"
  ));
  const skip = (el) => el.closest(".bp-reveal") || el.matches("script, style, nav");
  const items = [...candidates].filter((el) => !skip(el) && ![...candidates].some((o) => o !== el && el.contains(o)));
  const groupCount = new Map();
  items.forEach((el) => {
    const n = groupCount.get(el.parentElement) || 0;
    groupCount.set(el.parentElement, n + 1);
    el.style.setProperty("--d", Math.min(n * 80, 400) + "ms");
    el.classList.add("rv");
    if (el.matches(".photo, .media") || el.querySelector(":scope > img")) el.classList.add("rv-media");
  });
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
  items.forEach((el) => io.observe(el));

  /* Page turn: as the next section slides up over this one, this one settles back slightly */
  function recede() {
    for (let i = 0; i < scenes.length - 1; i++) {
      const inner = scenes[i].firstElementChild;
      if (!inner || scenes[i].offsetHeight > innerHeight * 3) continue;
      const nextTop = scenes[i + 1].getBoundingClientRect().top;
      const p = Math.min(1, Math.max(0, 1 - nextTop / innerHeight));
      inner.style.transform = p ? `scale(${1 - 0.05 * p})` : "";
      inner.style.opacity = p ? String(1 - 0.45 * p) : "";
    }
  }
  onScroll();
})();

/* Living founder portrait: a slow "breathing" zoom, a soft moving light and a gentle tilt that
   follows the pointer. If a short clip exists at the video's data-src, it fades in over the photo. */
(() => {
  const fig = document.querySelector(".living-portrait");
  if (!fig || !document.documentElement.classList.contains("motion")) return;
  const frame = fig.querySelector(".lp-frame");
  const video = fig.querySelector(".lp-video");
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) { if (video && !video.paused) video.pause(); return; }
    if (video && !video.src && video.dataset.src) {
      video.addEventListener("canplay", () => { fig.classList.add("has-video"); video.play().catch(() => {}); }, { once: true });
      video.addEventListener("error", () => video.remove(), { once: true });
      video.src = video.dataset.src; video.load();
    } else if (video && fig.classList.contains("has-video")) video.play().catch(() => {});
  }, { threshold: 0.35 });
  io.observe(fig);
  if (matchMedia("(hover: hover)").matches) {
    frame.addEventListener("pointermove", (ev) => {
      const r = frame.getBoundingClientRect();
      const x = (ev.clientX - r.left) / r.width - 0.5, y = (ev.clientY - r.top) / r.height - 0.5;
      frame.style.setProperty("--ry", (x * 6).toFixed(2) + "deg");
      frame.style.setProperty("--rx", (-y * 6).toFixed(2) + "deg");
    });
    frame.addEventListener("pointerleave", () => { frame.style.removeProperty("--ry"); frame.style.removeProperty("--rx"); });
  }
})();

/* Draw the bridge arc when the closing section comes into view */
(() => {
  const xp = document.querySelector(".xp");
  if (!xp || !document.documentElement.classList.contains("motion")) return;
  const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { xp.classList.add("xp-in"); o.disconnect(); } }, { threshold: 0.25 });
  o.observe(xp);
})();

/* Show the header when scrolling up or near the top; tuck it away when reading down */
(() => {
  const head = document.querySelector(".site-head");
  if (!head) return;
  const menu = head.querySelector("details.menu");
  const root = document.documentElement;
  let lastY = scrollY, ticking = false;
  const apply = () => {
    const y = scrollY, menuOpen = menu && menu.open;
    const tuck = !menuOpen && y > head.offsetHeight * 2 && y > lastY + 4;
    const show = menuOpen || y < head.offsetHeight * 2 || y < lastY - 4;
    if (tuck) head.classList.add("is-tucked"); else if (show) head.classList.remove("is-tucked");
    root.style.setProperty("--head-offset", head.classList.contains("is-tucked") ? "0px" : head.offsetHeight + "px");
    if (Math.abs(y - lastY) > 4) lastY = y;
    ticking = false;
  };
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(apply); } }, { passive: true });
  addEventListener("resize", apply);
  if (menu) menu.addEventListener("toggle", apply);
  apply();
})();

/* The build-up: steps light up one by one as you scroll, the line fills and the counter ticks over */
(() => {
  const track = document.querySelector(".jy-track");
  if (!track) return;
  const steps = [...track.querySelectorAll(".jy-step")];
  const now = document.querySelector(".jy-now");
  const motion = document.documentElement.classList.contains("motion");
  if (!motion) { steps.forEach((s) => s.classList.add("is-on")); track.style.setProperty("--jy-p", "100%"); return; }
  let ticking = false, last = -1;
  const update = () => {
    ticking = false;
    const mark = innerHeight * 0.6;
    let current = -1;
    steps.forEach((s, i) => { const on = s.getBoundingClientRect().top + 20 < mark; s.classList.toggle("is-on", on); if (on) current = i; });
    steps.forEach((s, i) => s.classList.toggle("is-current", i === current));
    const first = steps[0].getBoundingClientRect().top, lastS = steps[steps.length - 1].getBoundingClientRect().top;
    const p = Math.min(1, Math.max(0, (mark - first) / Math.max(1, lastS - first)));
    track.style.setProperty("--jy-p", (p * 100).toFixed(1) + "%");
    const n = Math.max(1, current + 1);
    if (now && n !== last) { now.textContent = String(n).padStart(2, "0"); now.animate?.([{ transform: "translateY(10px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 380, easing: "cubic-bezier(.2,.7,.2,1)" }); last = n; }
  };
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  addEventListener("resize", update);
  update();
})();

/* Photos that come to life: load the clip only when the photo is on screen, use a lighter file on
   small screens, fade it in over the still once it is actually playing, and pause it when it scrolls
   away. The clip is fetched whole and played from memory, which works on hosts that don't stream
   video. If the browser won't autoplay video (for example an iPhone in Low Power Mode, or Safari set
   to never autoplay), the same movement plays as an animated image instead. Stays a still photo for
   reduced motion or data-saver mode. */
(() => {
  const figs = document.querySelectorAll(".live-media");
  if (!figs.length || !document.documentElement.classList.contains("motion")) return;
  if (navigator.connection && navigator.connection.saveData) return;
  const small = () => matchMedia("(max-width: 760px)").matches;
  const useImage = (fig, v) => {
    if (fig.dataset.fallback) return;
    fig.dataset.fallback = "1";
    const src = (small() && v.dataset.animSmall) || v.dataset.anim;
    if (v.isConnected) v.remove();
    if (!src) return;
    const img = new Image();
    img.className = "live-video"; img.alt = ""; img.setAttribute("aria-hidden", "true");
    img.onload = () => { fig.appendChild(img); requestAnimationFrame(() => fig.classList.add("is-live")); };
    img.src = src;
  };
  const start = (fig, v) => {
    const url = (small() && v.dataset.srcSmall) || v.dataset.src;
    v.dataset.loading = "1";
    v.muted = true; v.defaultMuted = true; v.setAttribute("muted", ""); v.playsInline = true;
    let playing = false;
    v.addEventListener("playing", () => { playing = true; fig.classList.add("is-live"); }, { once: true });
    fetch(url).then((r) => { if (!r.ok) throw new Error(r.status); return r.blob(); })
      .then((b) => { v.src = URL.createObjectURL(b.type ? b : new Blob([b], { type: "video/mp4" })); return v.play(); })
      .catch(() => useImage(fig, v));
    setTimeout(() => { if (!playing) useImage(fig, v); }, 4000);
  };
  const io = new IntersectionObserver((entries) => {
    entries.forEach(({ target: fig, isIntersecting }) => {
      const v = fig.querySelector("video.live-video");
      if (!v) return;
      if (!isIntersecting) { v.pause(); return; }
      if (!v.dataset.loading) start(fig, v); else if (v.src) v.play().catch(() => {});
    });
  }, { threshold: 0.2 });
  figs.forEach((f) => io.observe(f));
})();

/* Flipbook photos: the page plays a short movement by drawing frames from one sheet of stills onto a
   canvas, blending smoothly between them. Works in every browser, with no video or animated-image
   support needed. Plays only while on screen; stays a still photo for reduced motion or data saver. */
(() => {
  const books = document.querySelectorAll(".flipbook[data-frames]");
  if (!books.length || !document.documentElement.classList.contains("motion")) return;
  if (navigator.connection && navigator.connection.saveData) return;
  books.forEach((box) => {
    const n = +box.dataset.count, cols = +box.dataset.cols, fps = +box.dataset.fps || 5;
    let sheet, canvas, ctx, fw, fh, running = false, visible = false, t0 = 0;
    const size = () => {
      const r = box.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(r.width * d); canvas.height = Math.round(r.height * d);
    };
    const draw = (now) => {
      if (!visible) { running = false; return; }
      const t = ((now - t0) / 1000) * fps, i = Math.floor(t) % n, a = t - Math.floor(t);
      const k = a * a * (3 - 2 * a);
      const frame = (j, alpha) => {
        ctx.globalAlpha = alpha;
        const sx = (j % cols) * fw, sy = Math.floor(j / cols) * fh;
        const cr = canvas.width / canvas.height, fr = fw / fh;
        let w = fw, h = fh, x = sx, y = sy;
        if (cr > fr) { h = fw / cr; y += (fh - h) / 2; } else { w = fh * cr; x += (fw - w) / 2; }
        ctx.drawImage(sheet, x, y, w, h, 0, 0, canvas.width, canvas.height);
      };
      frame(i, 1); frame((i + 1) % n, k);
      requestAnimationFrame(draw);
    };
    const start = () => {
      if (running || !sheet) return;
      running = true; requestAnimationFrame(draw);
    };
    const load = () => {
      const src = (box.dataset.framesSmall && matchMedia("(max-width: 760px)").matches) ? box.dataset.framesSmall : box.dataset.frames;
      sheet = new Image();
      sheet.decoding = "async";
      sheet.onload = () => {
        fw = sheet.naturalWidth / cols; fh = sheet.naturalHeight / Math.ceil(n / cols);
        canvas = document.createElement("canvas");
        canvas.className = "flip-canvas"; canvas.setAttribute("aria-hidden", "true");
        ctx = canvas.getContext("2d");
        box.appendChild(canvas); size();
        addEventListener("resize", size);
        t0 = performance.now();
        start();
        requestAnimationFrame(() => box.classList.add("is-live"));
      };
      sheet.onerror = () => { sheet = null; };
      sheet.src = src;
    };
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (!visible) return;
      if (!sheet) load(); else start();
    }, { threshold: 0.15 }).observe(box);
  });
})();

/* Moving photos: hold still for visitors who ask their device for reduced motion */
(() => {
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  document.querySelectorAll(".photo-video video").forEach((v) => { v.removeAttribute("autoplay"); v.pause(); });
})();
