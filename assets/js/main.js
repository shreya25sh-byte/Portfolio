/* Shreya Hirpathak: portfolio interactions (no dependencies) */

// ---- Edit these to your real links ------------------------------------
const CONFIG = {
  email: "shreya.hirpathak@gmail.com",
  linkedin: "https://www.linkedin.com/in/shreya-hirpathak-a72b21220/",
  resume: "assets/Shreya_Hirpathak_Resume.pdf",
};
// ------------------------------------------------------------------------

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
const lerp = (a, b, t) => a + (b - a) * t;

/* ---------- Config wiring ---------- */
$$("[data-email]").forEach((a) => {
  a.href = `mailto:${CONFIG.email}`;
  if (a.dataset.email === "text") a.textContent = CONFIG.email;
});
$$("[data-linkedin]").forEach((a) => (a.href = CONFIG.linkedin));
$$("[data-resume]").forEach((a) => (a.href = CONFIG.resume));

/* ---------- Toast ---------- */
const toast = (() => {
  const el = document.createElement("div");
  el.className = "toast";
  el.setAttribute("role", "status");
  document.body.appendChild(el);
  let t;
  return (msg) => {
    el.textContent = msg;
    el.classList.add("is-on");
    clearTimeout(t);
    t = setTimeout(() => el.classList.remove("is-on"), 2600);
  };
})();

$$("[data-copy-email]").forEach((b) =>
  b.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(CONFIG.email);
      toast("Email copied. Talk soon ✳");
    } catch {
      window.location.href = `mailto:${CONFIG.email}`;
    }
  })
);

/* ---------- Reader number in the masthead: a real visit count ----------
   One hit per browser session on a free public counter (Abacus); the number is kept for the rest of the visit so reloads
   and page changes don't count again. If the counter can't be reached, the masthead just keeps showing the year. */
{
  const COUNTER = "https://abacus.jasoncameron.dev/hit/zine-issue03-k7q2/readers";
  const show = (n) => $$("[data-reader]").forEach((el) => {
    el.innerHTML = `You’re reader <em class="masthead__reader is-new">#${n.toLocaleString()}</em>`;
  });
  let n = 0;
  try { n = +sessionStorage.getItem("sh-reader") || 0; } catch {}
  const whenLoaded = (fn) => {
    if (document.documentElement.classList.contains("is-loaded")) fn();
    else new MutationObserver((_, o) => { if (document.documentElement.classList.contains("is-loaded")) { o.disconnect(); setTimeout(fn, 500); } })
      .observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  };
  // ask the counter, with one retry (free counters are sometimes slow to wake up)
  const ask = (tries) => {
    const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 8000);
    return fetch(COUNTER, { signal: ctl.signal, cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d) => { clearTimeout(tm); const v = Math.round(+d.value); return v > 0 ? v : Promise.reject("bad"); })
      .catch((e) => (tries > 1 ? new Promise((res) => setTimeout(res, 1500)).then(() => ask(tries - 1)) : Promise.reject(e)));
  };
  if (n) show(n);
  else if ($("[data-reader]")) {
    ask(2)
      .then((v) => {
        try { sessionStorage.setItem("sh-reader", String(v)); localStorage.setItem("sh-reader-last", String(v)); } catch {}
        whenLoaded(() => show(v));   // on the first visit, the number stamps in once the loader clears
      })
      .catch(() => {
        // counter unreachable (offline, or blocked by an ad/tracker blocker): a returning reader still sees their own number
        let last = 0; try { last = +localStorage.getItem("sh-reader-last") || 0; } catch {}
        if (last) whenLoaded(() => show(last));
      });
  }
}

/* ---------- Loader (home, once per session) ---------- */
const loader = $(".loader");
if (loader) {
  let seen = false;
  try { seen = sessionStorage.getItem("sh-loaded") === "1"; } catch {}
  if (seen || reduced) {
    loader.remove();
    document.documentElement.classList.add("is-loaded");
  } else {
    const num = $(".loader__count", loader);
    const bar = $(".loader__bar i", loader);
    // starts at 1,900 (the real sample was 1,910) and keeps ticking as the page opens, like recruitment still running
    const from = 1900, rate = 22;                                  // participants per second
    const dur = 1400, t0 = performance.now();
    let done = false;
    const tick = (t) => {
      const el = (t - t0) / 1000, p = Math.min(1, (t - t0) / dur);
      num.textContent = Math.floor(from + el * rate).toLocaleString();
      bar.style.transform = `scaleX(${1 - Math.pow(1 - p, 3)})`;
      if (p >= 1 && !done) {
        done = true;
        setTimeout(() => {
          loader.classList.add("is-done");
          document.documentElement.classList.add("is-loaded");
          try { sessionStorage.setItem("sh-loaded", "1"); } catch {}
          setTimeout(() => loader.remove(), 1000);
        }, 250);
      }
      if (loader.isConnected) requestAnimationFrame(tick);         // never stops counting while it is on screen
    };
    requestAnimationFrame(tick);
  }
} else {
  document.documentElement.classList.add("is-loaded");
}

/* ---------- Nav ---------- */
const nav = $(".nav");
if (nav) {
  let lastY = window.scrollY;
  const onScroll = () => {
    const y = window.scrollY;
    nav.classList.toggle("is-scrolled", y > 20);
    nav.classList.toggle("is-hidden", y > lastY && y > 400 && !nav.classList.contains("is-open"));
    lastY = y;
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  const toggle = $(".nav__toggle", nav);
  toggle?.addEventListener("click", () => {
    const open = nav.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", open);
    document.body.style.overflow = open ? "hidden" : "";
  });
  $$(".nav__links a", nav).forEach((a) =>
    a.addEventListener("click", () => {
      nav.classList.remove("is-open");
      toggle?.setAttribute("aria-expanded", "false");
      document.body.style.overflow = "";
    })
  );
}

/* ---------- Scroll progress ---------- */
const progress = $(".progress");
if (progress) {
  const upd = () => {
    const h = document.documentElement.scrollHeight - innerHeight;
    progress.style.transform = `scaleX(${h > 0 ? scrollY / h : 0})`;
  };
  addEventListener("scroll", upd, { passive: true });
  upd();
}

/* ---------- Split text + reveal ---------- */
$$(".split").forEach((el) => {
  const walk = (node) => {
    [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((w) => {
          if (!w) return;
          if (/^\s+$/.test(w)) { frag.appendChild(document.createTextNode(w)); return; }
          const o = document.createElement("span");
          o.className = "word";
          const i = document.createElement("span");
          i.textContent = w;
          o.appendChild(i);
          frag.appendChild(o);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) walk(n);
    });
  };
  walk(el);
  $$(".word > span", el).forEach((s, i) => (s.style.transitionDelay = `${i * 45}ms`));
});

const io = new IntersectionObserver(
  (entries) =>
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add("is-in");
        e.target.dispatchEvent(new CustomEvent("reveal"));
        io.unobserve(e.target);
      }
    }),
  { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
);
const startReveals = () => $$(".reveal, .split, .cover, [data-count], [data-animate]").forEach((el) => io.observe(el));
if (document.documentElement.classList.contains("is-loaded") || !loader) startReveals();
else {
  const mo = new MutationObserver(() => {
    if (document.documentElement.classList.contains("is-loaded")) { mo.disconnect(); startReveals(); }
  });
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
}

/* ---------- Count up ---------- */
$$("[data-count]").forEach((el) =>
  el.addEventListener("reveal", () => {
    const end = parseFloat(el.dataset.count);
    const dec = (el.dataset.count.split(".")[1] || "").length;
    const fmt = (v) => v.toLocaleString(undefined, { minimumFractionDigits: dec, maximumFractionDigits: dec });
    if (reduced) { el.firstChild.textContent = fmt(end); return; }
    const t0 = performance.now(), d = 1600;
    const f = (t) => {
      const p = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - p, 4);
      el.firstChild.textContent = fmt(e * end);
      if (p < 1) requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  })
);

/* ---------- Magnetic buttons ---------- */
if (finePointer && !reduced) {
  $$("[data-magnetic]").forEach((b) => {
    b.addEventListener("pointermove", (e) => {
      const r = b.getBoundingClientRect();
      const x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
      b.style.transform = `translate(${x * 0.25}px, ${y * 0.35}px)`;
    });
    b.addEventListener("pointerleave", () => {
      b.style.transition = "transform .6s cubic-bezier(.22,1,.36,1), background .25s, color .25s, border-color .25s";
      b.style.transform = "";
      setTimeout(() => (b.style.transition = ""), 600);
    });
  });
}

/* ---------- Hero: rotating questions ---------- */
const QUESTIONS = [
  "why do technicians dread the HMI screen?",
  "what makes a parent trust a lock they can't see?",
  "who feels like they belong in a makerspace?",
  "how do you get a crew to care about a robot?",
  "why don't people who game own gaming chairs?",
  "what would you do if this button didn't exist?",
  "what happened the last time that went wrong?",
];
const askEl = $(".hero__ask-q");
if (askEl) {
  let qi = 0;
  const type = async () => {
    const q = QUESTIONS[qi % QUESTIONS.length];
    if (reduced) { askEl.textContent = q; qi++; setTimeout(type, 3800); return; }
    for (let i = 0; i <= q.length; i++) { askEl.textContent = q.slice(0, i); await new Promise((r) => setTimeout(r, 26)); }
    await new Promise((r) => setTimeout(r, 2400));
    for (let i = q.length; i >= 0; i -= 2) { askEl.textContent = q.slice(0, i); await new Promise((r) => setTimeout(r, 12)); }
    qi++;
    type();
  };
  type();
}

$$(".note-pin button").forEach((b) =>
  b.addEventListener("click", (e) => {
    e.stopPropagation();
    const pin = b.parentElement;
    const open = !pin.classList.contains("is-open");
    $$(".note-pin").forEach((p) => p.classList.remove("is-open"));
    pin.classList.toggle("is-open", open);
    b.setAttribute("aria-expanded", open);
  })
);
document.addEventListener("click", () => $$(".note-pin.is-open").forEach((p) => p.classList.remove("is-open")));

/* ---------- Work list: filter + hover preview ---------- */
$$(".filters .chip").forEach((chip) =>
  chip.addEventListener("click", () => {
    $$(".filters .chip").forEach((c) => c.setAttribute("aria-pressed", c === chip));
    const f = chip.dataset.filter;
    $$(".work__item").forEach((it) => it.classList.toggle("is-dim", f !== "all" && !it.dataset.tags.split(" ").includes(f)));
  })
);
const preview = $(".work-preview");
if (preview && finePointer) {
  let px = 0, py = 0, cx = 0, cy = 0;
  const imgs = {};
  $$(".work__item").forEach((it) => {
    const img = document.createElement("img");
    img.src = it.dataset.img; img.alt = "";
    preview.appendChild(img);
    imgs[it.dataset.id] = img;
    const link = $(".work__link", it);
    link.style.setProperty("--c", `var(--${it.dataset.id})`);
    link.addEventListener("pointerenter", () => {
      if (it.classList.contains("is-dim")) return;
      Object.values(imgs).forEach((i) => i.classList.remove("is-on"));
      img.classList.add("is-on");
      preview.classList.add("is-on");
    });
    link.addEventListener("pointerleave", () => preview.classList.remove("is-on"));
  });
  addEventListener("pointermove", (e) => { px = e.clientX; py = e.clientY; });
  const loop = () => {
    cx = lerp(cx, px, 0.12); cy = lerp(cy, py, 0.12);
    const rot = Math.max(-8, Math.min(8, (px - cx) * 0.08));
    preview.style.transform = `translate(${cx + 30}px, ${cy - 140}px) rotate(${rot}deg) scale(${preview.classList.contains("is-on") ? 1 : 0.85})`;
    requestAnimationFrame(loop);
  };
  loop();
}

/* ---------- Process dial ---------- */
const steps = $$(".process__step");
if (steps.length) {
  const arc = $(".process__dial .arc");
  const num = $(".process__dial-label b");
  const name = $(".process__dial-label span");
  const C = 2 * Math.PI * 140;
  if (arc) { arc.style.strokeDasharray = C; arc.style.strokeDashoffset = C; }
  const sio = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const i = steps.indexOf(e.target);
        steps.forEach((s, j) => s.classList.toggle("is-active", j === i));
        if (arc) arc.style.strokeDashoffset = C * (1 - (i + 1) / steps.length);
        if (num) num.textContent = `0${i + 1}`;
        if (name) name.textContent = e.target.dataset.name;
      }),
    { rootMargin: "-45% 0px -45% 0px" }
  );
  steps.forEach((s) => sio.observe(s));
}

/* ---------- Affinity board ---------- */
const board = $(".board");
if (board) {
  const notes = $$(".sticky", board);
  const labels = $$(".cluster-label", board);
  const isDesktop = () => innerWidth > 820;
  let z = 10;

  const scatter = () => {
    if (!isDesktop()) return;
    board.classList.remove("is-clustered");
    const W = board.clientWidth - 200, H = board.clientHeight - 150;
    notes.forEach((n, i) => {
      const col = i % 5, row = Math.floor(i / 5);
      const x = (col / 4) * W * 0.92 + Math.random() * 40;
      const y = row * (H / 2.1) + 20 + Math.random() * 60;
      n.style.left = `${Math.max(8, Math.min(W, x))}px`;
      n.style.top = `${Math.max(8, Math.min(H, y))}px`;
      n.style.transform = `rotate(${(Math.random() * 10 - 5).toFixed(1)}deg)`;
    });
  };

  const cluster = () => {
    if (!isDesktop()) return;
    board.classList.add("is-clustered");
    const groups = {};
    notes.forEach((n) => (groups[n.dataset.theme] ||= []).push(n));
    const keys = labels.map((l) => l.dataset.theme);
    const colW = board.clientWidth / keys.length;
    keys.forEach((k, ci) => {
      const lab = labels[ci];
      lab.style.left = `${ci * colW + 16}px`;
      lab.style.top = "18px";
      lab.style.width = `${colW - 32}px`;
      (groups[k] || []).forEach((n, ri) => {
        n.style.left = `${ci * colW + (colW - 190) / 2 + ri * 6}px`;
        n.style.top = `${60 + ri * 118}px`;
        n.style.transform = `rotate(${(ri % 2 ? 1.5 : -1.5)}deg)`;
        n.style.zIndex = ++z;
      });
    });
  };

  // drag
  notes.forEach((n) => {
    n.setAttribute("data-cursor", "Drag");
    let sx, sy, ox, oy, id;
    n.addEventListener("pointerdown", (e) => {
      if (!isDesktop()) return;
      id = e.pointerId;
      n.setPointerCapture(id);
      n.classList.add("is-dragging");
      n.style.zIndex = ++z;
      sx = e.clientX; sy = e.clientY;
      ox = parseFloat(n.style.left) || 0; oy = parseFloat(n.style.top) || 0;
      n.style.transform = "rotate(0deg) scale(1.05)";
    });
    n.addEventListener("pointermove", (e) => {
      if (e.pointerId !== id || !n.classList.contains("is-dragging")) return;
      const maxX = board.clientWidth - n.offsetWidth, maxY = board.clientHeight - n.offsetHeight;
      n.style.left = `${Math.max(0, Math.min(maxX, ox + e.clientX - sx))}px`;
      n.style.top = `${Math.max(0, Math.min(maxY, oy + e.clientY - sy))}px`;
    });
    const end = () => {
      if (!n.classList.contains("is-dragging")) return;
      n.classList.remove("is-dragging");
      n.style.transform = `rotate(${(Math.random() * 6 - 3).toFixed(1)}deg)`;
      id = null;
    };
    n.addEventListener("pointerup", end);
    n.addEventListener("pointercancel", end);
  });

  $("[data-board='cluster']")?.addEventListener("click", cluster);
  $("[data-board='scatter']")?.addEventListener("click", scatter);
  scatter();
  let rt;
  addEventListener("resize", () => {
    clearTimeout(rt);
    rt = setTimeout(() => (board.classList.contains("is-clustered") ? cluster() : scatter()), 200);
  });
}

/* ---------- Local clock ---------- */
$$("[data-clock]").forEach((el) => {
  const upd = () =>
    (el.textContent = new Intl.DateTimeFormat("en-US", {
      hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata", hour12: true,
    }).format(new Date()) + " IST");
  upd();
  setInterval(upd, 30000);
});
$$("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));

/* ---------- Easter egg: press ? ---------- */
addEventListener("keydown", (e) => {
  if (e.key === "?" && !/input|textarea/i.test(document.activeElement.tagName)) {
    toast("Q: " + QUESTIONS[Math.floor(Math.random() * QUESTIONS.length)]);
  }
});

/* ==========================================================================
   Case study
   ========================================================================== */

/* TOC active state */
const tocLinks = $$(".toc a");
if (tocLinks.length) {
  const map = new Map(tocLinks.map((a) => [a.getAttribute("href").slice(1), a]));
  const tio = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (e.isIntersecting) {
          tocLinks.forEach((a) => a.classList.remove("is-active"));
          map.get(e.target.id)?.classList.add("is-active");
        }
      }),
    { rootMargin: "-30% 0px -60% 0px" }
  );
  map.forEach((_, id) => { const s = document.getElementById(id); if (s) tio.observe(s); });
}

/* Lightbox */
const figs = $$(".fig__frame");
if (figs.length) {
  const lb = document.createElement("div");
  lb.className = "lightbox";
  lb.setAttribute("role", "dialog");
  lb.setAttribute("aria-modal", "true");
  lb.setAttribute("aria-label", "Image preview");
  lb.innerHTML = '<img alt=""><p></p><button aria-label="Close"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>';
  document.body.appendChild(lb);
  let last;
  const close = () => { lb.classList.remove("is-on"); last?.focus(); };
  figs.forEach((f) => {
    f.setAttribute("tabindex", "0");
    f.setAttribute("role", "button");
    f.setAttribute("data-cursor", "Zoom");
    const img = $("img", f);
    f.setAttribute("aria-label", `Enlarge: ${img.alt}`);
    const open = () => {
      last = f;
      $("img", lb).src = img.currentSrc || img.src;
      $("img", lb).alt = img.alt;
      $("p", lb).textContent = f.closest("figure")?.querySelector("figcaption")?.textContent.trim() || img.alt;
      lb.classList.add("is-on");
      $("button", lb).focus();
    };
    f.addEventListener("click", open);
    f.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
  });
  lb.addEventListener("click", close);
  addEventListener("keydown", (e) => { if (e.key === "Escape" && lb.classList.contains("is-on")) close(); });
}

/* DFAM: acoustic chart */
const chart = $("#spl-chart");
if (chart) {
  const DATA = [
    ["Hexagonal Honeycomb", 58.3, [62, 50, 63]],
    ["Body-Centered Cubic", 59.7, [60, 59, 60]],
    ["Fluorite", 64.4, [64, 64, 65]],
    ["Diamond", 65.7, [65, 65, 67]],
    ["Face-Centered Cubic", 68.0, [69, 68, 70]],
    ["IsoTruss", 73.0, [71, 70, 73]],
  ];
  const BASE = 69.7, MIN = 50, MAX = 76;
  const zone = document.createElement("div");
  zone.className = "chart__refzone";
  const ref = document.createElement("div");
  ref.className = "chart__ref";
  ref.innerHTML = "<span>No lattice · 69.7 dB</span>";
  zone.appendChild(ref);
  const rows = DATA.map(([name, avg, reads]) => {
    const r = document.createElement("div");
    r.className = "bar-row " + (avg < BASE ? "is-good" : "is-bad");
    r.innerHTML = `<span class="bar-row__label">${name}</span><div class="bar-row__track" title="Readings: ${reads.join(", ")} dB"><div class="bar-row__fill"></div></div><span class="bar-row__val"></span>`;
    chart.appendChild(r);
    return { r, avg };
  });
  chart.appendChild(zone);
  let mode = "abs";
  const draw = (animate = true) => {
    rows.forEach(({ r, avg }) => {
      const fill = $(".bar-row__fill", r), val = $(".bar-row__val", r);
      if (mode === "abs") {
        fill.style.left = "0%";
        fill.style.width = animate ? `${((avg - MIN) / (MAX - MIN)) * 100}%` : "0%";
        val.textContent = `${avg.toFixed(1)} dB`;
      } else {
        const d = avg - BASE;
        const basePct = ((BASE - MIN) / (MAX - MIN)) * 100;
        const w = (Math.abs(d) / (MAX - MIN)) * 100;
        fill.style.left = `${d < 0 ? basePct - w : basePct}%`;
        fill.style.width = `${w}%`;
        val.textContent = `${d > 0 ? "+" : ""}${d.toFixed(1)} dB`;
      }
    });
    ref.style.left = `${((BASE - MIN) / (MAX - MIN)) * 100}%`;
  };
  draw(false);
  chart.addEventListener("reveal", () => draw(true));
  $$("[data-chart-mode]").forEach((b) =>
    b.addEventListener("click", () => {
      mode = b.dataset.chartMode;
      $$("[data-chart-mode]").forEach((x) => x.setAttribute("aria-pressed", x === b));
      draw(true);
    })
  );
}

/* Calidus: task analysis explorer */
const explorer = $("#task-explorer");
if (explorer) {
  const TASKS = {
    "Switch on": {
      "Physical load": "Physical effort to flip the switch and the same effort again for shutdown.",
      "Cognitive load": "Simple action, minimal mental effort, but a shutdown procedure has to be followed.",
      "Emotional level": "Routine, familiar task.",
      "Possible error": "Misaligned power switch → delay in starting experiments, loss of data or experiment integrity.",
      "Root cause": "Lack of clear labeling; inadequate shutdown instructions.",
    },
    "Load samples": {
      "Physical load": "Placing containers in designated areas, possibly lifting equipment.",
      "Cognitive load": "Basic organization skills.",
      "Emotional level": "Double-checking placement to make sure there's no mistake.",
      "Possible error": "Misplacement or incorrect arrangement → potential degradation of stored medicines.",
      "Root cause": "Lack of proper organization; insufficient training on equipment usage.",
    },
    "Set up": {
      "Physical load": "Requires manual adjustments on the panel.",
      "Cognitive load": "Concentrating on temperature / humidity settings and intervals.",
      "Emotional level": "Pressure to know exactly which setting the experiment needs and to be precise.",
      "Possible error": "Incorrect temperature/humidity; a confusing HMI → compromised experiment integrity.",
      "Root cause": "Lack of attention to detail, amplified by an unclear interface.",
    },
    "Observe": {
      "Physical load": "Regularly checking displays or gauges for readings.",
      "Cognitive load": "Tracking progress even when it isn't easily visible.",
      "Emotional level": "Constantly alert, watching for small changes and tweaks.",
      "Possible error": "Failing to record data accurately or to notice fluctuations → misinterpreted results.",
      "Root cause": "Lack of proper monitoring protocols.",
    },
    "Retrieve": {
      "Possible error": "Difficulty locating specific medicines.",
      "Impact": "Delay in retrieval.",
      "Root cause": "Inadequate labeling or storage system.",
    },
  };
  const tabs = $(".tabs", explorer.closest(".widget"));
  const render = (k) => {
    explorer.innerHTML = Object.entries(TASKS[k])
      .map(([h, p]) => `<div class="${/error|root|impact/i.test(h) ? "is-risk" : ""}"><h4 class="h-5">${h}</h4><p>${p}</p></div>`)
      .join("");
  };
  Object.keys(TASKS).forEach((k, i) => {
    const b = document.createElement("button");
    b.textContent = k;
    b.setAttribute("role", "tab");
    b.setAttribute("aria-selected", i === 0);
    b.addEventListener("click", () => {
      $$("button", tabs).forEach((x) => x.setAttribute("aria-selected", x === b));
      render(k);
    });
    tabs.appendChild(b);
  });
  render(Object.keys(TASKS)[0]);
}

/* IDETC: research phases stepper */
const stepper = $("#phase-stepper");
if (stepper) {
  const PHASES = [
    ["Survey & segment", "Survey 1,910 students & collect demographic data", "Designed and administered a two-round survey to 1,910 first-year engineering students to collect baseline self-efficacy data alongside demographic information: gender, first-generation status and race/ethnicity."],
    ["Build the MSES", "Existing scales fell short, so I built one", "SEED, EMSE, ISE and CESES were designed for broad engineering contexts and miss the process of making. I developed the Makerspace Self-Efficacy Scale (MSES) to capture the full breadth of skills in a making project."],
    ["Validate", "Validate the MSES", "Confirmatory Factor Analysis (CFA) on 1,190+ responses across two independent student cohorts validated 16 of the 17 items (94%) and confirmed a stable four-domain structure."],
    ["Pre / post", "Collect pre & post self-efficacy data", "A second round captured student self-efficacy before and after the cornerstone makerspace project, enabling direct measurement of change in each domain."],
    ["Correlate", "Connect confidence to background", "Item response theory (IRT) isolated 2 background factors that call for system-level improvement, not individual fixes: the kind of finding that changes how a space is designed."],
  ];
  const panel = $(".stepper-panel");
  PHASES.forEach(([short, title, body], i) => {
    const b = document.createElement("button");
    b.setAttribute("role", "tab");
    b.setAttribute("aria-selected", i === 0);
    b.innerHTML = `<b>PHASE 0${i + 1}</b><span>${short}</span>`;
    b.addEventListener("click", () => {
      $$("button", stepper).forEach((x) => x.setAttribute("aria-selected", x === b));
      panel.innerHTML = `<h3 class="h-4">${title}</h3><p>${body}</p>`;
      panel.animate?.([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 400, easing: "ease-out" });
    });
    stepper.appendChild(b);
  });
  panel.innerHTML = `<h3 class="h-4">${PHASES[0][1]}</h3><p>${PHASES[0][2]}</p>`;
}

/* Totsecure: lock demo */
function initLockDemo(lockdemo) {
  const btn = $(".ld__btn", lockdemo), icon = $(".ld__icon", lockdemo), state = $(".ld__state", lockdemo), hint = $(".ld__hint", lockdemo);
  const log = $(".lockdemo__log", lockdemo), ringC = $(".ld__ring .rf", lockdemo);
  const ICON_LOCK = '<svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
  const ICON_UNLOCK = '<svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.5-2"/></svg>';
  const C = 377, HOLD = 700;
  let locked = true, raf, t0;
  ringC.style.strokeDasharray = C; ringC.style.strokeDashoffset = C;
  const addLog = (m) => {
    const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    const el = document.createElement("span"); el.textContent = `${time}  ${m}`;
    log.prepend(el); while (log.children.length > 3) log.lastChild.remove();
  };
  const setState = (l, quiet) => {
    locked = l;
    icon.innerHTML = l ? ICON_LOCK : ICON_UNLOCK;
    lockdemo.classList.toggle("is-unlocked", !l);
    state.textContent = l ? "Locked" : "Unlocked";
    hint.textContent = l ? "Press and hold to unlock" : "Press and hold to lock";
    btn.setAttribute("aria-label", `${hint.textContent} the knife drawer`);
    if (!quiet) addLog(l ? "locked · hook engaged over the pin" : "unlocked · hook released, an adult can open");
    if (!quiet && !l) confetti(60);
  };
  const start = (e) => {
    e.preventDefault(); t0 = performance.now();
    const f = (t) => {
      const p = Math.min(1, (t - t0) / HOLD);
      ringC.style.strokeDashoffset = C * (1 - p);
      if (p < 1) raf = requestAnimationFrame(f);
      else { ringC.style.strokeDashoffset = C; setState(!locked); }
    };
    raf = requestAnimationFrame(f);
  };
  const cancel = () => { cancelAnimationFrame(raf); ringC.style.strokeDashoffset = C; };
  btn.addEventListener("pointerdown", start);
  btn.addEventListener("pointerup", cancel);
  btn.addEventListener("pointerleave", cancel);
  btn.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setState(!locked); } });
  $$("[data-ldv]", lockdemo).forEach((b) => b.addEventListener("click", () => {
    $$("[data-ldv]", lockdemo).forEach((x) => x.setAttribute("aria-pressed", x === b));
    lockdemo.classList.toggle("is-int", b.dataset.ldv === "int");
  }));
  setState(true, true);
  addLog("device connected · battery 87%");
}
if ($("#lockdemo")) initLockDemo($("#lockdemo"));

/* Totsecure: donuts + bars */
$$(".donut").forEach((d) =>
  d.addEventListener("reveal", () => {
    const v = parseFloat(d.dataset.value);
    $(".fg", d).style.strokeDashoffset = 289 * (1 - v / 100);
  })
);
$$(".hbars").forEach((h) =>
  h.addEventListener("reveal", () => $$(".hbar", h).forEach((b, i) => setTimeout(() => ($("i", b).style.width = `${b.dataset.value}%`), i * 80)))
);

/* Veneze: sequential compression demo */
const compress = $("#compress");
if (compress) {
  const bands = $$(".seg-band", compress).reverse(); // ankle → thigh
  const leg = $(".leg", compress);
  const playBtn = $("[data-compress='play']", compress);
  const speed = $("#c-speed", compress), inten = $("#c-int", compress);
  const speedOut = $("#c-speed-out", compress), intOut = $("#c-int-out", compress);
  let playing = false, timer, idx = 0;
  const tick = () => {
    bands.forEach((b, i) => b.classList.toggle("is-on", i <= idx));
    const k = 0.88 - (inten.value - 1) * 0.03;
    bands.forEach((b, i) => (b.style.transform = i <= idx ? `scaleX(${k})` : ""));
    idx = (idx + 1) % (bands.length + 1);
    if (idx === 0) bands.forEach((b) => { b.classList.remove("is-on"); b.style.transform = ""; });
    timer = setTimeout(tick, 900 - speed.value * 120);
  };
  const toggle = () => {
    playing = !playing;
    leg.classList.toggle("is-playing", playing);
    playBtn.textContent = playing ? "Pause cycle" : "Run compression cycle";
    playBtn.setAttribute("aria-pressed", playing);
    if (playing) tick();
    else { clearTimeout(timer); }
  };
  playBtn.addEventListener("click", toggle);
  const out = () => {
    speedOut.textContent = ["", "Gentle", "Slow", "Steady", "Brisk", "Fast"][speed.value];
    intOut.textContent = `Level ${inten.value}`;
  };
  speed.addEventListener("input", out);
  inten.addEventListener("input", out);
  out();
}

/* ==========================================================================
   v2: fun layer
   ========================================================================== */

/* Hero letters lean toward the cursor */
const heroTitle = $(".hero__title");
if (heroTitle && finePointer && !reduced) {
  $$(".word > span", heroTitle).forEach((w) => {
    const txt = w.textContent;
    w.textContent = "";
    [...txt].forEach((c) => {
      const s = document.createElement("span");
      s.className = "ch";
      s.textContent = c;
      w.appendChild(s);
    });
  });
  const chars = $$(".ch", heroTitle);
  let raf;
  heroTitle.addEventListener("pointermove", (e) => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      chars.forEach((c) => {
        const r = c.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        const d = Math.hypot(dx, dy), k = Math.max(0, 1 - d / 160);
        c.style.transform = k ? `translate(${(-dx / d) * k * 10 || 0}px, ${-k * 14}px) rotate(${(dx / 160) * k * -12}deg)` : "";
      });
    });
  });
  heroTitle.addEventListener("pointerleave", () => chars.forEach((c) => { c.style.transform = ""; }));
}

/* Click bursts of research glyphs */
const GLYPHS = ["?", "!", "why?", "how?", "✳", "?", "who?"];
const burst = (x, y, n = 9) => {
  if (reduced) return;
  for (let i = 0; i < n; i++) {
    const g = document.createElement("span");
    g.className = "burst";
    g.textContent = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
    document.body.appendChild(g);
    const a = (Math.PI * 2 * i) / n + Math.random() * 0.6, v = 70 + Math.random() * 90;
    g.animate(
      [
        { transform: `translate(${x}px, ${y}px) translate(-50%, -50%) scale(.4)`, opacity: 1 },
        { transform: `translate(${x + Math.cos(a) * v}px, ${y + Math.sin(a) * v - 30}px) translate(-50%, -50%) rotate(${(Math.random() - 0.5) * 60}deg) scale(1)`, opacity: 0 },
      ],
      { duration: 900 + Math.random() * 400, easing: "cubic-bezier(.22,1,.36,1)" }
    ).onfinish = () => g.remove();
  }
};
$$(".stamp-spin").forEach((sp) => {
  const go = (e) => { e.stopPropagation(); sp.classList.add("is-fast"); setTimeout(() => sp.classList.remove("is-fast"), 1200); confetti(30); };
  sp.addEventListener("click", go);
  sp.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(e); } });
});

/* Logo: spin on click */
$$(".logo").forEach((l) =>
  l.addEventListener("click", () => {
    l.classList.remove("is-spin");
    void l.offsetWidth;
    l.classList.add("is-spin");
  })
);

/* Confetti of sticky-note colours */
const confetti = (n = 70) => {
  if (reduced) return;
  const cols = ["#ff3fa4", "#1f5fd6", "#ffe14d", "#e8590c", "#0b8a78", "#111111"];
  for (let i = 0; i < n; i++) {
    const c = document.createElement("i");
    c.className = "confetti";
    c.style.background = cols[i % cols.length];
    (document.querySelector("dialog[open]") || document.body).appendChild(c);
    const x = Math.random() * innerWidth, drift = (Math.random() - 0.5) * 200, rot = Math.random() * 720;
    c.animate(
      [
        { transform: `translate(${x}px, -20px) rotate(0deg)`, opacity: 1 },
        { transform: `translate(${x + drift}px, ${innerHeight + 40}px) rotate(${rot}deg)`, opacity: 0.9 },
      ],
      { duration: 1800 + Math.random() * 1400, delay: Math.random() * 300, easing: "cubic-bezier(.3,.6,.5,1)" }
    ).onfinish = () => c.remove();
  }
};

/* Secret: type "hire" anywhere */
let typed = "";
addEventListener("keydown", (e) => {
  if (/input|textarea/i.test(document.activeElement.tagName) || e.key.length !== 1) return;
  typed = (typed + e.key.toLowerCase()).slice(-4);
  if (typed === "hire") {
    confetti();
    toast("Excellent decision. My email is one click away ✳");
  }
});

/* Mini self-efficacy survey */
const LIK = ["Completely uncertain", "Uncertain", "Somewhat uncertain", "Somewhat certain", "Certain", "Completely certain"];
$$(".likert").forEach((form) => {
  const qs = $$(".likert__q", form);
  const answers = {};
  qs.forEach((q) => {
    const scale = $(".likert__scale", q);
    for (let v = 1; v <= 6; v++) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = v;
      b.setAttribute("aria-pressed", "false");
      b.setAttribute("aria-label", `${v} of 6 (${LIK[v - 1]}): ${q.querySelector("p").textContent}`); b.title = LIK[v - 1];
      b.addEventListener("click", (e) => {
        answers[q.dataset.domain] = v;
        $$("button", scale).forEach((x) => x.setAttribute("aria-pressed", x === b));
        const r = b.getBoundingClientRect();
        if (v >= 5) burst(r.left + r.width / 2, r.top, 5);
        if (Object.keys(answers).length === qs.length) done();
        void e;
      });
      scale.appendChild(b);
    }
  });
  const done = () => {
    const vals = Object.values(answers), avg = vals.reduce((a, b) => a + b, 0) / vals.length;
    const res = $(".likert__result", form);
    const top = Object.entries(answers).sort((a, b) => b[1] - a[1])[0][0];
    const label = avg >= 5.2 ? "Fearless maker" : avg >= 4 ? "Confident tinkerer" : avg >= 2.8 ? "Curious builder" : "Future maker (everyone starts here)";
    res.innerHTML =
      `<span class="mono muted">Your result</span><b>${label} · ${avg.toFixed(1)}/6</b>` +
      Object.entries(answers).map(([k, v]) => `<div class="likert__bar"><span>${k}</span><i style="--w:0%"></i><span>${v}</span></div>`).join("") +
      `<p class="likert__note">Strongest domain: ${top}. This is how a Likert scale turns a feeling into data. These items come from the real 17-item MSES, answered on its 6-point certainty scale.</p>`;
    form.classList.add("is-done");
    requestAnimationFrame(() => requestAnimationFrame(() => $$(".likert__bar", res).forEach((b, i) => ($("i", b).style.setProperty("--w", `${(vals[i] / 6) * 100}%`)))));
    if (avg >= 5) confetti(40);
  };
});

/* 30-second version */
const panel = $(".tldr-panel");
if (panel) {
  const open = () => { panel.classList.add("is-on"); panel.setAttribute("aria-hidden", "false"); $(".tldr-close", panel).focus(); };
  const close = () => { panel.classList.remove("is-on"); panel.setAttribute("aria-hidden", "true"); $(".tldr-fab")?.focus(); };
  $$("[data-tldr]").forEach((b) => b.addEventListener("click", open));
  $(".tldr-close", panel).addEventListener("click", close);
  panel.addEventListener("click", (e) => { if (e.target === panel) close(); });
  $$("a", panel).forEach((a) => a.addEventListener("click", close));
  addEventListener("keydown", (e) => { if (e.key === "Escape" && panel.classList.contains("is-on")) close(); });
}

/* Godrej: funnel */
$$(".funnel").forEach((f) =>
  f.addEventListener("reveal", () => $$(".funnel__row", f).forEach((r, i) => setTimeout(() => ($("i", r).style.width = `${r.dataset.value}%`), i * 250)))
);

/* Godrej: benchmark grid */
$$(".bench").forEach((b) => {
  const out = $(".bench-count b", b.parentElement);
  const btns = $$("button", b);
  btns.forEach((x, i) => {
    x.style.transitionDelay = `${i * 40}ms`;
    x.addEventListener("click", () => {
      x.style.transitionDelay = "0ms";
      x.setAttribute("aria-pressed", x.getAttribute("aria-pressed") !== "true");
      if (out) out.textContent = btns.filter((y) => y.getAttribute("aria-pressed") === "true").length;
    });
  });
});

/* ==========================================================================
   v4: more fun
   ========================================================================== */

/* Images with a fallback (e.g. About photo not added yet) */
$$("img[data-fallback]").forEach((img) => {
  const swap = () => { if (img.src.indexOf(img.dataset.fallback) === -1) img.src = img.dataset.fallback; };
  img.addEventListener("error", swap);
  if (img.complete && img.naturalWidth === 0) swap();
});

/* Polaroid stack: click to shuffle */
$$(".stack").forEach((stack) => {
  const rots = [-7, 5, -3, 8, -5];
  const layout = () =>
    $$(".polaroid", stack).forEach((p, i, all) => {
      const depth = all.length - 1 - i;
      p.style.setProperty("--rot", `${rots[i % rots.length]}deg`);
      p.style.setProperty("--tx", `${depth * 6}px`);
      p.style.setProperty("--ty", `${depth * 4}px`);
      p.style.zIndex = i;
    });
  layout();
  const shuffle = () => {
    const top = $(".polaroid:last-child", stack);
    if (!top || top.classList.contains("is-out")) return;
    top.classList.add("is-out");
    setTimeout(() => {
      stack.prepend(top);
      top.classList.remove("is-out");
      layout();
    }, reduced ? 0 : 420);
  };
  const next = $("#stack-next"), count = $("#stack-count"), total = $$(".polaroid", stack).length;
  let n = 1;
  const step = () => { if ($(".polaroid:last-child", stack)?.classList.contains("is-out")) return; shuffle(); n = (n % total) + 1; if (count) count.textContent = `${n} / ${total}`; };
  if (next) next.addEventListener("click", step);
  stack.setAttribute("tabindex", "0");
  stack.setAttribute("role", "button");
  stack.addEventListener("click", step);
  stack.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); step(); } });
});

/* Draggable stickers */
$$(".sticker").forEach((st) => {
  st.setAttribute("data-cursor", "Drag");
  let sx, sy, ox, oy, id = null;
  st.addEventListener("pointerdown", (e) => {
    id = e.pointerId; st.setPointerCapture(id); st.classList.add("is-dragging");
    const par = st.offsetParent.getBoundingClientRect(), r = st.getBoundingClientRect();
    ox = r.left - par.left; oy = r.top - par.top; sx = e.clientX; sy = e.clientY;
    st.style.left = `${ox}px`; st.style.top = `${oy}px`; st.style.right = "auto"; st.style.bottom = "auto";
  });
  st.addEventListener("pointermove", (e) => {
    if (e.pointerId !== id) return;
    st.style.left = `${ox + e.clientX - sx}px`; st.style.top = `${oy + e.clientY - sy}px`;
  });
  const end = () => { if (id === null) return; id = null; st.classList.remove("is-dragging"); st.style.setProperty("--r", `${(Math.random() * 16 - 8).toFixed(1)}deg`); };
  st.addEventListener("pointerup", end);
  st.addEventListener("pointercancel", end);
});

/* Sparkle trail behind the cursor */
if (finePointer && !reduced) {
  const cols = ["#7ff0ff", "#a99bff", "#e3ecfb"];
  let last = 0;
  addEventListener("pointermove", (e) => {
    const now = performance.now();
    if (now - last < 90) return;
    last = now;
    const s = document.createElement("i");
    s.className = "spark";
    s.style.background = cols[Math.floor(Math.random() * cols.length)];
    document.body.appendChild(s);
    const dx = (Math.random() - 0.5) * 30, dy = 10 + Math.random() * 24;
    s.animate(
      [{ transform: `translate(${e.clientX}px, ${e.clientY}px) scale(1)`, opacity: 0.9 },
       { transform: `translate(${e.clientX + dx}px, ${e.clientY + dy}px) scale(0)`, opacity: 0 }],
      { duration: 700, easing: "ease-out" }
    ).onfinish = () => s.remove();
  }, { passive: true });
}

/* Method chips: jump to the section and flash it */
$$(".method").forEach((m) =>
  m.addEventListener("click", () => {
    const t = document.querySelector(m.getAttribute("href"));
    if (!t) return;
    setTimeout(() => { t.classList.remove("is-flash"); void t.offsetWidth; t.classList.add("is-flash"); }, 450);
  })
);

/* Experience tabs */
$$(".xp-tabs button").forEach((b) =>
  b.addEventListener("click", () => {
    $$(".xp-tabs button").forEach((x) => x.setAttribute("aria-selected", x === b));
    $$(".xp-list").forEach((l) => (l.hidden = l.dataset.panel !== b.dataset.xp));
  })
);

/* ==========================================================================
   Redesigned interfaces
   ========================================================================== */

/* Calidus HMI */
const hmi = $("#hmi");
if (hmi) {
  const st = { t: 25, h: 60, st: 25, sh: 60, cond: "ICH long-term" };
  const ARC = 251.3; // length of the 180° arc (r=80)
  $$(".arc-val, .arc-bg, .arc-band", hmi).forEach((p) => (p.style.strokeDasharray = ARC));
  const ranges = { t: [10, 45], h: [20, 90] };
  const bandOf = { t: 2, h: 5 };
  const pos = (k, v) => (v - ranges[k][0]) / (ranges[k][1] - ranges[k][0]);
  const drawBand = (k) => {
    const band = $(`.gauge[data-g="${k}"] [data-band]`, hmi);
    const sp = k === "t" ? st.st : st.sh, b = bandOf[k];
    const a = pos(k, sp - b), z = pos(k, sp + b);
    band.style.strokeDasharray = `0 ${a * ARC} ${(z - a) * ARC} ${ARC}`;
  };
  const render = () => {
    ["t", "h"].forEach((k) => {
      const v = st[k], sp = k === "t" ? st.st : st.sh;
      $(`[data-v="${k}"]`, hmi).textContent = v.toFixed(1);
      $(`[data-s="${k}"]`, hmi).textContent = sp;
      $(`.gauge[data-g="${k}"] .arc-val`, hmi).style.strokeDashoffset = ARC * (1 - pos(k, v));
    });
    const ok = Math.abs(st.t - st.st) <= 2 && Math.abs(st.h - st.sh) <= 5;
    const state = $("#hmi-state");
    state.textContent = ok ? "Stable" : "Stabilising";
    state.classList.toggle("is-warn", !ok);
    $("#hmi-cond").textContent = st.cond;
    $("#hmi-cond-sub").textContent = `${st.st} °C / ${st.sh} %RH`;
  };
  drawBand("t"); drawBand("h"); render();
  setInterval(() => {
    st.t += (st.st - st.t) * 0.12 + (Math.random() - 0.5) * 0.15;
    st.h += (st.sh - st.h) * 0.12 + (Math.random() - 0.5) * 0.6;
    render();
    const d = new Date();
    $("#hmi-clock").textContent = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }, 900);

  // nav
  $$(".hmi__nav button", hmi).forEach((b) =>
    b.addEventListener("click", () => {
      $$(".hmi__nav button", hmi).forEach((x) => x.setAttribute("aria-selected", x === b));
      $$(".hmi__view", hmi).forEach((v) => v.classList.toggle("is-on", v.dataset.view === b.dataset.v));
    })
  );
  // presets + sliders
  const ti = $("#hmi-t"), hi = $("#hmi-h");
  const outs = () => { $("#hmi-t-out").textContent = ti.value; $("#hmi-h-out").textContent = hi.value; };
  let pendingCond = st.cond;
  $$(".presets button", hmi).forEach((b) =>
    b.addEventListener("click", () => {
      $$(".presets button", hmi).forEach((x) => x.setAttribute("aria-pressed", x === b));
      if (b.dataset.p !== "custom") {
        const [t, h, name] = b.dataset.p.split(",");
        ti.value = t; hi.value = h; pendingCond = name;
      } else pendingCond = "Custom study";
      outs();
    })
  );
  [ti, hi].forEach((i) => i.addEventListener("input", () => {
    $$(".presets button", hmi).forEach((x) => x.setAttribute("aria-pressed", x.dataset.p === "custom"));
    pendingCond = "Custom study"; outs();
  }));
  // hold to apply
  const ap = $("#hmi-apply"), fill = $("i", ap), label = $("span", ap);
  let raf, t0;
  const apply = () => {
    st.st = +ti.value; st.sh = +hi.value; st.cond = pendingCond;
    drawBand("t"); drawBand("h"); render();
    label.textContent = "Applied ✓";
    setTimeout(() => { label.textContent = "Hold to apply"; fill.style.transform = "scaleX(0)"; }, 1400);
  };
  const start = (e) => {
    e.preventDefault(); t0 = performance.now();
    const f = (t) => { const p = Math.min(1, (t - t0) / 800); fill.style.transform = `scaleX(${p})`; if (p < 1) raf = requestAnimationFrame(f); else apply(); };
    raf = requestAnimationFrame(f);
  };
  const cancel = () => { cancelAnimationFrame(raf); if (label.textContent === "Hold to apply") fill.style.transform = "scaleX(0)"; };
  ap.addEventListener("pointerdown", start);
  ap.addEventListener("pointerup", cancel);
  ap.addEventListener("pointerleave", cancel);
  ap.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); apply(); } });
  // toggles
  $$(".toggle", hmi).forEach((t) => t.addEventListener("click", () => t.setAttribute("aria-checked", t.getAttribute("aria-checked") !== "true")));
  // 24h chart
  const svg = $("#hmi-chart");
  const W = 600, H = 180, N = 48;
  const series = (base, amp, lo, hi2, seed) => Array.from({ length: N }, (_, i) => base + Math.sin(i / 5 + seed) * amp + Math.sin(i * 1.7 + seed) * amp * 0.3)
    .map((v, i) => `${(i / (N - 1)) * W},${H - ((v - lo) / (hi2 - lo)) * H}`).join(" ");
  svg.innerHTML =
    `<g stroke="rgba(170,230,240,.08)">${[0.25, 0.5, 0.75].map((y) => `<line x1="0" x2="${W}" y1="${y * H}" y2="${y * H}"/>`).join("")}</g>` +
    `<polyline fill="none" stroke="#a99bff" stroke-width="2" points="${series(60, 2.2, 45, 75, 1)}"/>` +
    `<polyline fill="none" stroke="#7ff0ff" stroke-width="2.5" points="${series(25, 0.6, 20, 30, 0)}"/>`;
}

/* Totsecure app */
const tapp = $("#tapp");
if (tapp) {
  const cards = $$(".lock-card", tapp);
  const log = $("#tapp-log");
  const summary = () => {
    const open = cards.filter((c) => c.classList.contains("is-open"));
    const n = cards.length, locked = n - open.length;
    $("#tapp-count").textContent = `${locked}/${n}`;
    $(".tapp__ring .rf", tapp).style.strokeDashoffset = 188.5 * (1 - locked / n);
    $("#tapp-hero").classList.toggle("is-open", open.length > 0);
    $("#tapp-title").textContent = open.length ? `${open.length} lock${open.length > 1 ? "s" : ""} open` : "Everything's secure";
    $("#tapp-sub").textContent = open.length
      ? `${open.map((c) => $("b", c).textContent).join(", ")} ${open.length > 1 ? "are" : "is"} unlocked.`
      : "All cabinets and doors are locked.";
  };
  cards.forEach((c) => {
    const sw = $(".lk", c), sub = $("small", c);
    sw.addEventListener("click", () => {
      const nowOpen = !c.classList.contains("is-open");
      c.classList.toggle("is-open", nowOpen);
      sw.setAttribute("aria-checked", !nowOpen);
      sub.textContent = sub.textContent.replace(/Locked|Unlocked/, nowOpen ? "Unlocked" : "Locked");
      const row = document.createElement("div");
      const t = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
      row.innerHTML = `<i class="${nowOpen ? "o" : ""}"></i><span>${$("b", c).textContent} ${nowOpen ? "unlocked" : "locked"} by Amy</span><time>${t}</time>`;
      log.prepend(row);
      summary();
    });
  });
  $$(".tapp__tabs button", tapp).forEach((b) =>
    b.addEventListener("click", () => {
      $$(".tapp__tabs button", tapp).forEach((x) => x.setAttribute("aria-selected", x === b));
      $$(".tapp__view", tapp).forEach((v) => v.classList.toggle("is-on", v.dataset.view === b.dataset.t));
    })
  );
  $$(".toggle", tapp).forEach((t) => t.addEventListener("click", () => t.setAttribute("aria-checked", t.getAttribute("aria-checked") !== "true")));
  $("#tapp-clock").textContent = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }).replace(/\s?[AP]M/i, "");
  summary();
}

/* ==========================================================================
   Journey timeline
   ========================================================================== */
const journey = $("#timeline");
if (journey) {
  // Edit this list to update the timeline (oldest → newest)
  const EVENTS = [
    ["extra", "Feb ’19", "Arangetram", "Bharatanatyam debut"],
    ["extra", "Nov ’19", "Dance diploma", "T.M.V, Pune"],
    ["acad", "2020 – 2024", "MIT Institute of Design", "B.Des, Industrial Design"],
    ["extra", "Mar ’21", "Visharad", "Gandharva Mahavidyalaya"],
    ["work", "Jun – Jul ’22", "Chef at Home", "Packaging design · internship"],
    ["cert", "Jul ’22", "Emotional thinking & design psychology", "Udemy"],
    ["work", "Aug – Sep ’22", "Guddee", "Product design · internship"],
    ["extra", "Feb ’23", "Packaging of the World", "Featured design"],
    ["work", "May – Jun ’23", "Godrej & Boyce (Interio)", "Product research · internship"],
    ["extra", "Jun – Jul ’23", "CRY", "Volunteering"],
    ["work", "Jan – Jun ’24", "Therefore Design", "Product & industrial design · internship"],
    ["acad", "2024 – 2026", "Penn State", "M.S., Engineering Design"],
    ["work", "Aug ’24 – now", "Penn State", "Teaching assistant"],
    ["work", "Nov ’24 – now", "Penn State", "Graduate researcher"],
    ["research", "Aug ’25", "ASME IDETC-CIE", "Presentation, Anaheim"],
    ["research", "Apr ’26", "CERS 2026", "Research symposium"],
    ["research", "Aug ’26", "ASME IDETC-CIE", "2nd place Best Paper"],
  ];
  const STEP = 150, PAD = 110, H = 330, MID = 165, AMP = 24;
  const W = PAD * 2 + STEP * (EVENTS.length - 1);
  const yAt = (x) => MID + Math.sin((x - PAD) / 95) * AMP;
  let d = `M0 ${yAt(0)}`;
  for (let x = 8; x <= W; x += 8) d += ` L${x} ${yAt(x).toFixed(1)}`;
  const inner = document.createElement("div");
  inner.className = "journey__inner";
  inner.style.width = `${W}px`;
  inner.innerHTML = `<svg class="wave" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true"><defs><linearGradient id="jgrad" x1="0" x2="1"><stop offset="0" stop-color="#e8590c"/><stop offset=".5" stop-color="#e8308c"/><stop offset="1" stop-color="#1f5fd6"/></linearGradient></defs><path d="${d}"/></svg>`;
  EVENTS.forEach(([type, when, title, sub], i) => {
    const x = PAD + i * STEP, y = yAt(x), up = i % 2 === 0;
    const stem = up ? 40 + (i % 4) * 10 : 36 + (i % 3) * 12;
    const n = document.createElement("div");
    n.className = "jn";
    n.dataset.type = type;
    n.style.left = `${x}px`;
    n.style.top = `${y}px`;
    n.innerHTML =
      `<span class="jn__dot"></span><span class="jn__stem" style="${up ? `bottom:0;height:${stem}px` : `top:0;height:${stem}px`}"></span>` +
      `<div class="jn__card" tabindex="0" style="${up ? `bottom:${stem + 8}px;--lift:-4px` : `top:${stem + 8}px;--lift:4px`}"><small>${when}</small><b>${title}</b><span>${sub}</span></div>`;
    inner.appendChild(n);
  });
  journey.appendChild(inner);
  const path = $(".wave path", journey);
  path.style.setProperty("--len", Math.ceil(path.getTotalLength()));
  io.observe(journey);
  journey.addEventListener("reveal", () => {
    if (reduced) return;
    $$(".jn", journey).forEach((n, i) => n.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 500, delay: 300 + i * 90, fill: "backwards", easing: "ease-out" }));
  });
  // drag to scroll + wheel sideways
  let dx = null, sl = 0;
  journey.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") return; dx = e.clientX; sl = journey.scrollLeft; journey.classList.add("is-drag"); });
  addEventListener("pointermove", (e) => { if (dx !== null) journey.scrollLeft = sl - (e.clientX - dx); });
  addEventListener("pointerup", () => { dx = null; journey.classList.remove("is-drag"); });
  journey.addEventListener("wheel", (e) => {
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      const max = journey.scrollWidth - journey.clientWidth;
      if ((e.deltaY > 0 && journey.scrollLeft < max - 1) || (e.deltaY < 0 && journey.scrollLeft > 0)) { e.preventDefault(); journey.scrollLeft += e.deltaY; }
    }
  }, { passive: false });
  // legend filter
  $$(".journey-legend button").forEach((b) =>
    b.addEventListener("click", () => {
      b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") !== "true");
      const on = $$(".journey-legend button").filter((x) => x.getAttribute("aria-pressed") === "true").map((x) => x.dataset.type);
      $$(".jn", journey).forEach((n) => n.classList.toggle("is-off", !on.includes(n.dataset.type)));
    })
  );
}

/* How I work: Design Jenga (CSS 3D) */
const jenga = $("#jenga");
if (jenga) {
  const tower = $("#jg-tower"), scene = $("#jg-scene"), cap = $("#jg-caption"), scoreEl = $("#jg-score");
  const L = 172, W = 64, H = 36, GAP = 2, LAYERS = 8;
  const CORE = [
    ["", "User interviews", "No real voices, no foundation.", "Calidus: on-site interviews with factory workers and repair technicians.", "User interviews are crucial to design."],
    ["", "Observe users", "You only heard what people say, not what they do.", "Calidus: site visits showed dead spaces and hinges that trap dirt.", "Watching people reveals what they never say."],
    ["", "Define the problem", "Solving the wrong problem, beautifully.", "Totsecure: a brief built on parent injury data before any sketch.", "A clear problem keeps the whole design honest."],
    ["", "Synthesize", "Piles of notes, zero insight.", "Godrej: 90 surveys and 10 interviews into 4 personas and 3 briefs.", "Synthesis turns raw research into decisions."],
    ["", "Personas from research", "Designing for nobody in particular.", "Totsecure: “Amy” came straight from parent survey data.", "Personas built on research keep real users in the room."],
    ["", "Ideate", "One idea is not a choice.", "Calidus: 3 concept directions before choosing one.", "Good design explores many ideas before picking one."],
    ["", "Sketch", "Straight to pixels? Wobbly.", "Totsecure: pages of latch and hinge mechanism sketches.", "Sketching keeps ideas cheap to test and easy to change."],
    ["", "Wireframe", "Skipped the skeleton. It sags.", "Calidus: a 6-screen HMI flow mapped before styling.", "Wireframes get the structure right before the style."],
    ["", "Prototype", "Nothing to put in front of users.", "Totsecure: a working ESP32 lock. Calidus: a 1:5 scale model.", "A prototype is where ideas meet real people."],
    ["", "Usability testing", "Shipped on a hunch. Down it goes.", "Innovation vs habit: 5 real tasks on 2 UI versions, timed.", "Usability testing catches what the team can't see."],
    ["", "Iterate", "First drafts don't hold weight.", "Calidus and Totsecure: I redesigned my own earlier app screens.", "Great design comes from iteration, not first drafts."],
    ["", "Measure outcomes", "No proof it worked.", "MSES: 16 of 17 items validated. Lattices: −11.4 dB, measured.", "Measuring outcomes proves a design actually worked."],
    ["", "Accessibility", "Designed for some, fails for many.", "MSES: found 2 background factors that leave students behind.", "Accessible design works better for everyone."],
    ["", "Competitor scan", "Reinvented a worse wheel.", "Godrej: 17 chairs across 7 brands, benchmarked.", "Knowing the landscape saves you from a worse wheel."],
    ["", "Journey map", "Lost the thread of the experience.", "Calidus: mapped a full stability-testing workflow.", "Journey maps show the whole experience, not one screen."],
    ["", "Clear goals", "No goal, no direction.", "Totsecure: 12 measurable requirements with target values.", "Clear goals give every design decision a direction."],
  ];
  const FLUFF = [
    ["", "Make up data", "Made-up data holds nothing up."], ["", "Ignore your bias", "Blind spots aren't a method."],
    ["", "Cherry-pick data", "Picking the quotes that agree isn't evidence."], ["", "Survey friends", "Polite answers, zero signal."],
    ["", "Skip the test run", "Didn't test the test."], ["", "Copy the competitor", "Their users aren't your users."],
    ["", "Go with the loudest", "Volume isn't validity."], ["", "Design for stereotypes", "Fiction isn't research."],
  ];
  $("#jg-total").textContent = FLUFF.length;
  let ry = 32, dead = false, score = 0, drag = null, moved = false;
  const face = (cls, w, h, tf, content = "") => {
    const f = document.createElement("i");
    f.className = "jf " + cls; f.innerHTML = content;
    Object.assign(f.style, { width: w + "px", height: h + "px", margin: `${-h / 2}px 0 0 ${-w / 2}px`, transform: tf });
    return f;
  };
  const spin = () => (tower.style.transform = `translateY(${LAYERS * H * 0.42}px) rotateX(-24deg) rotateY(${ry}deg)`);
  const say = (html) => (cap.innerHTML = html);
  // after a real step is pulled, let the fall play out, then offer a rebuild over the tower
  const over = $("#jg-over"); let overT;
  const showOver = (proof) => {
    const c = CORE.find((x) => x[3] === proof);
    $("#jg-over-k").textContent = c ? `You pulled ${c[1]}` : "The tower fell";
    $("#jg-over-lesson").textContent = c ? c[4] : "That was a real step. Real steps hold the design up.";
    $("#jg-over-proof").innerHTML = proof ? `<span class="jg-tag mono">Where I learned it</span><span>${proof}</span>` : "";
    clearTimeout(overT); overT = setTimeout(() => { over.hidden = false; requestAnimationFrame(() => over.classList.add("is-on")); }, 1500);
  };
  const hideOver = () => { clearTimeout(overT); over.classList.remove("is-on"); over.hidden = true; };
  const build = () => {
    dead = false; score = 0; scoreEl.textContent = 0;
    jenga.classList.remove("is-down", "is-won"); hideOver();
    const pool = [...CORE.map((c) => [c[0], c[1], c[2], true, c[3]]), ...FLUFF.map((f) => [...f, false, ""])].sort(() => Math.random() - 0.5);
    tower.innerHTML = "";
    for (let li = 0; li < LAYERS; li++) {
      const layer = document.createElement("div");
      layer.className = "jl";
      layer.dataset.base = `translateY(${-li * (H + GAP)}px) rotateY(${li % 2 ? 90 : 0}deg)`;
      layer.style.transform = layer.dataset.base;
      for (let bi = 0; bi < 3; bi++) {
        const [ico, name, why, core, proof] = pool[li * 3 + bi];
        const off = (bi - 1) * (W + GAP);
        const b = document.createElement("button");
        b.type = "button"; b.className = "jb" + (core ? "" : " is-fluff");
        b.dataset.base = `translateX(${off}px)`; b.style.transform = b.dataset.base;
        b.setAttribute("aria-label", `Pull ${name}`);
        Object.assign(b.dataset, { ico, name, why, proof: proof || "", core: core ? 1 : "" });
        const word = `<span>${name}</span>`;
        b.append(
          face("f", W, H, `translateZ(${L / 2}px)`, word), face("f", W, H, `rotateY(180deg) translateZ(${L / 2}px)`, word),
          face("s", L, H, `rotateY(90deg) translateZ(${W / 2}px)`, word), face("s", L, H, `rotateY(-90deg) translateZ(${W / 2}px)`, word),
          face("t", W, L, `rotateX(90deg) translateZ(${H / 2}px)`), face("t", W, L, `rotateX(-90deg) translateZ(${H / 2}px)`));
        const hover = () => !dead && say(proof ? `<b>${name}</b> · ${proof}` : `<b>${name}</b>`);
        b.addEventListener("mouseenter", hover);
        b.addEventListener("focus", hover);
        b.addEventListener("click", () => pull(b, li));
        layer.appendChild(b);
      }
      tower.appendChild(layer);
    }
    say(matchMedia("(hover: none)").matches ? '<span class="mono">Tap a block to read it · tap again to pull · drag to spin</span>' : '<span class="mono">Hover a block · tap to pull · drag to spin</span>');
  };
  const pull = (b, li) => {
    if (dead || moved || b.classList.contains("is-out")) return;
    b.classList.add("is-out");
    b.style.transform = `${b.dataset.base} translateZ(${L * 1.25}px)`;
    if (!b.dataset.core) {
      score++; scoreEl.textContent = score;
      say(`<b>${b.dataset.name}</b> pulled. ${b.dataset.why}`);
      const r = b.getBoundingClientRect(); burst(r.left + r.width / 2, r.top, 5);
      if (score === FLUFF.length) { dead = true; jenga.classList.add("is-won"); say("<b>All 8 bad habits are out.</b> Everything left is a real step holding the design up."); confetti(50); }
      return;
    }
    dead = true;
    say(`<span class="jg-learn"><b>${b.dataset.name}.</b> ${b.dataset.why}</span>`);
    jenga.classList.add("is-wobble");
    showOver(b.dataset.proof);
    setTimeout(() => {
      jenga.classList.remove("is-wobble"); jenga.classList.add("is-down");
      const dir = Math.random() < 0.5 ? -1 : 1;
      $$(".jl", tower).forEach((layer, i) => {
        if (i < li) return;
        const k = i - li + 1;
        layer.style.transform = `${layer.dataset.base} translate3d(${dir * (40 + k * 38)}px, ${li * (H + GAP) * 0.6 + k * 10}px, ${(Math.random() - 0.5) * 80}px) rotateZ(${dir * (35 + k * 14)}deg) rotateX(${(Math.random() - 0.5) * 50}deg)`;
      });
    }, 550);
  };
  // spin: drag, arrows, keyboard
  scene.addEventListener("pointerdown", (e) => { drag = e.clientX; moved = false; });
  window.addEventListener("pointermove", (e) => { if (drag === null) return; const dx = e.clientX - drag; if (Math.abs(dx) > 4) moved = true; ry += dx * 0.5; drag = e.clientX; spin(); });
  window.addEventListener("pointerup", () => { drag = null; setTimeout(() => (moved = false), 0); });
  let three = null;
  $$("[data-rot]", jenga).forEach((b) => b.addEventListener("click", () => { if (three) return three.rotate(+b.dataset.rot); ry += 45 * b.dataset.rot; spin(); }));
  const rebuild = () => { hideOver(); if (three) return three.rebuild(); build(); spin(); };
  $("#jg-rebuild").addEventListener("click", rebuild);
  $("#jg-again").addEventListener("click", rebuild);
  build(); spin();

  // Upgrade to real 3D + physics when the section is near (the CSS tower stays as the fallback)
  const webgl = (() => { try { return !!document.createElement("canvas").getContext("webgl2"); } catch { return false; } })();
  if (webgl) {
    // hold the flat tower back while the 3D one loads, so it never flashes first; it returns only if 3D fails or stalls
    jenga.classList.add("is-loading3d");
    const fallback = () => jenga.classList.remove("is-loading3d");
    const stall = setTimeout(() => { if (!three) fallback(); }, 8000);
    const io3 = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io3.disconnect();
      import(new URL("assets/js/jenga3d.min.js?v=20261224f", document.baseURI).href)
        .then((m) => m.default(jenga, {
          CORE, FLUFF, say,
          onScore: (n) => (scoreEl.textContent = n),
          onEnd: (won, proof) => (won ? confetti(50) : showOver(proof)),
        }))
        .then((api) => { three = api; clearTimeout(stall); jenga.classList.add("is-3d"); jenga.classList.remove("is-loading3d"); })
        .catch(() => { clearTimeout(stall); fallback(); });
    }, { rootMargin: "900px" });
    io3.observe(jenga);
  }
}

/* Autoplay case-study videos only while visible */
$$(".video-frame video").forEach((v) => {
  if (reduced) return;
  new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause())), { threshold: 0.4 }).observe(v);
});

/* Innovation vs habit: muscle-memory test */
function initHabitTest(ht) {
  const screen = $("#ht-screen"), overlay = $("#ht-overlay"), stage = $("#ht-stage"), btn = $("#ht-start"), hint = $("#ht-hint");
  const P = (d, f) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="${f ? "currentColor" : "none"}" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const IC = {
    heart: P('<path d="M12 20.5s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.7a4.3 4.3 0 0 1 7.5 2.8c0 5.6-7.5 10-7.5 10z"/>'),
    heartF: P('<path d="M12 20.5s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.7a4.3 4.3 0 0 1 7.5 2.8c0 5.6-7.5 10-7.5 10z"/>', 1),
    comment: P('<path d="M20.5 11.5a8.5 8.5 0 0 1-12.4 7.6L3.5 20.5l1.4-4.4A8.5 8.5 0 1 1 20.5 11.5z"/>'),
    send: P('<path d="M21 3 10 14M21 3l-6.5 18-4-7.5L3 9.5z"/>'),
    save: P('<path d="M6 3.5h12v17l-6-4.5-6 4.5z"/>'),
    dots: P('<circle cx="5" cy="12" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="19" cy="12" r="1.2" fill="currentColor"/>'),
    home: P('<path d="M3.5 10.5 12 3.5l8.5 7V20a.5.5 0 0 1-.5.5h-5v-6h-6v6H4a.5.5 0 0 1-.5-.5z"/>'),
    search: P('<circle cx="10.5" cy="10.5" r="6.5"/><path d="m20.5 20.5-5.3-5.3"/>'),
    plus: P('<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><path d="M12 8v8M8 12h8"/>'),
    reels: P('<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><path d="M3.5 8.5h17M8 3.5l2.5 5M13.5 3.5l2.5 5"/><path d="m10.5 12 4 2.5-4 2.5z"/>'),
    user: P('<circle cx="12" cy="8.5" r="4"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/>'),
    msg: P('<path d="M4 5.5h16v11H9l-5 4z"/>'),
  };
  const POSTS = [
    ["maya.makes", "Laser-cut lamp, v3 🌙", "linear-gradient(160deg,#5b34e0,#9d7dff 55%,#d9ccff)"],
    ["lab.notes", "Makerspace at 2am", "linear-gradient(200deg,#3b1fa8,#7048e8)"],
    ["ari.prints", "Lattice test #6 printed!", "linear-gradient(140deg,#c9b8ff,#7048e8)"],
    ["dev.dan", "New desk setup", "linear-gradient(170deg,#4a2bc0,#b9a6ff)"],
    ["priya.draws", "Sketchbook, week 12", "linear-gradient(150deg,#7048e8,#3b1fa8 70%)"],
    ["sam.climbs", "Sunday send", "linear-gradient(190deg,#a98bff,#5b34e0)"],
  ];
  const STORIES = ["you", "maya", "lab", "ari", "dan"];
  // Round 2 puts the heart somewhere a real redesign might, one spot per post
  const SPOTS = {
    header: "the header, next to messages",
    rowEnd: "the other end of the action row",
    fab: "a floating button over the feed",
    tab: "the tab bar, where Reels was",
    postHead: "the post header, by the ··· menu",
  };
  let round = 0, taps = 0, times = [], t0 = 0, res = [], spot = "row", last = "", post = 0, likes = 0, order;
  const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  const b = (slot, ic, label, cls = "") => `<button type="button" class="ht__b ${cls}" data-slot="${slot}" aria-label="${label}">${ic}</button>`;
  const heartOr = (slot, alt, altLabel, cls = "") => spot === slot ? b(slot, IC.heart, "Like", "is-heart " + cls) : alt ? b(slot, alt, altLabel, cls) : "";
  const draw = () => {
    const [user, cap, bg] = POSTS[post % POSTS.length];
    const tabs = order.map((t) => t === "reels" ? heartOr("tab", IC.reels, "Reels") : b("x", IC[t], t)).join("");
    screen.innerHTML = `
      <div class="ht__status"><b>9:41</b><span><i></i><i></i><i></i></span></div>
      <div class="ht__top"><span>moments</span><div>${heartOr("header", "", "")}${b("x", IC.msg, "Messages")}</div></div>
      <div class="ht__stories">${STORIES.map((n, i) => `<figure><i data-h="${i * 57}"></i><figcaption>${n}</figcaption></figure>`).join("")}</div>
      <article class="ht__card">
        <header><i data-bg></i><b>${user}</b>${heartOr("postHead", "", "", "is-sm")}${b("x", IC.dots, "More", "is-sm")}</header>
        <div class="ht__ph" data-bg><span>${cap}</span></div>
        <div class="ht__actions">${heartOr("row", "", "")}${b("x", IC.comment, "Comment")}${b("x", IC.send, "Share")}<span></span>${heartOr("rowEnd", "", "")}${b("x", IC.save, "Save")}</div>
        <p class="ht__likes"><b>${(likes + 128 + post * 37).toLocaleString()} likes</b></p>
        <p class="ht__cap"><b>${user}</b> ${cap}</p>
      </article>
      ${spot === "fab" ? b("fab", IC.heart, "Like", "is-heart ht__fab") : ""}
      <nav class="ht__tabs">${tabs}</nav>`;
    // styles set via CSSOM: style attributes can be blocked by a page's CSP
    $$("[data-bg]", screen).forEach((x) => (x.style.background = bg));
    $$("[data-h]", screen).forEach((x) => (x.style.filter = `hue-rotate(${x.dataset.h}deg)`));
    screen.appendChild(overlay);
  };
  const nextSpot = () => { const k = Object.keys(SPOTS).filter((x) => x !== last); spot = last = k[Math.floor(Math.random() * k.length)]; };
  const miss = (el) => el.animate([{ transform: "translateX(-4px)" }, { transform: "translateX(4px)" }, { transform: "none" }], { duration: 200 });
  screen.addEventListener("click", (e) => {
    const el = e.target.closest(".ht__b");
    if (!el || !round || el.classList.contains("is-liked")) return;
    if (!el.classList.contains("is-heart")) { miss(el); return; }
    times.push(performance.now() - t0); taps++; likes++;
    el.innerHTML = IC.heartF; el.classList.add("is-liked");
    burst(e.clientX, e.clientY, 4);
    stage.textContent = `Round ${round} of 2 · ${taps}/5 liked`;
    if (taps < 5) {
      setTimeout(() => { post++; if (round === 2) nextSpot(); draw(); if (round === 2) hint.textContent = `Heart is now in ${SPOTS[spot]}`; t0 = performance.now(); }, 180);
      return;
    }
    res.push(avg(times));
    if (round === 1) {
      $("#ht-a").textContent = `${Math.round(res[0])} ms`;
      round = 0; step(2);
      overlay.innerHTML = '<em class="ht__big-heart" aria-hidden="true">✨</em><b>App updated!</b><span>The heart has moved. Find it and like 5 more posts.</span><button type="button" class="ht__go" data-ht-go>Start round 2</button>';
      overlay.classList.add("is-on", "is-update");
      stage.textContent = "Round 1 done · ready for round 2";
    } else {
      round = 0; $("#ht-b").textContent = `${Math.round(res[1])} ms`;
      const mx = Math.max(...res), ratio = res[1] / res[0];
      $("#ht-bar-a").style.width = `${(res[0] / mx) * 100}%`; $("#ht-bar-b").style.width = `${(res[1] / mx) * 100}%`;
      $("#ht-verdict").classList.add("is-done"); step(0);
      $("#ht-steps").hidden = true; $("#ht-big").hidden = false; $("#ht-msg").hidden = false; $("#ht-verdict > .mono").textContent = "Your result";
      $("#ht-big").textContent = ratio >= 1.05 ? `${ratio.toFixed(1)}× slower` : "Unfazed!";
      $("#ht-msg").innerHTML = ratio >= 2 ? "Your thumb had to <b>think</b> again. That extra time is the cognitive load this study sets out to measure."
        : ratio >= 1.05 ? `You lost <b>${Math.round((ratio - 1) * 100)}%</b> of your speed to a redesign. Imagine that across every app update.`
        : "Impressive, but real redesigns move whole flows, not one icon. That's what the study measures.";
      confetti(60);
      stage.textContent = "Done · see your result"; btn.textContent = "Try again"; btn.disabled = false;
      hint.textContent = "Every spot was sensible. Your thumb still had to search.";
      overlay.innerHTML = '<em class="ht__big-heart" aria-hidden="true">✓</em><b>Done</b><span>See your result →</span><button type="button" class="ht__go" data-ht-go>Try again</button>'; overlay.classList.add("is-on");
    }
  });
  const reset = () => { spot = "row"; last = ""; order = ["home", "search", "plus", "reels", "user"]; draw(); };
  const step = (n) => $$("#ht-steps li").forEach((li) => li.classList.toggle("is-now", +li.dataset.s === n));
  const startRound1 = () => {
    reset(); overlay.classList.remove("is-on", "is-update");
    round = 1; taps = 0; times = []; res = []; likes = 0;
    $("#ht-a").textContent = $("#ht-b").textContent = "–"; $("#ht-bar-a").style.width = $("#ht-bar-b").style.width = "0%";
    $("#ht-verdict").classList.remove("is-done"); $("#ht-steps").hidden = false; $("#ht-big").hidden = true; $("#ht-msg").hidden = true;
    $("#ht-verdict > .mono").textContent = "How it works"; step(1);
    hint.textContent = "Round 1 of 2 · tap the heart under each post";
    stage.textContent = "Round 1 of 2 · 0/5 liked"; btn.disabled = true; t0 = performance.now();
  };
  const startRound2 = () => {
    overlay.classList.remove("is-on", "is-update"); round = 2; taps = 0; times = []; post++; step(3);
    order = ["home", "search", "reels", "plus", "user"].sort(() => Math.random() - 0.5);
    nextSpot(); draw(); hint.textContent = `Heart is now in ${SPOTS[spot]}`;
    stage.textContent = "Round 2 of 2 · 0/5 liked"; t0 = performance.now();
  };
  reset(); overlay.classList.add("is-on");
  btn.addEventListener("click", startRound1);
  overlay.addEventListener("click", (e) => {
    if (!e.target.closest("[data-ht-go]")) return;
    e.stopPropagation();
    if (overlay.classList.contains("is-update")) startRound2(); else startRound1();
  });
}
if ($("#habit-test")) initHabitTest($("#habit-test"));

/* NASA-TLX raw score */
const tlxBox = $("#tlx");
if (tlxBox) {
  const ins = $$("input", tlxBox), out = $("#tlx-score");
  const upd = () => { ins.forEach((i) => (i.nextElementSibling.textContent = i.value)); out.textContent = Math.round(ins.reduce((a, i) => a + +i.value, 0) / ins.length); };
  ins.forEach((i) => i.addEventListener("input", upd)); upd();
}

/* Totsecure: link needs to the measures that test them */
const reqs = $("#reqs");
if (reqs) {
  const btns = $$("[data-need]", reqs), rows = $$("tr[data-needs]", reqs);
  let cur = null;
  const show = (n) => {
    cur = n;
    reqs.classList.toggle("is-filtering", !!n);
    btns.forEach((b) => b.setAttribute("aria-pressed", b.dataset.need === n));
    rows.forEach((r) => r.classList.toggle("is-hit", !!n && r.dataset.needs.split(" ").includes(n)));
  };
  btns.forEach((b) => b.addEventListener("click", () => show(cur === b.dataset.need ? null : b.dataset.need)));
  rows.forEach((r) => {
    r.addEventListener("mouseenter", () => { if (!cur) btns.forEach((b) => b.classList.toggle("is-lit", r.dataset.needs.split(" ").includes(b.dataset.need))); });
    r.addEventListener("mouseleave", () => btns.forEach((b) => b.classList.remove("is-lit")));
  });
}

/* DFAM hero: sound through a lattice */
const lattoy = $("#lattoy");
if (lattoy) {
  const CONTROL = 69.7;
  const dbEl = $("#lattoy-db"), delta = $("#lattoy-delta"), fill = $("#lattoy-fill"), out = $("#lattoy-out");
  let shown = CONTROL, raf;
  const count = (to) => {
    cancelAnimationFrame(raf);
    const from = shown, t0 = performance.now();
    const f = (t) => { const p = Math.min(1, (t - t0) / 600); shown = from + (to - from) * (1 - Math.pow(1 - p, 3)); dbEl.textContent = shown.toFixed(1); if (p < 1) raf = requestAnimationFrame(f); };
    raf = requestAnimationFrame(f);
  };
  // relative loudness: every 20 dB is 10x amplitude
  const amp = (db) => Math.pow(10, (db - CONTROL) / 20);
  const pick = (b) => {
    $$(".lattoy__chips button", lattoy).forEach((x) => x.setAttribute("aria-pressed", x === b));
    const l = b.dataset.l, db = +b.dataset.db, d = db - CONTROL;
    fill.style.fill = l === "none" ? "none" : `url(#lp-${l})`;
    lattoy.classList.toggle("is-empty", l === "none");
    out.style.transform = `scaleY(${Math.min(1.5, amp(db)).toFixed(2)})`;
    out.style.opacity = Math.min(1, 0.35 + amp(db) * 0.65).toFixed(2);
    count(db);
    delta.textContent = l === "none" ? "control" : `${d > 0 ? "+" : "−"}${Math.abs(d).toFixed(1)} dB ${d > 0 ? "louder" : "quieter"}`;
    delta.className = "mono " + (l === "none" ? "" : d > 0 ? "is-up" : "is-down");
  };
  $$(".lattoy__chips button", lattoy).forEach((b) => b.addEventListener("click", () => pick(b)));
}

/* Totsecure cover: gentle tilt toward the cursor */
const tsCover = $("#ts-cover");
if (tsCover && finePointer && !reduced) {
  tsCover.addEventListener("pointermove", (e) => {
    const r = tsCover.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    tsCover.style.setProperty("--ry", `${(x - 0.5) * 6}deg`); tsCover.style.setProperty("--rx", `${(0.5 - y) * 5}deg`);
    tsCover.style.setProperty("--mx", `${x * 100}%`); tsCover.style.setProperty("--my", `${y * 100}%`);
  });
  tsCover.addEventListener("pointerleave", () => ["--rx", "--ry"].forEach((k) => tsCover.style.setProperty(k, "0deg")));
}

/* ---------- Hero: research lens ---------- */
const lens = $(".lens");
if (lens) {
  const color = $(".lens__color", lens);
  const ring = $(".lens__ring", lens);
  let tx = 0, ty = 0, cx = 0, cy = 0, tr = 0, cr = 0, raf;
  const R = () => Math.max(70, lens.clientWidth * 0.2);
  const set = () => {
    cx = lerp(cx, tx, 0.2); cy = lerp(cy, ty, 0.2); cr = lerp(cr, tr, 0.15);
    color.style.setProperty("--x", `${cx}px`);
    color.style.setProperty("--y", `${cy}px`);
    color.style.setProperty("--r", `${cr}px`);
    ring.style.left = `${cx}px`; ring.style.top = `${cy}px`;
    ring.style.width = ring.style.height = `${cr * 2}px`;
    if (Math.abs(cr - tr) > 0.5 || Math.abs(cx - tx) > 0.5 || Math.abs(cy - ty) > 0.5) raf = requestAnimationFrame(set);
    else raf = null;
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(set); };
  const move = (e) => {
    const r = lens.getBoundingClientRect();
    tx = e.clientX - r.left; ty = e.clientY - r.top;
    if (!tr) { cx = tx; cy = ty; }
    tr = R();
    lens.classList.add("is-active");
    kick();
  };
  lens.addEventListener("pointermove", move);
  lens.addEventListener("pointerdown", move);
  lens.addEventListener("pointerleave", () => { tr = 0; lens.classList.remove("is-active"); kick(); });
  // idle demo sweep so people understand it
  if (!reduced) {
    setTimeout(() => {
      if (lens.classList.contains("is-active")) return;
      const w = lens.clientWidth, h = lens.clientHeight;
      tx = cx = w * 0.45; ty = cy = h * 0.42; tr = R(); kick();
      setTimeout(() => { if (!lens.matches(":hover")) { tr = 0; kick(); } }, 1600);
    }, 2600);
  }
}

/* Work cards: 20-second demos */
const demo = $("#demo");
if (demo) {
  const body = $("#demo-body"), note = $("#demo-note"), link = $("#demo-link");
  const HEART = '<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true"><path d="M12 20.5s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.7a4.3 4.3 0 0 1 7.5 2.8c0 5.6-7.5 10-7.5 10z"/></svg>';
  const DEMOS = {
    idetc: {
      kicker: "MSES · thesis", title: "How certain are you?", href: "work/idetc.html", note: "4 of the 17 real MSES items",
      render() {
        const Q = [["Tinkering", "I can assemble things."], ["Makerspace & tools", "I can use makerspace tools to build things."], ["Design", "I can identify a design need."], ["Managing & execution", "I can improve a design after testing it."]];
        body.innerHTML = `<p class="demo__lede">Rate each statement: <b>1</b> = completely uncertain, <b>6</b> = completely certain.</p>` + Q.map(([d, q]) => `<div class="dq" data-d="${d}"><p>${q}</p><div class="dq__s">${[1, 2, 3, 4, 5, 6].map((v) => `<button type="button" data-v="${v}" title="${LIK[v - 1]}" aria-label="${v} of 6, ${LIK[v - 1]}">${v}</button>`).join("")}</div></div>`).join("") + `<div class="demo__out" hidden></div>`;
        const ans = {};
        $$(".dq", body).forEach((q) => $$("button", q).forEach((b) => b.addEventListener("click", () => {
          ans[q.dataset.d] = +b.dataset.v; $$("button", q).forEach((x) => x.classList.toggle("on", x === b));
          if (Object.keys(ans).length < Q.length) return;
          const avg = Object.values(ans).reduce((x, y) => x + y) / Q.length, low = Object.entries(ans).sort((a, c) => a[1] - c[1])[0][0];
          const out = $(".demo__out", body); out.hidden = false;
          if (!out.dataset.won) { out.dataset.won = "1"; confetti(60); }
          out.innerHTML = `<b>${avg.toFixed(1)} / 6</b><span>Your least certain area: <strong>${low}</strong>. My thesis found confidence like this varies with students' backgrounds, so the fix is in how makerspaces welcome people, not just more machines.</span>`;
        })));
      },
    },
    habit: {
      kicker: "Innovation vs habit", title: "Like 5 posts. Then the app updates.", href: "work/habit.html", note: "The same test used in the case study", wide: true,
      render() {
        body.innerHTML = $("#tpl-habit").innerHTML;
        initHabitTest($("#habit-test", body));
      },
    },
    totsecure: {
      kicker: "Totsecure", title: "Hold to unlock the knife drawer", href: "work/totsecure.html", note: "The redesigned app, driving the real render", wide: true,
      render() {
        body.innerHTML = $("#tpl-lock").innerHTML;
        initLockDemo($("#lockdemo", body));
      },
    },
    kleeno: {
      kicker: "Kleeno", title: "Water spill in the cafeteria. Send a robot.", href: "work/kleeno.html", note: "The real prototype from my design canvas, with demo data", wide: true,
      render() {
        body.innerHTML = `<div class="kd">
          <div class="kd__phone"><iframe src="assets/kleeno/app.html" title="Kleeno crew app prototype: report a spill" loading="eager"></iframe></div>
          <div class="kd__try"><p class="demo__lede">One real task from the crew app. You're on shift and someone spilled water:</p>
            <ol><li>Tap <b>Spill</b></li><li>Pick <b>Cafeteria</b> (water spill is already picked)</li><li>Tap <b>Send Sparky</b>, the robot that's free</li><li>When it's done, tap <b>Cleaned</b></li></ol>
            <p class="kd__why">One report, and the right robot is on its way, with no calls or searching.</p></div>
        </div>`;
        // size the phone to the room the demo has, so it never needs scrolling
        const phone = $(".kd__phone", body), fr = $(".kd__phone iframe", body), tryBox = $(".kd__try", body);
        const sizeKd = () => {
          if (!phone.isConnected) { removeEventListener("resize", sizeKd); return; }
          body.style.zoom = "";
          const cs = getComputedStyle(body), padY = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
          const stacked = matchMedia("(max-width: 600px)").matches;
          const frame = stacked ? 16 : 18;   // phone bezel, top + bottom
          let room = body.clientHeight - padY - frame - 4;
          tryBox.hidden = false;
          if (stacked) { room -= tryBox.offsetHeight + 14; if (room / 844 < 0.5) { tryBox.hidden = true; room += tryBox.offsetHeight + 14; room = body.clientHeight - padY - frame - 4; } }
          const sc = Math.max(0.28, Math.min(0.7282, room / 844));
          phone.style.width = (390 * sc) + "px"; phone.style.height = (844 * sc) + "px";
          fr.style.transform = `scale(${sc})`;
        };
        requestAnimationFrame(() => requestAnimationFrame(sizeKd));
        addEventListener("resize", sizeKd);
        // inside the real app: a yellow pointer walks through each tap of the spill task
        fr.addEventListener("load", () => {
          let tries = 0;
          const run = () => {
            const d = fr.contentDocument, w = fr.contentWindow; if (!d) return;
            const pick = (re) => [...d.querySelectorAll("button,a")].find((x) => x.offsetParent && (re.test((x.textContent || "").trim()) || re.test(x.getAttribute("aria-label") || "")));
            const STEPS = [[/^Report a spill$/, "Tap Spill"], [/^Cafeteria$/, "Pick Cafeteria"], [/^Send Sparky/, "Tap Send Sparky"], [/^Cleaned$/, "Tap Cleaned when it's done"]];
            const first = pick(STEPS[0][0]);
            if (!first) { if (++tries < 40) setTimeout(run, 150); return; }
            const st = d.createElement("style");
            st.textContent = "@keyframes kdPulse{0%{box-shadow:0 0 0 0 rgba(255,214,0,.9)}70%{box-shadow:0 0 0 16px rgba(255,214,0,0)}100%{box-shadow:0 0 0 0 rgba(255,214,0,0)}}@keyframes kdBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}[data-kd-hint]{animation:kdPulse 1.3s ease-out infinite!important;outline:4px solid #ffd600!important;outline-offset:3px}.kd-tip{position:absolute;z-index:99;pointer-events:none;background:#ffe14d;color:#111;font:800 20px/1.1 Epilogue,system-ui,sans-serif;padding:11px 16px;border-radius:12px;border:2px solid #111;box-shadow:0 8px 20px rgba(0,0,0,.25);white-space:nowrap;animation:kdBob 1.1s ease-in-out infinite}.kd-tip::after{content:'';position:absolute;left:var(--ax,50%);top:100%;margin-left:-8px;border:9px solid transparent;border-top-color:#111}@media (prefers-reduced-motion: reduce){[data-kd-hint],.kd-tip{animation:none!important}}";
            d.head.appendChild(st);
            const tip = d.createElement("div"); tip.className = "kd-tip"; d.body.appendChild(tip);
            let cur = null;
            const place = () => {
              if (!cur || !cur.isConnected) return;
              const r = cur.getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight;
              const left = Math.max(8, Math.min(w.innerWidth - tw - 8, r.left + r.width / 2 - tw / 2));
              tip.style.left = left + "px"; tip.style.top = (r.top - th - 12) + "px";
              tip.style.setProperty("--ax", (r.left + r.width / 2 - left) + "px");
            };
            const point = (btn, label) => {
              if (cur) cur.removeAttribute("data-kd-hint");
              cur = btn; if (!btn) { tip.remove(); return; }
              btn.setAttribute("data-kd-hint", ""); tip.textContent = label;
              let sc = btn.parentElement;   // scroll only the app's own list, never the page around the demo
              while (sc && !(sc.scrollHeight > sc.clientHeight + 4 && /auto|scroll/.test(w.getComputedStyle(sc).overflowY))) sc = sc.parentElement;
              if (sc) { sc.scrollTop += btn.getBoundingClientRect().top - sc.getBoundingClientRect().top - sc.clientHeight * 0.5; sc.addEventListener("scroll", place, { passive: true }); }
              requestAnimationFrame(place);
            };
            let step = 0;
            const show = (n = 0) => { const el = STEPS[step] && pick(STEPS[step][0]); if (el) point(el, STEPS[step][1]); else if (n < 20) setTimeout(() => show(n + 1), 150); };
            show();
            d.addEventListener("click", (e) => {
              const b = e.target.closest("button,a"); if (!b || b !== cur) return;
              step++; if (step >= STEPS.length) { point(null); setTimeout(() => confetti(70), 300); return; }
              setTimeout(show, 450);
            }, true);
            w.addEventListener("resize", place);
            setInterval(place, 400);
          };
          setTimeout(run, 400);
        }, { once: true });
      },
    },
    dfam: {
      kicker: "Lattice acoustics", title: "Which lattice makes it quieter?", href: "work/dfam.html", note: "Averages of 3 real readings each",
      render() {
        const P = {
          none: "",
          hex: '<path d="M12 0 24 6.9v13.9L12 27.7 0 20.8V6.9zM12 27.7v13.9"/>',
          bcc: '<path d="M0 0h24v24H0zM0 0l24 24M24 0 0 24"/>',
          flu: '<circle cx="12" cy="12" r="5"/><path d="M0 0 7 7M24 0l-7 7M0 24l7-7M24 24l-7-7"/>',
          dia: '<path d="M0 6 6 0 12 6 18 0 24 6M0 18l6-6 6 6 6-6 6 6"/>',
          fcc: '<path d="M0 0h24v24H0zM12 0l12 12-12 12L0 12z"/>',
          iso: '<path d="M6 0v24M18 0v24M6 12h12"/>',
        };
        const L = [["none", "No lattice", 69.7], ["hex", "Honeycomb", 58.3], ["bcc", "BCC", 59.7], ["flu", "Fluorite", 64.4], ["dia", "Diamond", 65.7], ["fcc", "FCC", 68.0], ["iso", "IsoTruss", 73.0]];
        const pat = (k, id) => k === "none" ? "" : `<pattern id="${id}" width="24" height="${k === "hex" ? 41.6 : 24}" patternUnits="userSpaceOnUse">${P[k]}</pattern>`;
        const defs = L.map(([k]) => pat(k, "dmp-" + k)).join("") + L.map(([k]) => pat(k, "dmt-" + k)).join("");
        body.innerHTML = `<p class="demo__lede">Guess first, then tap each lattice to see what the meter read.</p>
          <svg class="dd__scene" viewBox="0 0 420 150" aria-hidden="true"><defs>${defs}</defs>
            <g class="dd__spk"><rect x="10" y="52" width="22" height="46" rx="4"/><path d="M32 60 52 42v66L32 90z"/></g>
            <path class="dd__wave" d="M60 75 q10 -30 20 0 t20 0 t20 0 t20 0 t20 0"/>
            <rect class="dd__panel" x="170" y="10" width="80" height="130" rx="6"/>
            <rect class="dd__fill" x="170" y="10" width="80" height="130" rx="6" fill="none"/>
            <g class="dd__out"><path class="dd__wave" d="M262 75 q10 -30 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0"/></g>
          </svg>
          <div class="dd__chips">${L.map(([k, n], i) => `<button type="button" data-i="${i}"><svg viewBox="0 0 24 24" aria-hidden="true">${k === "none" ? '<path d="M4 4l16 16" />' : `<rect width="24" height="24" fill="url(#dmt-${k})"/>`}</svg>${n}</button>`).join("")}</div>
          <div class="dd__meter"><div class="dd__bar"><i></i></div><b>69.7 dB</b><span class="mono">control</span></div>`;
        const bar = $(".dd__bar i", body), val = $(".dd__meter b", body), tag = $(".dd__meter span", body), fill = $(".dd__fill", body), out = $(".dd__out", body), scene = $(".dd__scene", body);
        const show = (i) => {
          const [k, n, v] = L[i], d = v - 69.7, amp = Math.pow(10, d / 20);
          fill.setAttribute("fill", k === "none" ? "none" : `url(#dmp-${k})`);
          scene.classList.toggle("is-empty", k === "none");
          out.style.transform = `scaleY(${Math.min(1.5, amp).toFixed(2)})`; out.style.opacity = Math.min(1, 0.35 + amp * 0.65).toFixed(2);
          bar.style.width = `${((v - 55) / 20) * 100}%`; bar.style.background = d > 0 ? "#d9362b" : d < -5 ? "#0b8a78" : "#111";
          val.textContent = `${v.toFixed(1)} dB`; tag.textContent = i ? `${d > 0 ? "+" : "−"}${Math.abs(d).toFixed(1)} dB vs no lattice` : "control";
          $$(".dd__chips button", body).forEach((b) => b.classList.toggle("on", +b.dataset.i === i));
        };
        $$(".dd__chips button", body).forEach((b) => b.addEventListener("click", () => show(+b.dataset.i)));
        show(0);
      },
    },
  };
  const open = (id) => {
    const d = DEMOS[id]; if (!d) return;
    $("#demo-kicker").textContent = d.kicker; $("#demo-title").textContent = d.title; note.textContent = d.note; link.href = d.href;
    demo.dataset.c = id; demo.classList.toggle("demo--wide", !!d.wide); d.render();
    demo.showModal ? demo.showModal() : demo.setAttribute("open", "");
    fit(); body.querySelectorAll("img").forEach((im) => !im.complete && im.addEventListener("load", fit, { once: true }));
    demo.tabIndex = -1; demo.focus({ preventScroll: true });
  };
  // phones: shrink the demo content so the whole card sits inside the screen, no scrolling
  const fit = () => {
    body.style.zoom = "";
    if (!matchMedia("(max-width: 600px)").matches || body.querySelector(".kd")) return;
    requestAnimationFrame(() => {
      const top = body.getBoundingClientRect().top, pad = parseFloat(getComputedStyle(body).paddingBottom) || 0;
      let bottom = 0; body.querySelectorAll("*").forEach((el) => { const r = el.getBoundingClientRect(); if (r.height && r.bottom > bottom) bottom = r.bottom; });
      const room = body.clientHeight, need = Math.max(body.scrollHeight, bottom - top + pad);
      if (need > room + 2) body.style.zoom = Math.max(0.72, room / need).toFixed(3);
      body.classList.toggle("is-scroll", need * Math.max(0.72, room / need) > room + 2);
    });
  };
  addEventListener("resize", () => demo.open && fit());
  $$("[data-demo]").forEach((b) => b.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); open(b.dataset.demo); }));
  $$("[data-demo-close]", demo).forEach((b) => b.addEventListener("click", () => demo.close()));
  demo.addEventListener("close", () => { body.innerHTML = ""; });
  demo.addEventListener("click", (e) => { if (e.target === demo) demo.close(); });
}


/* External links nested inside card links (open in a new tab without following the card) */
$$("[data-href]").forEach((el) => {
  const go = (e) => { e.preventDefault(); e.stopPropagation(); window.open(el.dataset.href, "_blank", "noopener"); };
  el.addEventListener("click", go);
  el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") go(e); });
});


/* Hero intro (print run) + rolling word */
(() => {
  const hero = $(".hero");
  const title = hero && $(".hero__title", hero);
  if (!title || reduced) return;
  let startRoll = () => {};
  const photo = $(".hero-photo", hero);
  if (photo) {
    const ink = document.createElement("div");
    ink.className = "hero-ink";
    ink.setAttribute("aria-hidden", "true");
    photo.appendChild(ink);
  }
  hero.classList.add("is-intro");
  const go = () => {
    void hero.offsetWidth;
    hero.classList.add("is-go");
    setTimeout(() => { hero.classList.remove("is-intro", "is-go"); title.classList.add("is-settled"); $(".hero-ink", hero)?.remove(); startRoll(); }, 2600);
  };
  const goNext = () => requestAnimationFrame(() => requestAnimationFrame(go));
  if (title.classList.contains("is-in")) goNext(); else title.addEventListener("reveal", goNext, { once: true });

  const WORDS = ["curiosity", "questions", "interviews", "field notes", "prototypes", "data"];
  const word = $$(".word", title).find((w) => w.textContent.trim() === "curiosity");
  if (!word) return;
  const roll = document.createElement("span");
  roll.className = "roll";
  roll.setAttribute("aria-hidden", "true");
  const size = document.createElement("span");
  size.className = "roll__size";
  size.textContent = WORDS[0];
  roll.appendChild(size);
  const items = WORDS.map((w, i) => {
    const el = document.createElement("i");
    el.textContent = w;
    if (!i) el.className = "on";
    roll.appendChild(el);
    return el;
  });
  word.classList.add("sr-only");
  word.after(roll);
  let at = 0, timer = 0, visible = true;
  const fit = () => { roll.style.width = `${items[at].offsetWidth + 6}px`; };
  requestAnimationFrame(fit);
  addEventListener("resize", fit);
  const step = () => {
    if (!visible || document.hidden) return;
    const prev = items[at];
    prev.classList.replace("on", "out");
    setTimeout(() => prev.classList.remove("out"), 650);
    at = (at + 1) % items.length;
    items[at].classList.add("on");
    fit();
  };
  startRoll = () => { clearInterval(timer); timer = setInterval(step, 2200); };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(title);
})();

/* Hero print stack: drag a print to move it, flick it to toss it (momentum, spin, bounces off the hero edges).
   Double-click the hero to tidy; the pile also tidies itself once it scrolls out of view. Tilts in 3D with the cursor. */
(() => {
  const stack = $(".hero-stack");
  if (!stack) return;
  const tilt = $(".hero-stack__tilt", stack);
  const cards = $$(".hero-card", stack);
  const hero = stack.closest(".hero");
  const SLOT = { 0: [-9, -30, 16], 1: [-3, -10, 5], 2: [4, 12, -5], 3: [8, 30, -16] };
  const st = new Map();
  let top = 10, raf = 0;
  const clampR = (r) => Math.max(-22, Math.min(22, r));
  let depth = 12;
  // each print gets its own depth inside the 3D-tilted stack, so overlapping prints never z-fight; the one you grab comes nearest
  const draw = (c) => { const s = st.get(c); c.style.transform = `translate(-50%, -50%) translate(${s.x}px, ${s.y}px) translateZ(${s.z}px) rotate(${s.r}deg)`; };
  const wake = () => {
    if (stack.classList.contains("has-dragged")) return;
    cards.forEach((c) => { const [r, x, y] = SLOT[c.dataset.slot]; st.set(c, { x, y, r, z: +c.dataset.slot * 3, vx: 0, vy: 0, vr: 0, held: false }); draw(c); });
    stack.classList.add("has-dragged");
  };
  const bounds = () => {
    const s = stack.getBoundingClientRect(), h = hero.getBoundingClientRect(), cx = s.left + s.width / 2, cy = s.top + s.height / 2;
    const hw = cards[0].offsetWidth / 2, hh = cards[0].offsetHeight / 2;
    return { l: h.left - cx + hw * .6, r: h.right - cx - hw * .6, t: h.top - cy + hh + 140, b: h.bottom - cy - hh * .4 };
  };
  const step = () => {
    raf = 0;
    const B = bounds();
    let moving = false;
    st.forEach((s, c) => {
      if (s.held) return;
      s.x += s.vx; s.y += s.vy; s.r = clampR(s.r + s.vr);
      s.vx *= .94; s.vy *= .94; s.vr *= .9;
      if (s.x < B.l) { s.x = B.l; s.vx = Math.abs(s.vx) * .6; s.vr += 2; }
      if (s.x > B.r) { s.x = B.r; s.vx = -Math.abs(s.vx) * .6; s.vr -= 2; }
      if (s.y < B.t) { s.y = B.t; s.vy = Math.abs(s.vy) * .6; }
      if (s.y > B.b) { s.y = B.b; s.vy = -Math.abs(s.vy) * .6; }
      if (Math.abs(s.vx) + Math.abs(s.vy) + Math.abs(s.vr) > .05) moving = true;
      draw(c);
    });
    if (moving) raf = requestAnimationFrame(step);
  };
  cards.forEach((c) => {
    let id = null, lx = 0, ly = 0, lt = 0, sx = 0, sy = 0, moved = false;
    c.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      id = e.pointerId; moved = false; lx = sx = e.clientX; ly = sy = e.clientY; lt = performance.now();
      c.setPointerCapture(id);
    });
    c.addEventListener("pointermove", (e) => {
      if (e.pointerId !== id) return;
      if (!moved) {
        if (Math.hypot(e.clientX - sx, e.clientY - sy) < 5) return;
        moved = true; wake();
        const s = st.get(c); s.held = true; s.vx = s.vy = s.vr = 0; s.z = (depth += 3);
        c.classList.add("is-dragging"); c.style.zIndex = ++top;
      }
      const s = st.get(c), now = performance.now(), dt = Math.max(8, now - lt), dx = e.clientX - lx, dy = e.clientY - ly;
      s.x += dx; s.y += dy; s.vx = dx / dt * 16; s.vy = dy / dt * 16; s.r = clampR(s.r + dx * .05);
      lx = e.clientX; ly = e.clientY; lt = now;
      draw(c);
    });
    const up = (e) => {
      if (e.pointerId !== id) return;
      id = null;
      c.classList.remove("is-dragging");
      if (!moved) return;
      const s = st.get(c);
      if (performance.now() - lt > 90) { s.vx = s.vy = 0; }   // paused before letting go = a drop, not a throw
      s.held = false; s.vr = s.vx * .4;
      if (!raf && !reduced) raf = requestAnimationFrame(step);
    };
    c.addEventListener("pointerup", up);
    c.addEventListener("pointercancel", up);
    c.addEventListener("click", (e) => { if (moved) { e.preventDefault(); moved = false; } });
    c.addEventListener("dragstart", (e) => e.preventDefault());
  });
  const tidy = () => {
    if (!stack.classList.contains("has-dragged")) return;
    cancelAnimationFrame(raf); raf = 0;
    stack.classList.add("is-tidying");
    cards.forEach((c) => { c.style.transform = ""; c.style.zIndex = ""; });
    st.clear();
    stack.classList.remove("has-dragged");
    setTimeout(() => stack.classList.remove("is-tidying"), 800);
  };
  hero.addEventListener("dblclick", (e) => { if (!e.target.closest("a, button")) tidy(); });
  new IntersectionObserver(([e]) => { if (!e.isIntersecting) tidy(); }).observe(stack);
  if (reduced || !finePointer) return;
  hero.addEventListener("pointermove", (e) => {
    const r = stack.getBoundingClientRect();
    const dx = (e.clientX - (r.left + r.width / 2)) / innerWidth, dy = (e.clientY - (r.top + r.height / 2)) / innerHeight;
    tilt.style.setProperty("--tx", `${(dx * 22).toFixed(2)}deg`);
    tilt.style.setProperty("--ty", `${(-dy * 16).toFixed(2)}deg`);
  });
  hero.addEventListener("pointerleave", () => { tilt.style.setProperty("--tx", "0deg"); tilt.style.setProperty("--ty", "0deg"); });
})();

/* Work stack: a card blurs and fades back as the next one slides over it */
(() => {
  const items = $$("ul.work > .work__item");
  if (items.length < 2 || reduced) return;
  const mq = matchMedia("(min-width: 1000px), (max-width: 600px)");
  let raf = 0;
  const upd = () => {
    raf = 0;
    items.forEach((el, i) => {
      const next = items[i + 1];
      if (!mq.matches || !next) { el.style.removeProperty("--p"); return; }
      const a = el.getBoundingClientRect(), b = next.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, 1 - (b.top - a.top) / a.height));
      el.style.setProperty("--p", p.toFixed(3));
    });
  };
  addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(upd); }, { passive: true });
  addEventListener("resize", upd);
  upd();
})();

/* Contact ticket: tear off the stub to open a "Coffee chat?" email */
(() => {
  const tk = $(".ticket:not(.ticket--mini)");
  if (!tk) return;
  const stub = $(".ticket__stub", tk);
  const go = () => {
    if (tk.classList.contains("is-torn")) { window.location.href = stub.dataset.href; return; }
    tk.classList.add("is-torn");
    setTimeout(() => { window.location.href = stub.dataset.href; }, reduced ? 0 : 650);
    setTimeout(() => tk.classList.remove("is-torn"), 2600);
  };
  stub.dataset.href = `mailto:${CONFIG.email}?subject=${encodeURIComponent("Coffee chat?")}`;
  stub.addEventListener("click", go);
})();

/* Roles strip: same letter lean as the hero headline (letters near the cursor lift and tilt), in ink */
(() => {
  const strip = $(".roles");
  if (!strip) return;
  $$(".roles .rn").forEach((rn) => {
    const text = rn.textContent.trim();
    rn.textContent = "";
    rn.setAttribute("aria-label", text);
    // letters sit inside a per-word wrapper so lines only break between words
    text.split(" ").forEach((word, i) => {
      if (i) rn.appendChild(document.createTextNode(" "));
      const w = document.createElement("span");
      w.className = "rw";
      [...word].forEach((ch) => {
        const s = document.createElement("span");
        s.className = "ch"; s.textContent = ch; s.setAttribute("aria-hidden", "true");
        w.appendChild(s);
      });
      rn.appendChild(w);
    });
  });
  if (!finePointer || reduced) return;
  const chars = $$(".roles .ch");
  let raf;
  strip.addEventListener("pointermove", (e) => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => chars.forEach((c) => {
      const r = c.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      const d = Math.hypot(dx, dy), k = Math.max(0, 1 - d / 120);
      c.style.transform = k ? `translate(${(-dx / d) * k * 6 || 0}px, ${-k * 9}px) rotate(${(dx / 120) * k * -12}deg)` : "";
    }));
  });
  strip.addEventListener("pointerleave", () => chars.forEach((c) => { c.style.transform = ""; }));
})();

/* Ribbons: tap (or Enter/Space) toggles pause, so moving content can always be stopped */
$$(".tools").forEach((t) => {
  const v = $(".tools__view", t);
  if (!v) return;
  v.tabIndex = 0;
  v.setAttribute("role", "button");
  v.setAttribute("aria-label", `${t.getAttribute("aria-label") || "Scrolling list"}. Press to pause or play.`);
  v.setAttribute("aria-pressed", "false");
  const toggle = () => { const on = t.classList.toggle("is-paused"); v.setAttribute("aria-pressed", String(on)); };
  v.addEventListener("click", toggle);
  v.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } });
});

/* UX pass · Dec 2026: nav shows where you are; 30s button steps aside; copy-email confirms on the button */
(() => {
  const links = [...document.querySelectorAll('.nav__links a[href^="#"]')];
  const secs = links.map((a) => document.getElementById(a.getAttribute("href").slice(1))).filter(Boolean);
  const fab = document.querySelector(".tldr-fab");
  const hero = document.querySelector(".hero, header + main section, main > section");
  const contact = document.getElementById("contact");
  let raf = 0;
  const update = () => {
    raf = 0;
    const mid = innerHeight * 0.35;
    let cur = null;
    secs.forEach((s) => { const r = s.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid) cur = s.id; });
    links.forEach((a) => { if (a.getAttribute("href") === "#" + cur) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
    if (fab) {
      const past = scrollY > (hero ? hero.getBoundingClientRect().bottom + scrollY - 80 : innerHeight * 0.8);
      fab.classList.toggle("is-compact", past);
      const atEnd = contact ? contact.getBoundingClientRect().top < innerHeight * 0.6 : false;
      const away = atEnd && document.activeElement !== fab;
      fab.classList.toggle("is-away", away);
      if (away) fab.setAttribute("tabindex", "-1"); else fab.removeAttribute("tabindex");
    }
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(update); };
  addEventListener("scroll", kick, { passive: true });
  addEventListener("resize", kick);
  update();

  document.querySelectorAll("[data-copy-email]").forEach((b) => {
    const label = b.childNodes[0];
    b.addEventListener("click", () => {
      if (!label || label.nodeType !== 3 || b.classList.contains("is-copied")) return;
      const was = label.textContent;
      setTimeout(() => {
        if (!navigator.clipboard) return;
        b.style.minWidth = b.offsetWidth + "px"; b.classList.add("is-copied"); label.textContent = "Copied ✓";
        setTimeout(() => { b.classList.remove("is-copied"); label.textContent = was; b.style.minWidth = ""; }, 1600);
      }, 0);
    });
  });
})();

/* Phone: app-style bottom tab bar (Work · About · Experience · Contact · 30s). Mirrors the nav's scroll-spy. */
(() => {
  const links = [...document.querySelectorAll(".nav__links a")];
  if (!links.length) return;
  const I = {
    work: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
    about: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/>',
    experience: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/>',
    contact: '<path d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9l-5 4V6a1 1 0 0 1 1-1z"/>',
    tldr: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M10 2.5h4"/>',
  };
  const svg = (k) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[k]}</svg>`;
  const bar = document.createElement("nav");
  bar.className = "tabbar"; bar.setAttribute("aria-label", "Sections");
  const onCase = !document.getElementById("work");
  bar.innerHTML = links.map((a) => {
    const k = a.getAttribute("href").split("#")[1] || "work";
    const cur = onCase && k === "work" ? ' aria-current="page"' : "";
    return `<a class="tabbar__i" href="${a.getAttribute("href")}" data-k="${k}"${cur}>${svg(I[k] ? k : "work")}<span>${a.textContent.trim()}</span></a>`;
  }).join("") + (document.querySelector(".tldr-fab") ? `<button type="button" class="tabbar__i" data-k="tldr" aria-haspopup="dialog">${svg("tldr")}<span>30 sec</span></button>` : "");
  document.body.appendChild(bar);
  bar.querySelector('[data-k="tldr"]')?.addEventListener("click", () => document.querySelector(".tldr-fab")?.click());
  if (!onCase) {
    const sync = () => links.forEach((a) => {
      const t = bar.querySelector(`[data-k="${a.getAttribute("href").split("#")[1]}"]`);
      if (t) a.hasAttribute("aria-current") ? t.setAttribute("aria-current", "true") : t.removeAttribute("aria-current");
    });
    new MutationObserver(sync).observe(document.querySelector(".nav__links"), { subtree: true, attributes: true, attributeFilter: ["aria-current"] });
    sync();
  }
})();

/* Case studies: visuals first, fewer words (all screen sizes).
   Each chapter keeps its pictures, charts and widgets in place; only its first paragraph shows (3 lines),
   the other paragraphs sit behind "Read more". Card text shows a 3-line preview that opens on tap.
   Phone only: About keeps its first paragraph and ask; roles start collapsed. */
(() => {
  const chev = '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="m4 6 4 4 4-4"/></svg>';
  const makeFold = (host, after, nodes, label, min = 0) => {
    const hidden = nodes.reduce((h, n) => h + n.getBoundingClientRect().height, 0);
    if (!nodes.length || hidden < min) return null;
    const more = document.createElement("div"); more.className = "fold__more"; more.hidden = true;
    nodes.forEach((n) => more.appendChild(n));
    const btn = document.createElement("button"); btn.type = "button"; btn.className = "fold__btn"; btn.setAttribute("aria-expanded", "false");
    btn.innerHTML = `<span>${label}</span>${chev}`;
    after.after(btn); btn.after(more);
    btn.addEventListener("click", () => { const open = more.hidden; more.hidden = !open; host.classList.toggle("is-open", open); btn.setAttribute("aria-expanded", String(open)); btn.querySelector("span").textContent = open ? "Show less" : label; });
    host.classList.add("is-folded");
    return btn;
  };
  // chapters
  document.querySelectorAll("section.chapter").forEach((ch) => {
    const paras = [];
    [...ch.children].forEach((k) => {
      if (k.tagName === "P" && !k.classList.contains("muted")) paras.push(k);
      else if (k.classList.contains("prose")) [...k.children].forEach((p) => p.tagName === "P" && paras.push(p));
    });
    if (!paras.length) return;
    const lead = paras[0]; lead.classList.add("lead-clamp");
    const anchor = lead.parentElement.classList.contains("prose") ? lead.parentElement : lead;
    const rest = paras.slice(1);
    const btn = makeFold(ch, anchor, rest, "Read more");
    if (!btn) {
      // single paragraph: a clamp alone; reveal the rest of it on tap if it overflows
      const later = (f) => (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(() => setTimeout(f, 200)); later(() => { if (lead.scrollHeight - lead.clientHeight > parseFloat(getComputedStyle(lead).lineHeight) * .8) { const b = document.createElement("button"); b.type = "button"; b.className = "fold__btn"; b.setAttribute("aria-expanded", "false"); b.innerHTML = `<span>Read more</span>${chev}`; anchor.after(b); b.addEventListener("click", () => { const open = !ch.classList.contains("is-open"); ch.classList.toggle("is-open", open); b.setAttribute("aria-expanded", String(open)); b.querySelector("span").textContent = open ? "Show less" : "Read more"; }); } else lead.classList.remove("lead-clamp"); });
    }
  });
  // card text: 3-line previews that open on tap
  document.querySelectorAll(".insight p, .tldr p, .finding__body p:not(.finding__tag), .persona__bio").forEach((p) => {
    p.classList.add("peek");
    (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(() => setTimeout(() => {
      if (p.scrollHeight - p.clientHeight <= 6) { p.classList.remove("peek"); return; }
      p.tabIndex = 0; p.setAttribute("role", "button"); p.setAttribute("aria-expanded", "false");
      const t = () => { const o = p.classList.toggle("is-open"); p.setAttribute("aria-expanded", String(o)); };
      p.addEventListener("click", t); p.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); t(); } });
    }, 200));
  });
  const openTo = () => { const t = location.hash && document.getElementById(location.hash.slice(1)); const m = t && t.closest(".fold__more"); if (m && m.hidden) m.previousElementSibling.click(); };
  addEventListener("hashchange", openTo); openTo();
  if (!matchMedia("(max-width: 600px)").matches) return;
  const about = document.querySelector(".about__text");
  if (about) { const ps = [...about.querySelectorAll(":scope > p:not(.about__seek)")]; if (ps.length > 1) makeFold(about, ps[0], ps.slice(1), "More about me"); }
  document.querySelectorAll("details.xp[open]").forEach((d) => d.removeAttribute("open"));
})();


/* Phones: a chapter bar under the top bar in case studies (Nielsen: visibility of system status) */
(() => {
  const chapters = [...document.querySelectorAll("section.chapter[id]")];
  if (chapters.length < 3 || !matchMedia("(max-width: 600px)").matches) return;
  const toc = new Map([...document.querySelectorAll(".toc a[href^='#']")].map((a) => [a.getAttribute("href").slice(1), a.textContent.trim()]));
  const bar = document.createElement("button"); bar.type = "button"; bar.className = "chbar"; bar.setAttribute("aria-haspopup", "dialog"); bar.setAttribute("aria-label", "Chapters");
  bar.innerHTML = `<span class="chbar__n"></span><span class="chbar__t"></span><span class="chbar__dots">${chapters.map((c) => `<i data-id="${c.id}"></i>`).join("")}</span>`;
  document.body.appendChild(bar);
  const n = bar.querySelector(".chbar__n"), t = bar.querySelector(".chbar__t"), dots = [...bar.querySelectorAll("i")];
  let raf = 0;
  const upd = () => {
    raf = 0; const mid = innerHeight * 0.3; let k = -1;
    chapters.forEach((c, i) => { if (c.getBoundingClientRect().top < mid) k = i; });
    bar.classList.toggle("is-on", k >= 0);
    if (k < 0) return;
    n.textContent = String(k + 1).padStart(2, "0") + " / " + String(chapters.length).padStart(2, "0");
    t.textContent = toc.get(chapters[k].id) || chapters[k].querySelector(".mono")?.textContent.trim() || "";
    dots.forEach((d, i) => d.classList.toggle("is-done", i <= k));
  };
  addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(upd); }, { passive: true }); upd();
  // tap the bar: a bottom sheet lists every chapter (current one marked); tap to jump
  const sheet = document.createElement("dialog"); sheet.className = "chsheet"; sheet.setAttribute("aria-label", "Chapters");
  sheet.innerHTML = `<div class="chsheet__grab" aria-hidden="true"></div><p class="chsheet__h">Chapters</p><ol>${chapters.map((c, i) => `<li><a href="#${c.id}"><span>${String(i + 1).padStart(2, "0")}</span>${toc.get(c.id) || c.id}</a></li>`).join("")}</ol>`;
  document.body.appendChild(sheet);
  bar.addEventListener("click", () => {
    const curId = chapters.find((c, i) => dots[i] && dots[i].classList.contains("is-done") && !(dots[i + 1] && dots[i + 1].classList.contains("is-done")))?.id;
    sheet.querySelectorAll("a").forEach((a) => a.toggleAttribute("aria-current", a.getAttribute("href") === "#" + curId));
    sheet.showModal();
  });
  sheet.addEventListener("click", (e) => { if (e.target === sheet) sheet.close(); const a = e.target.closest("a"); if (a) { e.preventDefault(); sheet.close(); document.getElementById(a.getAttribute("href").slice(1))?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); } });
  // swipe down on the sheet to close
  let y0 = null; sheet.addEventListener("touchstart", (e) => (y0 = e.touches[0].clientY), { passive: true });
  sheet.addEventListener("touchend", (e) => { if (y0 !== null && e.changedTouches[0].clientY - y0 > 60) sheet.close(); y0 = null; });
})();

/* Phones: bars step aside while you read (scroll down) and return the moment you scroll up */
(() => {
  if (!matchMedia("(max-width: 600px)").matches) return;
  let last = scrollY, raf = 0;
  addEventListener("scroll", () => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0; const y = scrollY, d = y - last;
      if (Math.abs(d) > 6) { document.documentElement.classList.toggle("bars-away", d > 0 && y > 240); last = y; }
    });
  }, { passive: true });
})();

/* Images fade in once loaded (no pop-in) */
document.querySelectorAll("img[loading=lazy]").forEach((im) => {
  // skip images whose visibility the page controls itself (stacked states like the Totsecure renders)
  if (im.complete || im.closest(".ld__imgs") || getComputedStyle(im).opacity === "0") return;
  im.classList.add("img-wait"); im.addEventListener("load", () => im.classList.add("img-in"), { once: true }); im.addEventListener("error", () => im.classList.add("img-in"), { once: true });
});

/* Case intro: the headline number becomes a riso sticker on the cover print */
(() => {
  const cover = document.querySelector(".case-hero .cover"), hero = document.querySelector(".case-hero .impact__hero");
  if (!cover || !hero || document.body.classList.contains("case--godrej")) return;
  const num = hero.querySelector(".impact__num"), lab = hero.querySelector(".impact__label"), kick = hero.querySelector(".impact__kicker");
  if (!num) return;
  const st = document.createElement("div"); st.className = "cx-sticker"; st.setAttribute("aria-hidden", "true");
  st.innerHTML = `<span class="mono">${kick ? kick.textContent : ""}</span><b></b><small></small>`;
  st.querySelector("b").append(...[...num.cloneNode(true).childNodes]);
  st.querySelector("small").textContent = lab ? lab.textContent : "";
  cover.append(st); document.querySelector(".case-hero").classList.add("has-sticker");
  // keep the sticker's number in step with the count-up
  const src = num.querySelector("[data-count]"), dst = st.querySelector("[data-count]");
  if (dst && src) dst.textContent = src.dataset.count;
  if (src && dst) new MutationObserver(() => { dst.textContent = src.textContent; }).observe(src, { childList: true, characterData: true, subtree: true });
  if (src && dst) dst.textContent = src.dataset.count;
})();

/* Home: the pink blob travels down through the sections, swaying side to side */
(() => {
  if (!document.querySelector(".hero") || document.body.classList.contains("case")) return;
  const blob = document.createElement("div"); blob.className = "page-blob"; blob.setAttribute("aria-hidden", "true");
  document.body.append(blob);
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) { blob.style.setProperty("--bx", "75vw"); blob.style.setProperty("--by", "48vh"); return; }
  let raf = 0;
  const upd = () => {
    raf = 0;
    const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    const t = Math.min(Math.max(scrollY / max, 0), 1);
    const y = 48 + t * 40;                       // vh: starts under the print stack, sinks toward the bottom
    const x = 70 - Math.sin(t * Math.PI * 4) * 30; // vw: sways across sections
    blob.style.setProperty("--bx", x.toFixed(1) + "vw"); blob.style.setProperty("--by", y.toFixed(1) + "vh");
  };
  addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(upd); }, { passive: true });
  addEventListener("resize", upd); upd();
})();

/* ---------- Holiday edition (1 Dec – 6 Jan, visitor's own date): a few quiet touches, gone on their own after the season ---------- */
(() => {
  const d = new Date(), m = d.getMonth(), day = d.getDate();
  if (!((m === 11) || (m === 0 && day <= 6))) return;
  document.documentElement.classList.add("is-festive");
  // masthead: this issue is the holiday edition
  const mid = $(".masthead > span:nth-child(2)");
  if (mid) mid.innerHTML = 'A research zine · <em class="masthead__holiday">holiday edition</em>';
  // the spinning stamp sends season's greetings
  const tp = $(".spin-badge textPath");
  if (tp) tp.textContent = "HAPPY HOLIDAYS · COFFEE'S ON ME · SAY HI ·";
  const badge = $(".spin-badge"); if (badge) badge.setAttribute("aria-label", "Happy holidays. Say hi. Go to contact");
  // cozy bunting under the masthead: kraft-paper pennants on a twine swag, with a string of warm fairy lights.
  // "Merry Christmas" until the 27th, "Happy New Year" from the 31st to the 6th.
  const words = m === 11 && day <= 27 ? "MERRY CHRISTMAS" : (m === 11 && day >= 31) || m === 0 ? "HAPPY NEW YEAR" : null;
  const drawBunting = (bt, W, narrow, fw, sag) => {
    const fh = fw * 1.3, H = sag + fh + 18;
    bt.style.width = W + "px"; bt.style.height = H + "px";
      const y = (t) => 6 + sag * 4 * t * (1 - t), dy = (t) => sag * 4 * (1 - 2 * t) / W;
    let svg = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true"><path d="M0,${y(0)} Q${W / 2},${6 + sag * 2} ${W},${y(1)}" fill="none" stroke="#8a6a44" stroke-width="1.4"/>`;
    const lights = narrow ? 14 : 22;
    for (let i = 0; i <= lights; i++) { const t = (i + .5) / (lights + 1), x = t * W; svg += `<circle class="bl" cx="${x.toFixed(1)}" cy="${(y(t) + 3).toFixed(1)}" r="${narrow ? 2.4 : 3.4}" style="animation-delay:${(-(i * .37) % 2.4).toFixed(2)}s"/>`; }
    svg += "</svg>";
    const chars = [...words]; const n = chars.length;
    let flags = "";
    chars.forEach((ch, i) => {
      if (ch === " ") return;
      const t = (i + .5) / n, x = t * W, ang = Math.atan(dy(t)) * 57.3;
      flags += `<span class="bf" style="left:${(x - fw / 2).toFixed(1)}px;top:${(y(t) - 1).toFixed(1)}px;width:${fw.toFixed(1)}px;height:${fh.toFixed(1)}px;font-size:${(fw * .62).toFixed(1)}px;--r:${ang.toFixed(1)}deg;animation-delay:${(-i * .23).toFixed(2)}s"><i>${ch}</i></span>`;
    });
    bt.classList.toggle("bunting--sm", fw < 30); bt.innerHTML = svg + flags;
  };
  // the first-visit loader says it too
  const ldLabel = $(".loader .loader__label");
  if (words && ldLabel) {
    const lg = document.createElement("p");
    lg.className = "loader__greet" + (words[0] === "H" ? " loader__greet--ny" : "");
    lg.innerHTML = `<span aria-hidden="true">✳</span> ${words[0] === "H" ? "Happy New Year" : "Merry Christmas"}`;
    ldLabel.before(lg);
    const lb = document.createElement("div"); lb.className = "bunting bunting--loader" + (words[0] === "H" ? " bunting--ny" : ""); lb.setAttribute("aria-hidden", "true");
    $(".loader").prepend(lb);
    const lbuild = () => { const narrow = innerWidth <= 900, W = Math.min(780, innerWidth - 40), fw = narrow ? Math.min(24, W / 17) : 40; drawBunting(lb, W, narrow, fw, narrow ? 18 : 34); };
    lbuild(); addEventListener("resize", lbuild);
  }
  const mastEl = $(".masthead");
  if (words && mastEl) {
    const bt = document.createElement("div");
    bt.className = "bunting" + (words[0] === "H" ? " bunting--ny" : "");
    bt.setAttribute("role", "img"); bt.setAttribute("aria-label", words.charAt(0) + words.slice(1).toLowerCase());
    mastEl.after(bt);
    const build = () => {
      const narrow = innerWidth <= 900;
      const W = Math.min(narrow ? mastEl.offsetWidth : 780, mastEl.offsetWidth), fw = narrow ? Math.min(24, W / 17) : 40, sag = narrow ? 18 : 34;
      if (!narrow) bt.style.top = (mastEl.offsetTop + mastEl.offsetHeight + 4) + "px"; else bt.style.top = "";
      drawBunting(bt, W, narrow, fw, sag);
    };
    build(); addEventListener("resize", build);
  }

  function holidaySnow(host, o = {}) {
    // snow over the hero that settles into a drift along the bottom, with a little red, green and gold among it
    const cv = document.createElement("canvas");
    cv.className = "holiday-sky" + (o.cls ? " " + o.cls : ""); cv.setAttribute("aria-hidden", "true");
    host.prepend(cv);
    const ctx = cv.getContext("2d");
    const COL = 4, MAXH = o.maxH || 46, SPEED = o.speed || 1;
    let W = 0, H = 0, dpr = 1, pile = [], flakes = [], running = false, raf = 0, last = 0;
    const size = () => {
      const r = host.getBoundingClientRect(); dpr = Math.min(2, window.devicePixelRatio || 1);
      const nw = Math.round(r.width), nh = Math.round(r.height);
      if (nw === W && nh === H) return;
      const old = pile; W = nw; H = nh; cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + "px"; cv.style.height = H + "px";
      pile = Array.from({ length: Math.ceil(W / COL) + 1 }, (_, i) => old[Math.round(i * (old.length - 1) / Math.max(1, Math.ceil(W / COL)))] || 0);
    };
    // pre-rendered sprites: a soft round flake (feathered edge, faint cool rim so it reads on paper) and a fine six-armed crystal
    const sprite = (sz, draw) => { const c = document.createElement("canvas"); c.width = c.height = sz; draw(c.getContext("2d"), sz / 2); return c; };
    // each flake carries a soft shadow just below it (light comes from above), then a feathered white body
    const SOFT = sprite(36, (g, h) => {
      const sh = g.createRadialGradient(h, h * 1.42, 0, h, h * 1.42, h * .58); sh.addColorStop(0, "rgba(100,110,130,.42)"); sh.addColorStop(1, "rgba(110,120,140,0)");
      g.fillStyle = sh; g.fillRect(0, 0, h * 2, h * 2);
      const gr = g.createRadialGradient(h, h * .86, 0, h, h * .86, h * .6); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(.6, "rgba(255,255,255,.96)"); gr.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gr; g.fillRect(0, 0, h * 2, h * 2); });
    const crystalArms = (col, lw) => sprite(64, (g, h) => { g.translate(h, h); g.lineCap = "round"; g.strokeStyle = col; g.lineWidth = lw;
      for (let k = 0; k < 6; k++) { g.save(); g.rotate(k * Math.PI / 3); g.beginPath();
        g.moveTo(0, 0); g.lineTo(0, -26); g.moveTo(0, -11); g.lineTo(-6, -17); g.moveTo(0, -11); g.lineTo(6, -17); g.moveTo(0, -19); g.lineTo(-4, -23); g.moveTo(0, -19); g.lineTo(4, -23); g.stroke(); g.restore(); } });
    const CRYSTAL = crystalArms("#fff", 2.8), CRYSTAL_SH = crystalArms("rgba(100,112,135,.45)", 3.4);
    // three depths: far = tiny, slow and faint; near = larger, faster and a few are crystals
    const flake = (y) => {
      const z = Math.random(), depth = z < .55 ? 0 : z < .88 ? 1 : 2;
      const r = [.7 + Math.random() * .7, 1.3 + Math.random() * .9, 2.2 + Math.random() * 1.4][depth] * (o.scale || 1);
      return { x: Math.random() * W, y: y ?? -8, r, depth, a: o.scale ? [.85, .95, 1][depth] : [.55, .8, .95][depth], vy: (10 + r * 9 + Math.random() * 6) * SPEED, sw: Math.random() * 6.28, sp: .4 + Math.random() * .9, amp: 6 + r * 5,
        crystal: depth === 2 && Math.random() < .45, rot: Math.random() * 6.28, vr: (Math.random() - .5) * .8, c: null };
    };
    let wind = 0, wt = Math.random() * 100;
    const drawPile = () => {
      if (!pile.length) return;
      const top = H - Math.max(...pile) - 4;
      ctx.beginPath(); ctx.moveTo(0, H);
      for (let i = 0; i < pile.length; i++) ctx.lineTo(i * COL, H - pile[i]);
      ctx.lineTo(W, H); ctx.closePath();
      const gr = ctx.createLinearGradient(0, top, 0, H); gr.addColorStop(0, "#ffffff"); gr.addColorStop(.5, "#fbfcfe"); gr.addColorStop(1, "#eef2f8");
      ctx.fillStyle = gr; ctx.fill();
      ctx.save(); ctx.clip(); ctx.translate(0, 3); ctx.beginPath(); for (let i = 0; i < pile.length; i++) (i ? ctx.lineTo : ctx.moveTo).call(ctx, i * COL, H - pile[i]);
      ctx.strokeStyle = "rgba(120,132,155,.22)"; ctx.lineWidth = 4; ctx.filter = "blur(2px)"; ctx.stroke(); ctx.restore(); ctx.filter = "none";
      // a few glints on the surface
      ctx.fillStyle = "rgba(255,255,255,.95)";
      for (let i = 3; i < pile.length; i += 7) { if ((i * 37) % 5 > 1) continue; ctx.globalAlpha = .5 + .5 * Math.sin(wt * 1.7 + i); ctx.fillRect(i * COL, H - pile[i] + 2 + (i % 3), 1.2, 1.2); }
      ctx.globalAlpha = 1;
    };

    const land = (f) => {
      const i = Math.max(0, Math.min(pile.length - 1, Math.round(f.x / COL)));
      const add = f.r * .3;
      for (let k = -2; k <= 2; k++) { const j = i + k; if (pile[j] !== undefined) pile[j] = Math.min(MAXH, pile[j] + add * (1 - Math.abs(k) * .3)); }
      for (let j = 1; j < pile.length - 1; j++) pile[j] = pile[j] * .9 + (pile[j - 1] + pile[j + 1]) * .05;   // soft drift shape
    };
    const frame = (t) => {
      const dt = Math.min(.05, (t - (last || t)) / 1000); last = t;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      wt += dt; wind = Math.sin(wt * .23) * 9 + Math.sin(wt * .61) * 4;   // slow, gusty breeze
      for (const f of flakes) {
        f.sw += dt * f.sp; f.y += f.vy * dt; f.x += (Math.sin(f.sw) * f.amp * .9 + wind * (.4 + f.depth * .3)) * dt; f.rot += f.vr * dt;
        if (f.x < -10) f.x += W + 20; else if (f.x > W + 10) f.x -= W + 20;
        const ground = H - (pile[Math.max(0, Math.min(pile.length - 1, Math.round(f.x / COL)))] || 0);
        if (f.y >= ground - f.r) { land(f); Object.assign(f, flake()); continue; }
        ctx.globalAlpha = f.a;
        if (f.crystal) { const s2 = f.r * 3.4; ctx.save(); ctx.translate(f.x, f.y + Math.max(1.5, f.r * .6)); ctx.rotate(f.rot); ctx.drawImage(CRYSTAL_SH, -s2, -s2, s2 * 2, s2 * 2); ctx.restore(); ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rot); ctx.drawImage(CRYSTAL, -s2, -s2, s2 * 2, s2 * 2); ctx.restore(); }
        else { const s2 = f.r * 2.2; ctx.drawImage(SOFT, f.x - s2, f.y - s2, s2 * 2, s2 * 2); }
      }
      ctx.globalAlpha = 1;
      drawPile();
      if (running && cv.isConnected) raf = requestAnimationFrame(frame);
    };
    size();
    if (reduced) { pile = pile.map((_, i) => 14 + Math.sin(i / 9) * 5 + Math.sin(i / 23) * 6); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); drawPile(); return; }
    pile = pile.map((_, i) => (o.base || 6) + Math.sin(i / 11) * (o.base ? 5 : 2.5) + Math.sin(i / 29) * (o.base ? 6 : 0));   // a first layer so the drift reads straight away
    flakes = Array.from({ length: Math.round(Math.min(o.max || 170, W / (o.gap || 8))) }, () => flake(Math.random() * H));
    addEventListener("resize", () => { size(); });
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !running) { running = true; last = 0; raf = requestAnimationFrame(frame); }
      else if (!e.isIntersecting) { running = false; cancelAnimationFrame(raf); }
    }).observe(host);
  }
  // the hero gets a slow drift that builds while you read; the first-visit loader gets a quicker fall onto a drift that's already there
  const hero = $(".hero"); if (hero) holidaySnow(hero, { scale: 1.3, gap: 6, max: 220 });
  // a snow cap settling on the yellow roles band: lumpy, overhanging the edge a little, and slowly getting deeper
  const band = $(".roles");
  if (band) {
    const cap = document.createElement("canvas"); cap.className = "roles-snow"; cap.setAttribute("aria-hidden", "true"); band.prepend(cap);
    const g = cap.getContext("2d"); const UP = 26, DOWN = 10;
    let w = 0, depth = reduced ? 13 : 4, seed = Array.from({ length: 400 }, () => Math.random());
    const paint = () => {
      const r = band.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
      if (Math.round(r.width) !== w) { w = Math.round(r.width); cap.width = w * dpr; cap.height = (UP + DOWN) * dpr; cap.style.width = w + "px"; cap.style.height = UP + DOWN + "px"; }
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, UP + DOWN);
      const step = 6, n = Math.ceil(w / step) + 1, top = [];
      for (let i = 0; i <= n; i++) { const t = i / n; top.push(UP - depth * (.72 + .28 * Math.sin(t * 19 + seed[0] * 6) * .5 + .28 * seed[i % 400] * .6) - Math.sin(t * 7 + seed[1] * 5) * depth * .18); }
      // shadow cast down onto the band
      g.fillStyle = "rgba(90,70,20,.16)"; g.filter = "blur(2.5px)"; g.fillRect(0, UP + 1, w, 4); g.filter = "none";
      // the cap, with little clumps hanging over the front edge
      g.beginPath(); g.moveTo(0, UP + 1);
      for (let i = 0; i <= n; i++) g.lineTo(i * step, top[i]);
      g.lineTo(w, UP + 1);
      for (let i = n; i >= 0; i -= 1) { const hang = seed[(i * 7) % 400] > .86 ? 2 + seed[(i * 3) % 400] * Math.min(7, depth * .45) : seed[(i * 5) % 400] * 1.4; g.lineTo(i * step, UP + 1 + hang); }
      g.closePath();
      const gr = g.createLinearGradient(0, UP - depth, 0, UP + DOWN); gr.addColorStop(0, "#ffffff"); gr.addColorStop(.7, "#f8fafd"); gr.addColorStop(1, "#e7ecf4");
      g.fillStyle = gr; g.fill();
      g.strokeStyle = "rgba(140,150,170,.25)"; g.lineWidth = 1; g.beginPath(); for (let i = 0; i <= n; i++) (i ? g.lineTo : g.moveTo).call(g, i * step, top[i] + 1.5); g.stroke();
    };
    paint(); addEventListener("resize", paint);
    if (!reduced) {
      let on = false, tm = 0;
      const grow = () => { if (!on || depth >= 17) return; depth = Math.min(17, depth + .25); paint(); tm = setTimeout(grow, 900); };
      new IntersectionObserver(([e]) => { on = e.isIntersecting; clearTimeout(tm); if (on) grow(); }).observe(band);
    }
  }
  const ld = $(".loader"); if (ld && ld.isConnected) holidaySnow(ld, { base: 22, maxH: 70, speed: 2.2, gap: 5, max: 260, scale: 1.6, cls: "holiday-sky--loader" });
})();
