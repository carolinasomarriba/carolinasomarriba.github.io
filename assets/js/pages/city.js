/* =============================================================================
   city.js — SOCIAL SCIENCES PAGE (metro map)
   =============================================================================
   Data:   CV.metroLines (letter, colour, which experience) + that experience's socialSkills
           = the stations of the line, in route order.  Positions: LAYOUT.stations (layout.js)
   1. build()     route every line between its stations (45° bends), parallel lines on shared
                  sections, station markers, labels
   2. trains()    trains stop at each station, then go back the other way
   3. ticket()    the "Admit one" ticket of the current line (click = unfold)
   4. legend()    pastille + name, clickable
   5. selection   line / station / legend / ticket ↔ timeline, through Selection
   ============================================================================= */
(function () {
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.getElementById("metro");
  const GAP = LAYOUT.metroParallelGap, LW = LAYOUT.metroLineWidth;

  /* lines with their experience and stations */
  const LINES = CV.metroLines.map(l => {
    const item = CVData.byId(l.item);
    if (!item) { console.warn("[city] metro line", l.letter, "→ unknown item", l.item); return null; }
    return { ...l, item, stations: item.socialSkills || [] };
  }).filter(Boolean);

  /* station positions (missing ones are placed in a row at the bottom, with a warning) */
  const POS = {};
  let spare = 0;
  LINES.forEach(l => l.stations.forEach(s => {
    if (POS[s]) return;
    const def = LAYOUT.stations[s];
    if (def) POS[s] = { x: def.at[0], y: def.at[1], label: def.label || "e" };
    else { console.warn("[city] no position for station", s, "→ add it to LAYOUT.stations in layout.js"); POS[s] = { x: 60 + 120 * spare++, y: 545, label: "n" }; }
  }));

  const el = (tag, attrs, parent) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); parent && parent.appendChild(n); return n; };

  /* ---------------------------------------------------------------- 1 · routing */
  const key = (a, b) => [a, b].sort().join("|");

  /** Metro-style route between two stations: straight if possible, else one 45° bend */
  function octi(A, B) {
    const dx = B.x - A.x, dy = B.y - A.y;
    if (!dx || !dy || Math.abs(Math.abs(dx) - Math.abs(dy)) < 1) return [A, B];
    const d = Math.min(Math.abs(dx), Math.abs(dy));
    return [A, { x: A.x + Math.sign(dx) * d, y: A.y + Math.sign(dy) * d }, B];
  }

  /* RULE · lines sit SIDE BY SIDE, never on top of each other.
     Every line is first routed through the station centres. Then each piece of track is cut
     wherever another line's station or bend lies on it, so two lines that run along the same
     stretch (even between different stations, e.g. one skipping a stop) share the same pieces.
     On a piece used by n lines, each line is shifted sideways by LAYOUT.metroParallelGap,
     always in the same order: the order of CV.metroLines in cv-data.js (change it to untangle). */
  const P = p => Math.round(p.x) + "," + Math.round(p.y);        // point id
  const ORDER = LINES.map(l => l.letter);

  /** the line through the station centres, with the index of each station in it */
  function rawRoute(l) {
    const pts = [{ ...POS[l.stations[0]] }], st = [0];
    for (let i = 1; i < l.stations.length; i++) {
      octi(POS[l.stations[i - 1]], POS[l.stations[i]]).slice(1).forEach(p => pts.push({ x: p.x, y: p.y }));
      st.push(pts.length - 1);
    }
    return { pts, st };
  }
  const RAW = {};
  LINES.forEach(l => RAW[l.letter] = rawRoute(l));

  // cut every piece at the other lines' points lying on it
  const ALL = {};
  Object.values(RAW).forEach(r => r.pts.forEach(p => ALL[P(p)] = p));
  const onSeg = (p, a, b) => {
    const dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy;
    if (!L2) return -1;
    const t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / L2;
    const cross = Math.abs((p.x - a.x) * dy - (p.y - a.y) * dx) / Math.sqrt(L2);
    return t > 0.001 && t < 0.999 && cross < 1 ? t : -1;
  };
  Object.values(RAW).forEach(r => {
    const pts = [r.pts[0]], st = [0];
    let s = 1;
    for (let i = 1; i < r.pts.length; i++) {
      const a = r.pts[i - 1], b = r.pts[i];
      Object.values(ALL).map(p => [onSeg(p, a, b), p]).filter(x => x[0] > 0).sort((u, v) => u[0] - v[0]).forEach(x => pts.push({ ...x[1] }));
      pts.push(b);
      if (r.st[s] === i) { st.push(pts.length - 1); s++; }
    }
    r.pts = pts; r.st = st;
  });

  /* RULE · lines sit SIDE BY SIDE in CORRIDORS, with no needless crossings and no little steps.
     A corridor = every piece of track lying on the same straight line (same direction, same
     axis). Each line keeps ONE lane for the whole corridor, so lines that join or leave never
     make the others shift (that was causing the small steps).
     Lane order: a line sits on the side it comes from and goes to (looking LAYOUT.metroLookAhead
     px beyond where it enters / leaves the corridor). Where a line enters or leaves AT A STATION,
     that end counts only LAYOUT.metroStationWeight: lines may swap there, hidden under the
     station block, instead of crossing out on the open track.
     Lines that run together all the way keep the order of CV.metroLines in cv-data.js. */
  function walk(r, i, step, dist) {                                // point `dist` px along the line from vertex i
    let acc = 0, j = i;
    while (j + step >= 0 && j + step < r.pts.length && acc < dist) {
      acc += Math.hypot(r.pts[j + step].x - r.pts[j].x, r.pts[j + step].y - r.pts[j].y); j += step;
    }
    return r.pts[j];
  }
  const STATION_PTS = new Set(Object.values(POS).map(P));
  /** corridor of the piece a→b: its id, its direction and its normal (same for both travel directions) */
  function corridorOf(a, b) {
    let dx = b.x - a.x, dy = b.y - a.y; const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L;
    if (dx < -1e-6 || (Math.abs(dx) < 1e-6 && dy < 0)) { dx = -dx; dy = -dy; }
    const c = Math.round(a.x * dy - a.y * dx);                     // distance of the axis from the origin
    return { id: dx.toFixed(2) + "," + dy.toFixed(2) + "|" + c, d: { x: dx, y: dy }, n: { x: -dy, y: dx } };
  }
  const CORR = {};                                                 // id → { n, lines: {letter: score} }
  Object.entries(RAW).forEach(([letter, r]) => {
    let i = 1;
    while (i < r.pts.length) {                                     // each run of consecutive pieces in one corridor
      const co = corridorOf(r.pts[i - 1], r.pts[i]);
      let j = i;
      while (j + 1 < r.pts.length && corridorOf(r.pts[j], r.pts[j + 1]).id === co.id) j++;
      const C = (CORR[co.id] ||= { n: co.n, lines: {} });
      const end = (k, step) => {                                   // how far beyond this end the line goes, sideways
        const q = r.pts[k], f = walk(r, k, step, LAYOUT.metroLookAhead);
        const w = STATION_PTS.has(P(q)) ? LAYOUT.metroStationWeight : 1;
        return w * ((f.x - q.x) * co.n.x + (f.y - q.y) * co.n.y);
      };
      C.lines[letter] = (C.lines[letter] || 0) + end(i - 1, -1) + end(j, 1);
      i = j + 1;
    }
  });
  /* Lane order inside a corridor, for two lines A and B sharing a piece of it: follow them
     together, forwards and backwards, to where they SPLIT. At each split, the line that turns
     towards one side goes on that side, so they never need to cross. A split at a station counts
     LAYOUT.metroStationWeight (a swap there is hidden under the station block). */
  const unit = (u) => { const L = Math.hypot(u.x, u.y) || 1; return { x: u.x / L, y: u.y / L }; };
  function sharedPiece(A, B, cid) {                                // a piece of corridor cid used by both
    const rA = RAW[A], rB = RAW[B];
    for (let i = 0; i + 1 < rA.pts.length; i++) {
      if (corridorOf(rA.pts[i], rA.pts[i + 1]).id !== cid) continue;
      for (let k = 0; k < rB.pts.length; k++) {
        if (P(rB.pts[k]) !== P(rA.pts[i])) continue;
        if (k + 1 < rB.pts.length && P(rB.pts[k + 1]) === P(rA.pts[i + 1])) return { i, k, s: 1 };
        if (k > 0 && P(rB.pts[k - 1]) === P(rA.pts[i + 1])) return { i, k, s: -1 };
      }
    }
    return null;
  }
  /** > 0: A belongs on the +normal side of A's travel direction (on the shared piece) */
  function splitVote(A, B, sp) {
    const rA = RAW[A].pts, rB = RAW[B].pts, W = LAYOUT.metroStationWeight;
    const at = (arr, j) => (j >= 0 && j < arr.length ? arr[j] : null);
    const t0 = unit({ x: rA[sp.i + 1].x - rA[sp.i].x, y: rA[sp.i + 1].y - rA[sp.i].y });
    let vote = 0;
    // forwards
    let a = sp.i + 1, b = sp.k + sp.s;
    while (at(rA, a + 1) && at(rB, b + sp.s) && P(rA[a + 1]) === P(rB[b + sp.s])) { a++; b += sp.s; }
    {
      const v = rA[a], t = unit({ x: v.x - rA[a - 1].x, y: v.y - rA[a - 1].y }), n = { x: -t.y, y: t.x };
      const m = q => q ? Math.atan2((q.x - v.x) * n.x + (q.y - v.y) * n.y, (q.x - v.x) * t.x + (q.y - v.y) * t.y) : 0;
      const d = m(at(rA, a + 1)) - m(at(rB, b + sp.s));
      const sameWay = 1;                                          // left stays left along a shared path: no conversion
      if (Math.abs(d) > 1e-3) vote += Math.sign(d) * sameWay * (STATION_PTS.has(P(v)) ? W : 1);
    }
    // backwards
    a = sp.i; b = sp.k;
    while (at(rA, a - 1) && at(rB, b - sp.s) && P(rA[a - 1]) === P(rB[b - sp.s])) { a--; b -= sp.s; }
    {
      const v = rA[a], t = unit({ x: rA[a + 1].x - v.x, y: rA[a + 1].y - v.y }), n = { x: -t.y, y: t.x };
      const m = q => q ? Math.atan2((q.x - v.x) * n.x + (q.y - v.y) * n.y, -((q.x - v.x) * t.x + (q.y - v.y) * t.y)) : 0;
      const d = m(at(rA, a - 1)) - m(at(rB, b - sp.s));
      const sameWay = 1;
      if (Math.abs(d) > 1e-3) vote += Math.sign(d) * sameWay * (STATION_PTS.has(P(v)) ? W : 1);
    }
    return vote;
  }
  Object.entries(CORR).forEach(([cid, C]) => {
    const cmp = (A, B) => {
      const sp = sharedPiece(A, B, cid);
      if (sp) {
        const vote = splitVote(A, B, sp);
        if (vote) {
          const rA = RAW[A].pts, co = corridorOf(rA[sp.i], rA[sp.i + 1]);
          const along = (rA[sp.i + 1].x - rA[sp.i].x) * co.d.x + (rA[sp.i + 1].y - rA[sp.i].y) * co.d.y > 0 ? 1 : -1;
          return Math.sign(vote) * along;                        // + side of the corridor = later in the order
        }
      }
      return (Math.round(C.lines[A]) - Math.round(C.lines[B])) || (ORDER.indexOf(A) - ORDER.indexOf(B));
    };
    C.order = Object.keys(C.lines).sort(cmp);
  });

  /** sideways shift of one piece for one line (same physical side whatever the direction) */
  function shiftOf(letter, a, b) {
    const co = corridorOf(a, b), C = CORR[co.id];
    const off = (C.order.indexOf(letter) - (C.order.length - 1) / 2) * GAP;
    const same = (b.x - a.x) * co.d.x + (b.y - a.y) * co.d.y > 0;
    return same ? off : -off;
  }

  /** Full drawn polyline of a line + the distance along it at each station (for the trains)
      + `src`: for each drawn point, the id of the centre point it comes from */
  function geometry(l) {
    const r = RAW[l.letter], n = r.pts.length;
    const segs = [];
    for (let i = 1; i < n; i++) {
      const a = r.pts[i - 1], b = r.pts[i], L = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      segs.push({ d: { x: (b.x - a.x) / L, y: (b.y - a.y) / L }, nrm: { x: -(b.y - a.y) / L, y: (b.x - a.x) / L }, off: shiftOf(l.letter, a, b) });
    }
    const pts = [], src = [], idx = [];
    const add = (p, s) => { pts.push(p); src.push(s); };
    r.pts.forEach((p, i) => {
      idx.push(pts.length);
      const s1 = segs[i - 1], s2 = segs[i];
      if (!s1 || !s2) { const s = s1 || s2; add({ x: p.x + s.nrm.x * s.off, y: p.y + s.nrm.y * s.off }, P(p)); return; }
      const q1 = { x: p.x + s1.nrm.x * s1.off, y: p.y + s1.nrm.y * s1.off };
      const q2 = { x: p.x + s2.nrm.x * s2.off, y: p.y + s2.nrm.y * s2.off };
      const det = s1.d.x * s2.d.y - s1.d.y * s2.d.x;
      if (Math.abs(det) < 1e-6) {                                  // straight on
        add(q1, P(p)); if (Math.abs(s1.off - s2.off) > 0.1) add(q2, P(p));   // a small jog if the lane changes
        return;
      }
      const t = ((q2.x - q1.x) * s2.d.y - (q2.y - q1.y) * s2.d.x) / det;   // bend: meet the two shifted pieces
      add({ x: q1.x + s1.d.x * t, y: q1.y + s1.d.y * t }, P(p));
    });
    const at = [];
    let len = 0;
    const cum = pts.map((p, i) => (len += i ? Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y) : 0));
    r.st.forEach(i => at.push(cum[idx[i]]));
    return { pts, at, len, src };
  }

  /* ---------------------------------------------------------------- build */
  let GEO = {};
  function build() {
    svg.innerHTML = "";
    const gLines = el("g", { class: "lines" }, svg);
    GEO = {};
    LINES.forEach(l => {
      const g = GEO[l.letter] = geometry(l);
      const d = "M" + g.pts.map(p => p.x.toFixed(1) + "," + p.y.toFixed(1)).join("L");
      el("path", { d, class: "mline-hit", "data-line": l.letter, "data-id": l.item.id }, gLines);
      el("path", { d, class: "mline", stroke: l.color, "stroke-width": LW, "data-line": l.letter, "data-id": l.item.id }, gLines);
    });
    el("g", { id: "trains" }, svg);

    /* RULE · a station is an upright rounded block (sides horizontal / vertical, never
       diagonal) covering every lane passing through it, so lines can swap places hidden
       underneath. Lanes spread in one direction → a pill; in both → a rounded rectangle.
       To force a thin pill, add axis: "h" or axis: "v" to the station in layout.js.
       One line = a round dot. */
    const gSt = el("g", { class: "stations" }, svg);
    Object.entries(POS).forEach(([name, p]) => {
      const id = P(p), hits = [];
      Object.values(GEO).forEach(g => g.src.forEach((s, i) => { if (s === id) hits.push(g.pts[i]); }));
      if (!hits.length) hits.push(p);
      const xs = hits.map(q => q.x), ys = hits.map(q => q.y);
      const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      const forced = (LAYOUT.stations[name] || {}).axis;
      const T = 14;                                                 // pill thickness = dot size
      const g = el("g", { class: "station", tabindex: 0, role: "button", "data-station": name, "aria-label": CVData.skillName(name) }, gSt);
      const w = forced === "v" ? T : x1 - x0 + T, h = forced === "h" ? T : y1 - y0 + T;
      const cx = forced === "v" ? p.x : (x0 + x1) / 2, cy = forced === "h" ? p.y : (y0 + y1) / 2;
      const R = 7;                                                  // ring around the clicked station (hidden until then: city.css, .is-picked)
      el("rect", { class: "ring", x: cx - w / 2 - R, y: cy - h / 2 - R, width: w + 2 * R, height: h + 2 * R, rx: T / 2 + R }, g);
      el("rect", { x: cx - w / 2, y: cy - h / 2, width: w, height: h, rx: T / 2 }, g);
      const off = { n: [0, -16], s: [0, 24], e: [14, 4], w: [-14, 4], ne: [10, -12], nw: [-10, -12], se: [10, 22], sw: [-10, 22] }[p.label] || [14, 4];
      const anchor = p.label.includes("e") ? "start" : p.label.includes("w") ? "end" : "middle";
      const t = el("text", { x: p.x + off[0], y: p.y + off[1], "text-anchor": anchor }, g);
      t.textContent = CVData.skillName(name);
    });
    paint();
  }

  /* ---------------------------------------------------------------- 2 · trains */
  let trains = [];
  function makeTrains() {
    trains = [];
    LINES.forEach(l => {
      for (let k = 0; k < (l.trains || 0); k++) {
        const n = l.stations.length;
        trains.push({ l, i: Math.floor(k * (n - 1) / (l.trains)), dir: k % 2 ? -1 : 1, t: 0, wait: 900 * k, node: null });
      }
    });
  }
  function pointAt(g, s) {                                       // point + angle at distance s
    let acc = 0;
    for (let i = 1; i < g.pts.length; i++) {
      const a = g.pts[i - 1], b = g.pts[i], L = Math.hypot(b.x - a.x, b.y - a.y);
      if (acc + L >= s || i === g.pts.length - 1) { const u = L ? Math.min(1, (s - acc) / L) : 0; return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, ang: Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI }; }
      acc += L;
    }
    return { x: g.pts[0].x, y: g.pts[0].y, ang: 0 };
  }
  const SPEED = 70, DWELL = 900;                                  // px per second, ms at each station
  function runTrains() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let last = performance.now();
    function frame(now) {
      const dt = Math.min(64, now - last); last = now;
      const layer = document.getElementById("trains");
      trains.forEach(tr => {
        const g = GEO[tr.l.letter]; if (!g || !layer) return;
        if (!tr.node || !tr.node.isConnected) { tr.node = el("rect", { width: 18, height: 8, x: -9, y: -4, rx: 2, class: "train", fill: tr.l.color }, layer); }
        const n = tr.l.stations.length;
        if (tr.wait > 0) tr.wait -= dt;
        else {
          const from = g.at[tr.i], to = g.at[tr.i + tr.dir], span = Math.abs(to - from) || 1;
          tr.t += dt * SPEED / 1000 / span;
          if (tr.t >= 1) { tr.t = 0; tr.i += tr.dir; tr.wait = DWELL; if (tr.i === 0 || tr.i === n - 1) tr.dir *= -1; }
        }
        const nextI = Math.max(0, Math.min(n - 1, tr.i + tr.dir));
        const s = g.at[tr.i] + (g.at[nextI] - g.at[tr.i]) * (tr.wait > 0 ? 0 : tr.t);
        const p = pointAt(g, s);
        tr.node.setAttribute("transform", `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${p.ang.toFixed(0)})`);
        tr.node.classList.toggle("is-dim", !!Selection.get() && !Selection.has(tr.l.item.id));
      });
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  /* ---------------------------------------------------------------- 3 · ticket */
  // Long skill words: where they may be cut, with a hyphen, when the ticket's column is too narrow ("|" = possible cut)
  const CUTS = ["Environ|mental", "environne|mentales", "ambien|tales", "ambien|tals", "Anthro|pology", "Anthro|pologie", "Antro|pología", "Antro|pologia",
                "Gouver|nance", "Gover|nance", "Gober|nanza", "Gover|nança", "Statis|tiques", "Statis|tics", "Esta|dística"];
  const hyphenate = s => CUTS.reduce((t, w) => t.replace(w.replace("|", ""), w.replace("|", "\u00AD")), s);
  let shown = LINES.find(l => l.letter === "G") || LINES[0];      // ticket shown before any click
  const TRAIN_ICON = '<svg class="tk-pict" viewBox="0 0 56 72" aria-hidden="true"><rect x="6" y="4" width="44" height="50" rx="10" fill="currentColor"/><rect x="12" y="14" width="32" height="18" rx="3" fill="#fff"/><circle cx="16" cy="44" r="4" fill="#fff"/><circle cx="40" cy="44" r="4" fill="#fff"/><rect x="22" y="42" width="12" height="3" fill="#fff"/><path d="M14 56 6 70M42 56l8 14M10 66h36" stroke="currentColor" stroke-width="4" fill="none"/></svg>';
  function ticket(open) {
    const l = shown, it = l.item, el = document.getElementById("ticket");
    const wasOpen = el.classList.contains("is-open");
    const city = CVData.cityOf(it), projects = CVData.projectsOf(it, "city");
    el.style.setProperty("--c", l.color);
    el.innerHTML = `
      <div class="tk-main">
        ${TRAIN_ICON}
        <div>
          <h2 class="tk-title">${I18N.ui("ticket")} ${l.letter}</h2>
          <p class="tk-inst">${I18N.t(it.name)}</p>
          <div class="tk-row"><div><small>${I18N.ui("departure")}</small><b>${Dates.startYear(it)}</b></div>
                              <div><small>${I18N.ui("arrival")}</small><b>${Dates.endYear(it)}</b></div></div>
          ${city ? `<p class="tk-station"><small>${I18N.ui("station")}</small><b>${CVData.cityName(city)}</b></p>` : ""}
        </div>
      </div>
      <div class="tk-stub"><span>${I18N.ui("admit")}</span><div class="tk-bars"></div></div>
      <div class="tk-more">
        <div class="readall is-short">
          <p class="tk-text readall-text">${CVData.textOf(it, "city")}</p>
          ${projects.length ? `<div class="readall-rest"><p class="tk-stops-h">${I18N.ui("projects")}</p><ul class="tk-text">${projects.map(x => `<li>${I18N.t(x)}</li>`).join("")}</ul></div>` : ""}
          <button type="button" class="readall-btn" aria-expanded="false">${I18N.ui("readAll")}</button>
        </div>
        <p class="tk-stops-h">${I18N.ui("stops")} ${l.letter} · ${l.stations.length} ${I18N.ui("skills")}</p>
        <ol class="tk-stops">${l.stations.map(s => `<li>${hyphenate(CVData.skillName(s))}</li>`).join("")}</ol>
      </div>`;
    el.classList.toggle("is-open", open ?? wasOpen);
    const unfold = () => {
      const on = el.classList.toggle("is-open");
      on ? Shell.reading(true) : setTimeout(() => Shell.reading(el.classList.contains("is-open")), 380);   // 380 ms: once it is folded (city.css)
    };
    el.querySelector(".tk-main").onclick = el.querySelector(".tk-stub").onclick = unfold;
    Shell.readAll(el);
    document.getElementById("kickerSel").textContent = Selection.get() ? ` · ${l.letter} · ${I18N.ui("lineSelected")}` : "";
  }

  /* ---------------------------------------------------------------- 4 · legend */
  function legend() {
    document.getElementById("legend").innerHTML = LINES.map(l => `
      <li data-id="${l.item.id}"><button type="button" data-line="${l.letter}">
        <span class="pill" style="background:${l.color}">${l.letter}</span>
        <span><b>${I18N.t(l.item.name)}</b></span>
      </button></li>`).join("");
  }

  /* ---------------------------------------------------------------- 5 · selection */
  function pickLine(letter) {
    const l = LINES.find(x => x.letter === letter); if (!l) return;
    shown = l;
    Selection.set("line", CVData.idsForItem(l.item.id), { letter, label: () => `${l.letter} · ${I18N.t(l.item.short || l.item.name)} ${Dates.label(l.item)}` });
  }
  function pickStation(name) {
    const its = LINES.filter(l => l.stations.includes(name));
    if (its[0]) shown = its[0];
    const ids = its.flatMap(l => CVData.idsForItem(l.item.id));
    Selection.set("station", ids, { station: name, label: () => CVData.skillName(name) });
  }
  function paint(sel = Selection.get()) {
    Selection.paint(svg);
    svg.querySelectorAll(".station").forEach(s => {
      const lit = !!sel && LINES.some(l => l.stations.includes(s.dataset.station) && sel.ids.includes(l.item.id));
      s.classList.toggle("is-dim", !!sel && !lit);
      s.classList.toggle("is-picked", !!sel && sel.extra && sel.extra.station === s.dataset.station);
    });
    Selection.paint(document.getElementById("legend"));
    // the ticket follows the selection (e.g. a click in the timeline)
    if (sel) { const l = LINES.find(x => sel.ids.includes(x.item.id) && (!sel.extra || !sel.extra.letter || sel.extra.letter === x.letter)); if (l && l !== shown && sel.source !== "station") shown = l; }
    ticket();
  }
  Selection.on(paint);

  svg.addEventListener("click", e => {
    const st = e.target.closest(".station"), ln = e.target.closest("[data-line]");
    if (st) pickStation(st.dataset.station);
    else if (ln) pickLine(ln.dataset.line);
    else Selection.clear();
  });
  svg.addEventListener("keydown", e => { const st = e.target.closest(".station"); if (st && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); pickStation(st.dataset.station); } });
  document.getElementById("legend").addEventListener("click", e => { const b = e.target.closest("[data-line]"); if (b) pickLine(b.dataset.line); });

  /* ---------------------------------------------------------------- boot */
  /* CHECK · open the page with ?check at the end of the address (city/?check): the browser
     console (F12) lists every place where two lines cross OUTSIDE a station block. */
  function checkCrossings() {
    const blocks = [...svg.querySelectorAll(".station rect:not(.ring)")].map(r => ({ x: +r.getAttribute("x"), y: +r.getAttribute("y"), w: +r.getAttribute("width"), h: +r.getAttribute("height") }));
    const hidden = (x, y) => blocks.some(b => x >= b.x - 1 && x <= b.x + b.w + 1 && y >= b.y - 1 && y <= b.y + b.h + 1);
    const segs = Object.entries(GEO).flatMap(([l, g]) => g.pts.slice(1).map((b, i) => ({ l, a: g.pts[i], b })));
    const out = [];
    for (let i = 0; i < segs.length; i++) for (let j = i + 1; j < segs.length; j++) {
      const s = segs[i], t = segs[j]; if (s.l === t.l) continue;
      const d = (t.b.y - t.a.y) * (s.b.x - s.a.x) - (t.b.x - t.a.x) * (s.b.y - s.a.y); if (Math.abs(d) < 1e-9) continue;
      const u = ((t.b.x - t.a.x) * (s.a.y - t.a.y) - (t.b.y - t.a.y) * (s.a.x - t.a.x)) / d;
      const v = ((s.b.x - s.a.x) * (s.a.y - t.a.y) - (s.b.y - s.a.y) * (s.a.x - t.a.x)) / d;
      if (u > 0.001 && u < 0.999 && v > 0.001 && v < 0.999) {
        const x = s.a.x + u * (s.b.x - s.a.x), y = s.a.y + u * (s.b.y - s.a.y);
        if (!hidden(x, y)) out.push(`${s.l}×${t.l} at ${x.toFixed(0)},${y.toFixed(0)}`);
      }
    }
    console.log(`[city check] ${out.length} visible crossing(s)`, out);
    return out;
  }
  window.cityCheck = checkCrossings;
  function init() { build(); legend(); makeTrains(); runTrains(); ticket(); if (/check/.test(location.search)) checkCrossings(); }
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init();
  I18N.onChange(() => { legend(); build(); });   // build() ends with paint()
})();
