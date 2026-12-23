/* =============================================================================
   shell.js — WHAT EVERY PAGE SHARES
   =============================================================================
   · top bar: logo, the zoom scale WORLD 1:40M — CITY 1:20k — CHIP 1:0.001, EN · ES · FR · CA
   · the TIMELINE ▴ button + drawer at the bottom (drawing itself: timeline.js)
   · zoom transition between pages (none if "reduce motion" is on, or towards home)

   Each HTML page only needs:  <body data-page="world" data-root="../">
     data-page: home | world | city | chip      data-root: path back to the site root
   ============================================================================= */

window.Shell = (function () {

  const LEVELS = { home: 0, world: 1, city: 2, chip: 3 };   // depth of each page in the zoom
  const SCALE = [                                           // the zoom scale in the top bar
    { page: "world", key: "world", ratio: "1:40M",   href: "world/" },
    { page: "city",  key: "city",  ratio: "1:20k",   href: "city/"  },
    { page: "chip",  key: "chip",  ratio: "1:0.001", href: "chip/"  }
  ];

  const body = document.body;
  const page = body.dataset.page || "home";
  const root = body.dataset.root || "./";

  /* ---------------------------------------------------------------- top bar */
  function buildTopbar() {
    const P = CV.person;
    const bar = document.createElement("header");
    bar.className = "topbar";
    bar.innerHTML = `
      <a class="logo" href="${root}" data-i18n-aria="aHome">${P.initials[0]}<span>${P.initials[1]}</span></a>
      <nav class="zoomscale" data-i18n-aria="aZoomLevel">
        ${SCALE.map((s, i) => `
          ${i ? '<span class="zs-link" aria-hidden="true"></span>' : ""}
          <a href="${root}${s.href}" class="${s.page === page ? "is-current" : ""}"
             ${s.page === page ? 'aria-current="page"' : ""}>
             <b data-i18n="${s.key}"></b> <small>${s.ratio}</small></a>`).join("")}
      </nav>
      <div class="langs" role="group" data-i18n-aria="aLanguage">
        ${I18N.LANGS.map(l => `<button type="button" data-lang="${l}">${l.toUpperCase()}</button>`).join('<span aria-hidden="true">·</span>')}
      </div>`;
    body.prepend(bar);
    bar.querySelectorAll("[data-lang]").forEach(b => b.addEventListener("click", () => I18N.set(b.dataset.lang)));
    const mark = () => bar.querySelectorAll("[data-lang]").forEach(b => b.classList.toggle("is-current", b.dataset.lang === I18N.lang));
    mark(); I18N.onChange(mark);
  }

  /* ---------------------------------------------------------------- timeline drawer */
  const OPENS_TIMELINE = ["station", "pin", "city"];   // skills (City, Chip) and cities (World)
  let drawer, toggleBtn, status;
  function buildTimeline() {
    drawer = document.createElement("section");
    drawer.className = "tl-drawer";
    drawer.dataset.i18nAria = "timeline";
    drawer.innerHTML = `
      <button type="button" class="tl-toggle" aria-expanded="false">
        <span data-i18n="timeline"></span> <span class="tl-arrow" aria-hidden="true">▴</span>
        <span class="tl-status"></span></button>
      <div class="tl-body"><div class="tl-canvas"></div></div>`;
    body.append(drawer);
    toggleBtn = drawer.querySelector(".tl-toggle");
    status = drawer.querySelector(".tl-status");
    toggleBtn.addEventListener("click", () => openTimeline(!drawer.classList.contains("is-open")));
    Timeline.mount(drawer.querySelector(".tl-canvas"));
    new ResizeObserver(fitPage).observe(drawer);       // window resized, language changed…

    // RULE · only the kinds of click listed in OPENS_TIMELINE open the drawer. Any other selection
    // (an experience: "line" on City, "part" on Chip) leaves it as it is, open or closed; if it is
    // open, it lights up all the same. The label next to the button is always written.
    Selection.on(sel => {
      if (sel && OPENS_TIMELINE.includes(sel.source)) openTimeline(true);
      writeStatus(sel);
    });
    I18N.onChange(() => writeStatus(Selection.get()));
  }
  /** What is selected, next to the button. `label` is a function, so that it follows the language. */
  function writeStatus(sel) {
    const label = sel && sel.extra && sel.extra.label;
    status.textContent = label ? "· " + (typeof label === "function" ? label() : label) : "";
  }
  /** Tells the CSS how tall the open drawer is (--tl-h, 0 when closed): the page can then scroll above
      it, and the metro map / the circuit shrink to stay clickable (city.css, chip.css). */
  function fitPage() {
    const open = drawer.classList.contains("is-open");
    body.classList.toggle("tl-open", open);
    document.documentElement.style.setProperty("--tl-h", (open ? drawer.offsetHeight : 0) + "px");
  }
  function openTimeline(open) {
    drawer.classList.toggle("is-open", open);
    toggleBtn.setAttribute("aria-expanded", open);
    if (open) Timeline.render();
    fitPage();
  }

  /* ---------------------------------------------------------------- zoom transitions
     The site plays the zoom itself, in two halves, so it is the same in every browser:
       1. on a click, the page being left zooms away   (.leave-zoom-in / .leave-zoom-out)
       2. the new page finishes the movement            (.enter-zoom-in / .enter-zoom-out)
     Deeper page = zoom in, shallower = zoom out, back to the home page = no effect.
     The movements and the second half's duration are in base.css, "PAGE TRANSITIONS". */
  const LEAVE_MS = 450;                          // first half, in ms: same value as --zoom-leave in base.css
  const KEY = "cv-level";                        // the level we come from, kept for the next page
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const ZOOMS = ["leave-zoom-in", "leave-zoom-out", "enter-zoom-in", "enter-zoom-out"];
  function levelOf(url) {
    const p = new URL(url, location.href).pathname;
    return p.includes("/chip/") ? 3 : p.includes("/city/") ? 2 : p.includes("/world/") ? 1 : 0;
  }
  /** "zoom-in", "zoom-out" or null (no effect) */
  function direction(from, to) {
    if (to === LEVELS.home || to === from) return null;
    return to > from ? "zoom-in" : "zoom-out";
  }
  /** second half: also after the browser's Back / Forward buttons */
  function arrive() {
    let from = null;
    try { from = sessionStorage.getItem(KEY); sessionStorage.removeItem(KEY); } catch (e) { /* private mode */ }
    body.classList.remove(...ZOOMS);
    const dir = from !== null && !calm.matches && direction(+from, LEVELS[page]);
    if (dir) body.classList.add("enter-" + dir);
  }
  arrive();
  window.addEventListener("pageshow", e => { if (e.persisted) arrive(); });
  window.addEventListener("pagehide", () => { try { sessionStorage.setItem(KEY, LEVELS[page]); } catch (e) { /* private mode */ } });
  body.addEventListener("animationend", e => { if (e.target.parentNode === body && e.target.matches("main")) body.classList.remove("enter-zoom-in", "enter-zoom-out"); });
  document.addEventListener("click", e => {
    const a = e.target.closest("a[href]");
    if (!a || calm.matches || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    if (a.target || a.hasAttribute("download") || a.protocol !== location.protocol || a.host !== location.host) return;
    const dir = direction(LEVELS[page], levelOf(a.href));
    if (!dir) return;
    e.preventDefault();
    body.classList.remove(...ZOOMS);
    body.classList.add("leave-" + dir);
    setTimeout(() => { location.href = a.href; }, LEAVE_MS);
  });

  /* ---------------------------------------------------------------- boot */
  function init() {
    buildTopbar();
    buildTimeline();
    I18N.apply();
  }
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init();

  return { page, root, openTimeline };
})();
