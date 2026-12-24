/* =============================================================================
   world.js — INTERNATIONAL PAGE
   =============================================================================
   1. title()      split-flap title from CV.worldTitle
   2. drawMap()    world map (SVG) with 3 filters, one at a time:
                     nat    → my countries filled with their flag      (CV.nationalities)
                     lang   → one colour per language, stripes if 2+, lighter if not official (CV.languages + countries.js)
                     cities → dots, route, Europe frame                (CV.cities)
   3. europe       the Europe zoom panel (same layers, own projection)
   4. side()       airport board of cities + legends
      flapWave()   the board's letters flip over from time to time, like an old split-flap board
   5. motion()     a plane along the route from time to time, a boat across the Atlantic
   6. filters      one at a time; they change by themselves every AUTO_EVERY ms until a button is clicked
   7. selection    click a city/row → Selection (timeline lights up); the reverse too
   ============================================================================= */
(function () {
  const ROOT = Shell.root;
  const LANG = Object.fromEntries(CV.languages.map(l => [l.id, l]));
  const NAT = Object.fromEntries(CV.nationalities.map(n => [n.countryId, n]));
  // LIGHTER COLOUR of the countries where a language is common but not official (second list of countries.js)
  const USED_STRENGTH = 0.45;       // 1 = same as official, 0 = white
  const lighter = hex => "rgb(" + [1, 3, 5].map(p => Math.round(parseInt(hex.substr(p, 2), 16) * USED_STRENGTH + 255 * (1 - USED_STRENGTH))).join(",") + ")";
  const lightOf = lang => lang.light || lighter(lang.color);   // "light" in cv-data.js wins
  const layers = { nat: true, lang: false, cities: false };    // the filter shown first; only one is true at a time
  const AUTO_EVERY = 5000;                                     // ms between two filters, until the visitor clicks one
  const EU_BOUNDS = [[-11, 35.5], [19, 57.5]];                 // [lon,lat] corners of the Europe frame

  // ANDORRA SETTINGS (Europe zoom): outline [lon,lat] from Natural Earth, 1 = real size
  const ANDORRA_SCALE = 5;
  const ANDORRA_CENTRE = [1.58, 42.54];
  const ANDORRA = [[1.708,42.502],[1.676,42.49],[1.651,42.494],[1.64,42.467],[1.546,42.45],[1.517,42.429],[1.449,42.435],[1.438,42.453],[1.406,42.487],[1.449,42.504],[1.445,42.521],[1.406,42.529],[1.427,42.566],[1.424,42.59],[1.453,42.602],[1.467,42.642],[1.543,42.649],[1.607,42.619],[1.723,42.61],[1.712,42.59],[1.766,42.563],[1.723,42.549]];

  const geo = topojson.feature(WORLD_TOPOLOGY, WORLD_TOPOLOGY.objects.countries).features
                .filter(f => f.id !== "010");                  // no Antarctica
  const idOf = f => String(f.id).padStart(3, "0");

  /* unique cities (Paris ×3 → one marker), in first-stay order */
  const places = [];
  CV.cities.slice().sort(Dates.byStart).forEach(c => {
    let p = places.find(x => x.name === c.name);
    if (!p) places.push(p = { name: c.name, names: c.names, coords: c.coords, stays: [], inEurope: !!c.inEurope });
    p.stays.push(c.id);
  });

  /* ---------------------------------------------------------------- 1 · split-flap title */
  function title() {
    const el = document.getElementById("flap"), txt = I18N.t(CV.worldTitle);
    el.setAttribute("aria-label", txt);
    el.innerHTML = [...txt].map(ch => ch === " " ? '<span class="gap"></span>' : `<span class="tile" aria-hidden="true">${ch}</span>`).join("");
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // flip animation: each tile cycles random letters before settling
    const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    el.querySelectorAll(".tile").forEach((t, i) => {
      const final = t.textContent; let n = 6 + (i % 7);
      const tick = () => { if (n-- <= 0) { t.textContent = final; return; } t.textContent = A[Math.random() * A.length | 0]; setTimeout(tick, 55); };
      setTimeout(tick, i * 25);
    });
  }

  /* ---------------------------------------------------------------- 2 · map */
  const NS = "http://www.w3.org/2000/svg";
  function el(tag, attrs, parent) {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    parent && parent.appendChild(n);
    return n;
  }

  /** <defs>: one flag pattern per nationality, one stripe pattern per language combination */
  function defs(svg, prefix) {
    const d = el("defs", {}, svg);
    CV.nationalities.forEach(n => {
      const p = el("pattern", { id: `${prefix}flag-${n.countryId}`, patternUnits: "objectBoundingBox", patternContentUnits: "objectBoundingBox", width: 1, height: 1 }, d);
      el("image", { href: ROOT + n.flag, width: 1, height: 1, preserveAspectRatio: "none" }, p);
    });
    const combos = new Set(Object.values(COUNTRY_LANGUAGES).filter(l => l.length > 1).map(l => l.join("-")));
    combos.forEach(key => {
      const ids = key.split("-"), w = 6;
      const p = el("pattern", { id: `${prefix}stripes-${key}`, patternUnits: "userSpaceOnUse", width: w * ids.length, height: w * ids.length, patternTransform: "rotate(45)" }, d);
      ids.forEach((id, i) => el("rect", { x: i * w, y: 0, width: w, height: w * ids.length, fill: LANG[id].color }, p));
    });
  }

  /** Catalonia + Valencia: yellow and red stripes over Spain (points: CATALAN_AREA in countries.js) */
  const CATALAN_STRIPE = { "w-": 1.6, "e-": 3 };       // width of a stripe on the world map / on the Europe zoom
  function catalanArea(g, proj, path, prefix) {
    const spain = geo.find(f => idOf(f) === "724");
    if (!layers.lang || (layers.nat && NAT["724"]) || !CATALAN_AREA.length || !spain) return;
    const w = CATALAN_STRIPE[prefix], d = el("defs", {}, g);
    const p = el("pattern", { id: prefix + "catalan", patternUnits: "userSpaceOnUse", width: w * 2, height: w * 2, patternTransform: "rotate(45)" }, d);
    [LANG.es, LANG.ca].forEach((l, i) => el("rect", { x: i * w, y: 0, width: w, height: w * 2, fill: l.color }, p));
    el("path", { d: path(spain) }, el("clipPath", { id: prefix + "spain" }, d));
    el("path", { d: "M" + CATALAN_AREA.map(c => proj(c).map(v => v.toFixed(1)).join(",")).join("L") + "Z",
                 fill: `url(#${prefix}catalan)`, "clip-path": `url(#${prefix}spain)`, "pointer-events": "none" }, g);
  }

  /** Fill of a country given the active layers (flag wins over language) */
  function fillOf(id, prefix) {
    if (layers.nat && NAT[id]) return `url(#${prefix}flag-${id})`;
    const langs = COUNTRY_LANGUAGES[id];
    if (layers.lang && langs) return langs.length > 1 ? `url(#${prefix}stripes-${langs.join("-")})` : LANG[langs[0]].color;
    const used = COUNTRY_LANGUAGES_USED[id];
    if (layers.lang && used) return lightOf(LANG[used[0]]);
    return null;                                 // → default land colour from CSS
  }

  // flag on the mainland and Corsica only, not on overseas France: [west, south, east, north]
  const FLAG_ONLY_IN = { "250": [-6, 41, 10, 52] };
  const flagged = (id, shape) => {
    const b = FLAG_ONLY_IN[id]; if (!b) return true;
    const [x, y] = d3.geoCentroid(shape);
    return x > b[0] && x < b[2] && y > b[1] && y < b[3];
  };

  function drawCountries(svg, path, prefix) {
    const g = el("g", { class: "countries" }, svg);
    geo.forEach(f => {
      const id = idOf(f), fill = fillOf(id, prefix), flag = layers.nat && NAT[id];
      // a flag is stretched over the shape it fills: one shape per piece of land, so that distant
      // parts (Hawaii, Alaska…) get their own flag instead of pulling the main one out of place
      const shapes = flag && f.geometry.type === "MultiPolygon"
        ? f.geometry.coordinates.map(c => ({ type: "Polygon", coordinates: c })) : [f];
      shapes.forEach(s => {
        const d = path(s); if (!d) return;
        const p = el("path", { d, class: "land", "data-country": id }, g);
        if (fill && (!flag || flagged(id, s))) p.style.fill = fill;
      });
    });
  }

  function cityMarker(g, proj, place, opts = {}) {
    const [x, y] = proj(place.coords);
    const m = el("g", { class: "city", tabindex: 0, role: "button", "data-city": place.name, "aria-label": CVData.cityName(place) }, g);
    el("circle", { cx: x, cy: y, r: opts.r || 5 }, m);
    const n = place.stays.length;
    const t = el("text", { x: x + (opts.left ? -9 : 9), y: y - 7, "text-anchor": opts.left ? "end" : "start" }, m);
    t.textContent = CVData.cityName(place).toUpperCase() + (n > 1 ? ` ×${n}` : "");
    const pick = () => Selection.set("city", CVData.idsForCityName(place.name), { name: place.name, label: () => CVData.cityName(place) });
    m.addEventListener("click", e => { e.stopPropagation(); pick(); });
    m.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } });
  }

  let projW, routeD = "";
  function drawMap() {
    const svg = document.getElementById("map");
    svg.innerHTML = "";
    projW = d3.geoNaturalEarth1().fitExtent([[10, 10], [990, 510]], { type: "FeatureCollection", features: geo });
    const path = d3.geoPath(projW);
    defs(svg, "w-");
    el("path", { d: path(d3.geoGraticule10()), class: "graticule" }, svg);
    drawCountries(svg, path, "w-");
    catalanArea(svg, projW, path, "w-");

    const top = el("g", { class: "overlay" }, svg);
    if (layers.cities) {
      // route: great-circle arcs between consecutive cities (chronological)
      const seq = CV.cities.slice().sort(Dates.byStart).map(c => c.coords);
      routeD = "";
      for (let i = 1; i < seq.length; i++) {
        if (seq[i][0] === seq[i - 1][0] && seq[i][1] === seq[i - 1][1]) continue;
        const ip = d3.geoInterpolate(seq[i - 1], seq[i]);
        routeD += "M" + d3.range(0, 1.0001, 0.05).map(t => projW(ip(t)).map(v => v.toFixed(1)).join(",")).join("L");
      }
      el("path", { d: routeD, class: "route", id: "route" }, top);
      // Europe frame (click → zoom panel)
      const [[x0, y1], [x1, y0]] = [projW(EU_BOUNDS[0]), projW(EU_BOUNDS[1])];
      const fr = el("rect", { x: x0, y: y0, width: x1 - x0, height: y1 - y0, class: "eu-frame", tabindex: 0, role: "button", "aria-label": I18N.ui("aZoomEurope") }, top);
      const lab = el("text", { x: x0 + 6, y: y0 - 6, class: "eu-label" }, top); lab.textContent = I18N.ui("europe").toUpperCase();
      fr.addEventListener("click", e => { e.stopPropagation(); toggleEurope(); });
      fr.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggleEurope(); } });
      places.filter(p => !p.inEurope).forEach(p => cityMarker(top, projW, p, { left: p.coords[0] < -110 }));
      el("path", { class: "plane", id: "plane", d: PLANE, opacity: 0 }, top);
      el("path", { class: "boat", id: "boat", d: BOAT }, top);
    }
    paint();
  }

  /* ---------------------------------------------------------------- 3 · Europe zoom */
  const europe = document.getElementById("europe");
  function toggleEurope(open = europe.hidden) {
    europe.hidden = !open;
    if (open) drawEurope();
  }
  function drawEurope() {
    const svg = document.getElementById("mapEU");
    svg.innerHTML = "";
    // fit the 4 corners of EU_BOUNDS (a MultiPoint avoids polygon-winding surprises)
    const [[a, b], [c, d]] = EU_BOUNDS;
    const box = { type: "MultiPoint", coordinates: [[a, b], [c, b], [c, d], [a, d], [(a + c) / 2, d]] };
    const proj = d3.geoConicConformal().rotate([-4, 0]).parallels([40, 55]).fitExtent([[10, 10], [390, 370]], box);
    const path = d3.geoPath(proj);
    defs(svg, "e-");
    el("clipPath", { id: "euclip" }, svg).appendChild(el("rect", { width: 400, height: 380 }));
    const g = el("g", { "clip-path": "url(#euclip)" }, svg);
    drawCountries(g, path, "e-");
    catalanArea(g, proj, path, "e-");
    const top = el("g", {}, svg);
    // Andorra is missing from the world map data (too small): its real outline, enlarged, in the
    // colour of its language. No name and a thin line, so that it does not look like a city dot.
    if (layers.lang) {
      const [ax, ay] = proj(ANDORRA_CENTRE);
      const pts = ANDORRA.map(p => { const [x, y] = proj(p); return [ax + (x - ax) * ANDORRA_SCALE, ay + (y - ay) * ANDORRA_SCALE].map(v => v.toFixed(1)).join(","); });
      el("path", { d: "M" + pts.join("L") + "Z", class: "andorra", fill: LANG.ca.color }, top);
    }
    if (layers.cities) places.filter(p => p.inEurope).forEach(p => cityMarker(top, proj, p, { left: p.name === "London" || p.name === "Poitiers" }));
    paint();
  }
  document.getElementById("europeClose").addEventListener("click", () => toggleEurope(false));

  /* ---------------------------------------------------------------- 4 · right column */
  function side() {
    const tb = document.querySelector("#board tbody");
    tb.innerHTML = CV.cities.slice().sort(Dates.byStart).map(c => {
      const now = Dates.isOngoing(c);
      const cells = [Dates.label(c).toUpperCase(), CVData.cityName(c).toUpperCase(), c.country, now ? I18N.t(CV.timeline.nowLabel) : I18N.ui("landed").toUpperCase()];
      return `<tr data-id="${c.id}" tabindex="0" class="${now ? "is-now" : ""}" aria-label="${cells.join(", ")}">
        ${cells.map(txt => `<td>${[...txt].map(ch => `<span class="fl" data-ch="${ch}">${ch}</span>`).join("")}</td>`).join("")}</tr>`;
    }).join("");
    tb.querySelectorAll("tr").forEach(tr => {
      const c = CV.cities.find(x => x.id === tr.dataset.id);
      const pick = () => Selection.set("city", CVData.idsForCityName(c.name), { name: c.name, label: () => CVData.cityName(c) });
      tr.addEventListener("click", pick);
      tr.addEventListener("keydown", e => { if (e.key === "Enter") pick(); });
    });
    document.getElementById("langLegend").innerHTML = CV.languages.map(l =>
      `<li><span class="sw" style="background:${l.color}"></span>${I18N.t(l.name)}<small>${I18N.t(l.level)}</small></li>`).join("") +
      // one more line for each language that is common somewhere without being official (countries.js)
      CV.languages.filter(l => Object.values(COUNTRY_LANGUAGES_USED).some(ids => ids[0] === l.id)).map(l =>
        `<li class="legend-key"><span class="sw" style="background:${lightOf(l)}"></span>${I18N.t(l.name)} ${I18N.ui("notOfficial")}</li>`).join("");
    document.getElementById("natLegend").innerHTML = CV.nationalities.map(n =>
      `<li><img src="${ROOT + n.flag}" alt="">${I18N.t(n.name)}</li>`).join("");
  }

  /* Split-flap effect of the board. Each letter shows a few wrong letters before the right one; for
     each of them the top half folds down over the bottom half (the two halves: .fl in world.css).
     It waits while the mouse is on the board or the tab is hidden; off with "reduce motion". */
  // FLAP SETTINGS (times in milliseconds)
  const FLAP_FIRST = 1200;          // first wave after the page opens
  const FLAP_EVERY = 15000;         // then one wave every 15 s
  const FLAP_SPEED = 110;           // time for one letter to fold (bigger = slower)
  const FLAP_TURNS = [3, 7];        // wrong letters shown before the right one: from … to …
  const FLAP_ROW_DELAY = 130;       // each row starts a little after the one above…
  const FLAP_LETTER_DELAY = 22;     // …and each letter a little after the one on its left
  function flipTo(tile, ch) {
    tile.dataset.old = tile.textContent;
    tile.textContent = ch;
    const t = { duration: FLAP_SPEED, easing: "linear" };
    tile.animate([{ opacity: 1, transform: "rotateX(0)" }, { opacity: 1, transform: "rotateX(-90deg)", offset: .5 }, { opacity: 0, transform: "rotateX(-90deg)", offset: .51 }, { opacity: 0, transform: "rotateX(-90deg)" }], { ...t, pseudoElement: "::before" });
    tile.animate([{ opacity: 1, clipPath: "inset(50% 0 0 0)" }, { opacity: 1, clipPath: "inset(50% 0 0 0)", offset: .5 }, { opacity: 1, clipPath: "inset(100% 0 0 0)" }], { ...t, pseudoElement: "::after" });
  }
  function flapWave() {
    const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZ", NUM = "0123456789", [lo, hi] = FLAP_TURNS;
    document.querySelectorAll("#board tr").forEach((tr, r) => tr.querySelectorAll(".fl").forEach((tile, i) => {
      const final = tile.dataset.ch, set = NUM.includes(final) ? NUM : ABC;
      if (final === " ") return;
      let n = lo + Math.floor(Math.random() * (hi - lo + 1));
      const step = () => {
        if (!tile.isConnected) return;                    // the board was redrawn (language change)
        flipTo(tile, n > 0 ? set[Math.random() * set.length | 0] : final);
        if (n-- > 0) setTimeout(step, FLAP_SPEED);
      };
      setTimeout(step, r * FLAP_ROW_DELAY + i * FLAP_LETTER_DELAY);
    }));
  }
  function flapBoard() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const wave = () => { if (!document.hidden && !document.querySelector("#board:hover")) flapWave(); };
    setTimeout(wave, FLAP_FIRST);
    setInterval(wave, FLAP_EVERY);
  }

  /* ---------------------------------------------------------------- 5 · plane & boat */
  const PLANE = "M0-1.2 8-1 11-4.5h1.6L10.6-.9H15l1.6-1.9h1.1l-1 2.8 1 2.8h-1.1L15 .9h-4.4l2 3.6H11L8 1 0 1.2Z";   // small airliner, drawn nose at 0, tail to +x
  // PLANE SETTINGS (change freely)
  const PLANE_FLIP = true;          // the drawing points backwards: true turns it round so the nose leads
  const PLANE_HIDE_IN_EUROPE = true; // hide the plane inside the yellow Europe frame (the hops there are too short: it spun)
  const PLANE_LOOKAHEAD = 6;        // px ahead used to aim the nose (bigger = smoother turns)
  const BOAT = "M-9 0h18l-3 4H-6Z M-1-9v9h1v-9Z M0-9l6 7H0Z";
  function motion() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let t0 = performance.now();
    const flyEvery = 9000, flyFor = 4200;                 // one flight every 9 s, lasting 4.2 s
    function frame(now) {
      const route = document.getElementById("route"), plane = document.getElementById("plane"), boat = document.getElementById("boat");
      if (route && plane) {
        const k = ((now - t0) % flyEvery) / flyFor;
        if (k <= 1) {
          const L = route.getTotalLength(), s = L * k;
          const a = route.getPointAtLength(s);
          const b = route.getPointAtLength(Math.min(L, s + PLANE_LOOKAHEAD)), b0 = route.getPointAtLength(Math.max(0, s - PLANE_LOOKAHEAD));
          const [fx, fy] = s + PLANE_LOOKAHEAD <= L ? [b.x - a.x, b.y - a.y] : [a.x - b0.x, a.y - b0.y];
          const ang = Math.atan2(fy, fx) * 180 / Math.PI;
          const f = document.querySelector(".map .eu-frame");
          const inEU = PLANE_HIDE_IN_EUROPE && f && (() => { const x = +f.getAttribute("x"), y = +f.getAttribute("y"); return a.x > x && a.x < x + +f.getAttribute("width") && a.y > y && a.y < y + +f.getAttribute("height"); })();
          plane.setAttribute("transform", `translate(${a.x} ${a.y}) rotate(${ang}) scale(${PLANE_FLIP ? -0.9 : 0.9} .9)`);
          plane.setAttribute("opacity", inEU ? 0 : 1);
        } else plane.setAttribute("opacity", 0);
      }
      if (boat && projW) {                                // Atlantic crossing, 30 s, west → east
        const k = ((now - t0) % 30000) / 30000;
        const [x, y] = projW([-70 + 58 * k, 38 + 4 * Math.sin(k * Math.PI)]);
        boat.setAttribute("transform", `translate(${x} ${y}) scale(.8)`);
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  /* ---------------------------------------------------------------- 6 · filters */
  let auto = null;                                       // the timer, until a button is clicked
  function show(layer) {
    Object.keys(layers).forEach(k => layers[k] = k === layer);
    document.querySelectorAll(".layer").forEach(b => b.setAttribute("aria-pressed", layers[b.dataset.layer]));
    document.querySelector(".world").dataset.layer = layer;   // help text, and right column on a phone (world.css)
    drawMap(); if (!europe.hidden) drawEurope();
    Shell.fit();
  }
  function autoFilters() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    auto = setInterval(() => {
      if (document.hidden || !europe.hidden || Selection.get()) return;      // someone is looking at a city or at Europe: wait
      const all = Object.keys(layers);
      show(all[(all.findIndex(k => layers[k]) + 1) % all.length]);
    }, AUTO_EVERY);
  }
  document.querySelectorAll(".layer").forEach(b => b.addEventListener("click", () => {
    clearInterval(auto); auto = null;
    show(b.dataset.layer);
  }));

  /* ---------------------------------------------------------------- 7 · selection */
  function paint(sel = Selection.get()) {
    document.querySelectorAll(".city").forEach(m => {
      const stays = CVData.staysNamed(m.dataset.city).map(c => c.id);
      const on = !!sel && stays.some(id => sel.ids.includes(id));
      m.classList.toggle("is-on", on); m.classList.toggle("is-dim", !!sel && !on);
    });
    Selection.paint(document.getElementById("board"));
  }
  Selection.on(sel => {
    if (sel && sel.source === "city" && auto && !layers.cities) show("cities");   // city clicked in the board: show it on the map
    paint(sel);
  });
  document.getElementById("screen").addEventListener("click", e => { if (!e.target.closest(".city, .europe, .eu-frame")) Selection.clear(); });

  /* ---------------------------------------------------------------- boot */
  function init() {
    title(); side(); show(Object.keys(layers).find(k => layers[k])); flapBoard(); motion(); autoFilters();
  }
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init();
  I18N.onChange(() => { title(); side(); drawMap(); if (!europe.hidden) drawEurope(); });
})();
