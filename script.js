// Fade sections in as they scroll into view, one after another
const revealed = document.querySelectorAll(".reveal");

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.35, rootMargin: "0px 0px -10% 0px" }
  );
  revealed.forEach((el) => observer.observe(el));
} else {
  revealed.forEach((el) => el.classList.add("is-visible"));
}

// Six-ways carousel: arrow buttons, mouse drag, and arrow state at the ends
const carousel = document.querySelector(".carousel");

if (carousel) {
  const arrows = document.querySelectorAll(".arrow");
  const step = () => carousel.querySelector(".slide").offsetWidth + 20;

  // Remember where we're heading so quick repeated clicks add up
  let target = null;
  let clearTarget;
  arrows.forEach((btn) =>
    btn.addEventListener("click", () => {
      const max = carousel.scrollWidth - carousel.clientWidth;
      const base = target ?? carousel.scrollLeft;
      const index = Math.round(base / step()) + Number(btn.dataset.dir);
      target = Math.min(max, Math.max(0, index * step()));
      carousel.scrollTo({ left: target, behavior: "smooth" });
      clearTimeout(clearTarget);
      clearTarget = setTimeout(() => (target = null), 700);
    })
  );

  const updateArrows = () => {
    const max = carousel.scrollWidth - carousel.clientWidth - 2;
    arrows[0].disabled = carousel.scrollLeft <= 2;
    arrows[1].disabled = carousel.scrollLeft >= max;
  };
  carousel.addEventListener("scroll", updateArrows, { passive: true });
  window.addEventListener("resize", updateArrows);
  updateArrows();

  // Click-and-drag scrolling for mouse users (touch already swipes natively)
  let startX = 0;
  let startScroll = 0;
  let dragging = false;
  carousel.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse") return;
    dragging = true;
    startX = e.clientX;
    startScroll = carousel.scrollLeft;
    carousel.setPointerCapture(e.pointerId);
  });
  carousel.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    if (Math.abs(e.clientX - startX) > 4) carousel.classList.add("dragging");
    carousel.scrollLeft = startScroll - (e.clientX - startX);
  });
  const endDrag = () => {
    if (!dragging) return;
    dragging = false;
    // re-enable snapping, then settle on the nearest card
    const nearest = Math.round(carousel.scrollLeft / step()) * step();
    carousel.classList.remove("dragging");
    carousel.scrollTo({ left: nearest, behavior: "smooth" });
  };
  carousel.addEventListener("pointerup", endDrag);
  carousel.addEventListener("pointercancel", endDrag);
}

// Octopus diagram: the hub grows the six arms out on hover, click/tap, or
// keyboard (Enter/Space, or focus). While open, the arm nearest the mouse,
// or the arm focused/tapped, shows its bubble with the "how" and a spoken
// example. Under 720px the arms are a plain list, always shown.
const octo = document.querySelector(".octo");

if (octo) {
  const hub = octo.querySelector(".hub");
  const svg = octo.querySelector(".octo-arms");
  const arms = [...octo.querySelectorAll(".arm")];
  const marks = [...octo.querySelectorAll(".octo-arms [data-arm]")];
  const phone = () => window.matchMedia("(max-width: 960px)").matches;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const tips = [...svg.querySelectorAll("circle")].map((c) => ({
    id: c.dataset.arm,
    angle: Math.atan2(c.cy.baseVal.value - 270, c.cx.baseVal.value - 500),
  }));

  const focusArm = (id) => {
    if (id === (octo.dataset.active || null)) return;
    if (id) octo.dataset.active = id;
    else delete octo.dataset.active;
    arms.forEach((arm) => {
      const on = arm.dataset.arm === id;
      arm.classList.toggle("on", on);
      arm.querySelector(".arm-label").setAttribute("aria-expanded", String(on));
    });
    marks.forEach((mark) => mark.classList.toggle("on", mark.dataset.arm === id));
    if (id) fitBubble(arms.find((arm) => arm.dataset.arm === id));
  };

  // keep the open bubble inside the page: narrow it, and if that's not
  // enough, slide it toward the centre (over the hub)
  const fitBubble = (arm) => {
    if (!arm || phone()) return;
    const sub = arm.querySelector(".arm-subs");
    sub.style.maxWidth = sub.style.right = sub.style.left = "";
    const a = arm.getBoundingClientRect();
    const edge = 12;
    const left = arm.classList.contains("arm-l");
    const room = left ? a.right - edge : document.documentElement.clientWidth - edge - a.left;
    const width = Math.min(300, Math.max(240, room));
    const shift = Math.max(0, width - room);
    sub.style.maxWidth = `${width}px`;
    if (shift) sub.style[left ? "right" : "left"] = `${-shift}px`;

    // open upward or downward, whichever fits inside the section
    if (!("up" in arm.dataset)) arm.dataset.up = arm.classList.contains("arm-up") ? "1" : "";
    arm.classList.toggle("arm-up", arm.dataset.up === "1");
    const bounds = (octo.closest(".hero") || document.body).getBoundingClientRect();
    const box = sub.getBoundingClientRect();
    if (!arm.classList.contains("arm-up") && box.bottom > bounds.bottom - edge) arm.classList.add("arm-up");
    else if (arm.classList.contains("arm-up") && box.top < bounds.top + edge) arm.classList.remove("arm-up");
  };

  let openedAt = 0;
  const setOpen = (open) => {
    if (open && !octo.classList.contains("open")) openedAt = Date.now();
    octo.classList.toggle("open", open);
    hub.setAttribute("aria-expanded", String(open));
    if (!open) focusArm(null);
  };
  const isOpen = () => octo.classList.contains("open");

  // mouse hover (touch screens fire click instead, handled below)
  hub.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse" && !phone()) setOpen(true); });
  octo.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse" && !phone() && !octo.querySelector(":focus-visible")) setOpen(false); });

  // click or tap the hub to open or close; Enter/Space do the same
  // (a click right after hover or focus opened it keeps it open)
  hub.addEventListener("click", () => {
    if (phone()) return;
    if (isOpen() && Date.now() - openedAt < 600) return;
    setOpen(!isOpen());
  });
  hub.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (!phone()) setOpen(!isOpen()); }
    if (e.key === "Escape") setOpen(false);
  });
  hub.addEventListener("focus", () => { if (!phone()) setOpen(true); });

  // each arm is a button: focusing or tapping it shows its bubble
  arms.forEach((arm) => {
    const label = arm.querySelector(".arm-label");
    label.addEventListener("focus", () => { if (phone()) return; setOpen(true); focusArm(arm.dataset.arm); });
    label.addEventListener("click", () => { if (phone()) return; setOpen(true); focusArm(arm.dataset.arm); });
    label.addEventListener("keydown", (e) => { if (e.key === "Escape") { setOpen(false); hub.focus(); } });
  });

  // close when focus leaves the diagram, or on a tap outside it
  octo.addEventListener("focusout", (e) => { if (!phone() && !octo.contains(e.relatedTarget)) setOpen(false); });
  document.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse" && isOpen() && !octo.contains(e.target)) setOpen(false); });

  octo.addEventListener("mousemove", (e) => {
    if (!isOpen() || phone()) return;
    // reading the open label keeps the focus where it is
    if (e.target.closest(".arm.on")) return;
    const box = hub.getBoundingClientRect();
    const overHub = e.clientX > box.left && e.clientX < box.right && e.clientY > box.top && e.clientY < box.bottom;
    if (overHub) return focusArm(null);

    // convert the cursor into the SVG's 1000×540 space and pick the closest arm by angle
    const r = svg.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 1000;
    const y = ((e.clientY - r.top) / r.height) * 540;
    const angle = Math.atan2(y - 270, x - 500);
    const gap = (a) => Math.abs(Math.atan2(Math.sin(a - angle), Math.cos(a - angle)));
    const nearest = tips.reduce((best, tip) => (gap(tip.angle) < gap(best.angle) ? tip : best));
    focusArm(nearest.id);
  });

  // on phones every arm's text is shown, so say so to screen readers
  const syncPhone = () => {
    if (phone()) { setOpen(false); arms.forEach((arm) => arm.querySelector(".arm-label").setAttribute("aria-expanded", "true")); }
    else arms.forEach((arm) => arm.querySelector(".arm-label").setAttribute("aria-expanded", String(arm.classList.contains("on"))));
  };
  syncPhone();
  window.matchMedia("(max-width: 960px)").addEventListener("change", syncPhone);

  // an arm with several examples rotates them every 5 s while it's showing
  // (on phones the list is always showing); reduced motion keeps the first
  octo.querySelectorAll(".arm-example[data-examples]").forEach((el) => {
    let lines;
    try { lines = JSON.parse(el.dataset.examples); } catch { return; }
    if (!Array.isArray(lines) || lines.length < 2 || still) return;
    const arm = el.closest(".arm");
    let i = 0;
    setInterval(() => {
      const showing = phone() || arm.classList.contains("on");
      if (!showing) {
        if (i !== 0) { i = 0; el.textContent = lines[0]; }
        return;
      }
      i = (i + 1) % lines.length;
      el.classList.add("is-swapping");
      setTimeout(() => { el.textContent = lines[i]; el.classList.remove("is-swapping"); fitBubble(arm); }, 300);
    }, 5000);
  });
}

// Phone menu: the button toggles the nav links; picking a link closes it
const header = document.querySelector(".nav");
const menuButton = document.querySelector(".menu-toggle");

if (header && menuButton) {
  const setMenu = (open) => {
    header.classList.toggle("menu-open", open);
    menuButton.setAttribute("aria-expanded", String(open));
  };
  menuButton.addEventListener("click", () => setMenu(!header.classList.contains("menu-open")));
  header.querySelectorAll(".nav-links a").forEach((link) => link.addEventListener("click", () => setMenu(false)));
}

// What's different billboard: one example at a time, rotating on its own.
// The active dot's progress bar times each example; when it fills, the next one shows.
// Hovering or focusing pauses it, and reduced motion keeps it still.
const billboard = document.querySelector(".billboard");
if (billboard) {
  const card = billboard.closest(".diff-card");
  const slides = [...billboard.querySelectorAll(".bb-slide")];
  const dots = [...card.querySelectorAll(".bb-dot")];
  let current = 0;

  const show = (i) => {
    current = (i + slides.length) % slides.length;
    slides.forEach((s, n) => {
      s.classList.toggle("is-on", n === current);
      s.toggleAttribute("aria-hidden", n !== current);
    });
    dots.forEach((d) => {
      d.classList.remove("is-on");
      d.removeAttribute("aria-current");
    });
    void dots[current].offsetWidth; // restart the progress bar
    dots[current].classList.add("is-on");
    dots[current].setAttribute("aria-current", "true");
  };

  dots.forEach((d, n) => {
    d.addEventListener("click", () => show(n));
    d.addEventListener("animationend", () => show(current + 1));
  });
  const pause = () => card.classList.add("billboard-paused");
  const resume = () => card.classList.remove("billboard-paused");
  billboard.addEventListener("mouseenter", pause);
  billboard.addEventListener("mouseleave", resume);
  card.addEventListener("focusin", pause);
  card.addEventListener("focusout", resume);
}

// Partners page charts: bars grow in and big numbers count up, once, when the
// chart scrolls into view. The final values are already in the HTML, so the
// charts read correctly if this never runs or motion is reduced.
const charts = document.querySelectorAll("[data-chart]");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (charts.length && "IntersectionObserver" in window && !reduceMotion) {
  document.documentElement.classList.add("charts-anim");
  const counters = document.querySelectorAll("[data-chart] [data-to]");
  counters.forEach((el) => (el.textContent = "0"));

  const countUp = (el) => {
    const to = parseFloat(el.dataset.to);
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - start) / 1300);
      el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))).toLocaleString("en-US");
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  const chartObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        entry.target.querySelectorAll("[data-to]").forEach(countUp);
        chartObserver.unobserve(entry.target);
      });
    },
    { threshold: 0.4 }
  );
  charts.forEach((c) => chartObserver.observe(c));
}

// Partners page impact calculator: outputs update as the inputs change
const calc = document.querySelector("[data-calc]");

if (calc) {
  const read = (name) => {
    const v = parseFloat(calc.elements[name].value.replace(/[^0-9.]/g, ""));
    return Number.isFinite(v) ? v : 0;
  };
  const update = () => {
    const avoided = read("discharges") * (read("rate") / 100) * (read("reduction") / 100);
    const saved = avoided * read("cost");
    calc.elements.avoided.value = (Math.round(avoided * 10) / 10).toLocaleString("en-US");
    calc.elements.saved.value = "$" + Math.round(saved).toLocaleString("en-US");
  };
  calc.addEventListener("input", update);
  calc.addEventListener("submit", (e) => e.preventDefault());
  // tidy thousands separators once a field is left
  calc.querySelectorAll("[data-commas]").forEach((input) =>
    input.addEventListener("change", () => {
      const v = read(input.name);
      if (v) input.value = v.toLocaleString("en-US");
    })
  );
  update();
}

// Copy-to-clipboard buttons (e.g. the pilot email address)
document.querySelectorAll("[data-copy]").forEach((btn) => {
  const status = btn.parentElement.querySelector("[role=status]");
  btn.addEventListener("click", async () => {
    const value = btn.dataset.copy;
    try {
      await navigator.clipboard.writeText(value);
      if (status) status.textContent = "Copied. Paste it into your email app.";
    } catch {
      // clipboard blocked: select the address so it can be copied by hand
      const addr = btn.parentElement.querySelector(".pilot-email-addr");
      if (addr) window.getSelection().selectAllChildren(addr);
      if (status) status.textContent = "Selected. Press Cmd+C (or Ctrl+C) to copy.";
    }
  });
});

// Household vectors (home page): draws how With You sees each household and the support
// it gets from the #household-vectors JSON. Hovering, focusing or tapping a factor lights
// the support it shaped; doing the same on a support row lights its factors.
const hhvGrid = document.querySelector("[data-hhv]");
const hhvData = document.getElementById("household-vectors");

if (hhvGrid && hhvData) {
  let data = null;
  try { data = JSON.parse(hhvData.textContent); } catch { data = null; }

  if (data) {
    const el = (tag, cls, text) => {
      const node = document.createElement(tag);
      if (cls) node.className = cls;
      if (text != null) node.textContent = text;
      return node;
    };
    const indexOf = (name) => data.factors.findIndex((f) => f.name === name);

    data.households.forEach((house) => {
      const card = el("article", "hhv-card");
      card.append(el("h4", "hhv-label", house.label), el("p", "hhv-desc", house.description));

      // which factors shaped at least one task
      const used = new Set();
      house.support.forEach((row) => (row.tags || []).forEach((t) => used.add(indexOf(t.factor))));

      const cols = el("div", "hhv-cols");
      const seeCol = el("div", "hhv-col");
      const doCol = el("div", "hhv-col");
      cols.append(seeCol, doCol);
      seeCol.append(el("p", "hhv-k", "How With You sees this household"));
      const vector = el("ul", "hhv-vector");
      vector.setAttribute("aria-label", `How With You sees ${house.label}: ` +
        data.factors.map((f, i) => `${f.name}, ${house.vector[i] || ""}`).join("; "));
      data.factors.forEach((f, i) => {
        const li = el("li");
        const chip = el("button", `hhv-chip${used.has(i) ? " is-driver" : ""}`);
        chip.type = "button";
        chip.dataset.f = i;
        chip.append(el("span", "hhv-chip-name", `${f.name}:`), document.createTextNode(` ${house.vector[i] || ""}`));
        li.append(chip);
        vector.append(li);
      });
      seeCol.append(vector);

      doCol.append(el("p", "hhv-k", "What With You does"));
      const list = el("ul", "hhv-support");
      house.support.forEach((row) => {
        const li = el("li");
        const btn = el("button", "hhv-row");
        btn.type = "button";
        btn.dataset.fs = (row.tags || []).map((t) => indexOf(t.factor)).filter((i) => i >= 0).join(",");
        btn.append(el("strong", "hhv-task", row.task), el("span", "hhv-does", row.does));
        const tags = el("span", "hhv-tags");
        (row.tags || []).forEach((t) => tags.append(el("span", "hhv-tag", t.text)));
        btn.append(tags);
        li.append(btn);
        list.append(li);
      });
      doCol.append(list);
      card.append(cols);
      hhvGrid.append(card);

      // highlighting
      const chips = [...card.querySelectorAll(".hhv-chip")];
      const rows = [...card.querySelectorAll(".hhv-row")];
      const rowFactors = (r) => (r.dataset.fs ? r.dataset.fs.split(",").map(Number) : []);
      let pinned = null;
      const clear = () => {
        card.classList.remove("is-lighting");
        [...chips, ...rows].forEach((n) => n.classList.remove("is-lit"));
      };
      const light = (target) => {
        clear();
        if (!target) return;
        let litChips;
        let litRows;
        if (target.classList.contains("hhv-chip")) {
          const f = Number(target.dataset.f);
          litChips = [target];
          litRows = rows.filter((r) => rowFactors(r).includes(f));
        } else {
          litRows = [target];
          litChips = rowFactors(target).map((f) => chips[f]).filter(Boolean);
        }
        card.classList.add("is-lighting");
        [...litChips, ...litRows].forEach((n) => n.classList.add("is-lit"));
      };
      const itemOf = (e) => e.target.closest(".hhv-chip, .hhv-row");
      card.addEventListener("pointerover", (e) => { const t = itemOf(e); if (t && e.pointerType === "mouse" && !pinned) light(t); });
      card.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse" && !pinned) clear(); });
      card.addEventListener("focusin", (e) => { const t = itemOf(e); if (t && !pinned) light(t); });
      card.addEventListener("focusout", (e) => { if (!card.contains(e.relatedTarget)) { pinned = null; clear(); } });
      card.addEventListener("click", (e) => {
        const t = itemOf(e);
        if (!t) return;
        if (pinned === t) { pinned = null; clear(); t.blur(); return; }
        pinned = t;
        light(t);
      });
      card.addEventListener("keydown", (e) => { if (e.key === "Escape") { pinned = null; clear(); } });
      document.addEventListener("pointerdown", (e) => { if (pinned && !card.contains(e.target)) { pinned = null; clear(); } });
    });
  }
}
