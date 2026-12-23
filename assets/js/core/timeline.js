/* =============================================================================
   timeline.js — THE TIMELINE (same drawing on every page, colours from the page's CSS)
   =============================================================================
   Data   : CVData.studies(), CVData.jobs(), CVData.cities()   (assets/js/core/cv.js)
   Dates  : Dates.start(), Dates.end(), Dates.label()            (assets/js/core/dates.js)
   Choice : CV.timeline.layout in cv-data.js → "arcs" | "lanes" | "storyline"
   Colours: CSS variables --tl-study, --tl-job, --tl-soc, --tl-tech, --tl-city, --fg, --muted

   How it works
     · Coordinates are abstract: t = a year (decimal), o = distance from the time axis.
       P(t, o) turns them into pixels, horizontally on wide screens, vertically on phones,
       so every layout works both ways without extra code.
     · Labels are placed automatically: if one would cover another label or a mark, it is
       pushed further away (or to the other side) and a thin leader line is drawn.
     · Click an item → Selection (shared with the page). Click empty space → clear.

   To add a layout: write  LAYOUTS.myname = function (d) { … }  using the helpers in `d`
   (see the three below), then set layout: "myname" in cv-data.js.
   ============================================================================= */

window.Timeline = (function () {

  const NS = "http://www.w3.org/2000/svg";
  let host = null;                       // the .tl-canvas element
  const SIZE = {                         // geometry, in px (tweak here)
    padLeft: 78, padRight: 46,           // horizontal
    padTop: 34, padBottom: 34, phoneAxisX: 84, phoneCitySize: 10, // vertical (phoneAxisX = smallest place left of the axis)
    cityBand: 14, nameSize: 12, yearSize: 11, axisSize: 11,
    // arcs: on a computer their height follows the window, so that the whole drawer takes about
    // `screenShare` of it (0.25 = a quarter). `rest` = everything that is not an arc (labels, axis,
    // margins). job = height of the job arcs, kept between jobMin and jobMax; study = share of job.
    arcs:      { screenShare: 0.25, rest: 148, jobMin: 40, jobMax: 104, study: 0.5, base: 24, phoneJob: 83, phoneStudy: 37 },
    lanes:     { gap: 74, bar: 10 },
    storyline: { mid: 96, spread: 30, together: 5, ramp: 0.5 }
  };

  /* ---------------------------------------------------------------- scale */
  // Years before `compressBefore` are squeezed by `compressFactor` (Brehmer's "collapsed" scale).
  function makeScale(length) {
    const T = CV.timeline;
    const t0 = Dates.parse(T.from), brk = Dates.parse(T.compressBefore), t1 = Dates.now() + 0.35, k = T.compressFactor;
    const units = (brk - t0) * k + (t1 - brk);
    const u = length / units;
    const f = t => { t = Math.max(t0, Math.min(t1, t)); return (t < brk ? (t - t0) * k : (brk - t0) * k + (t - brk)) * u; };
    f.t0 = t0; f.brk = brk; f.t1 = t1; f.u = u;
    return f;
  }

  /* ---------------------------------------------------------------- drawing context */
  function makeDrawing(width) {
    const horizontal = width >= 640;
    const svg = document.createElementNS(NS, "svg");
    svg.classList.add("tl-svg"); if (!horizontal) svg.classList.add("is-phone");
    const d = { svg, h: horizontal, boxes: [], obst: [], W: width };
    const css = getComputedStyle(host);
    d.font = css.fontFamily;
    if (horizontal) {
      d.sc = makeScale(width - SIZE.padLeft - SIZE.padRight);
      d.x0 = SIZE.padLeft; d.base = 0;          // base (axis y) fixed after layout height is known
    } else {
      d.H = 760;
      d.sc = makeScale(d.H - SIZE.padTop - SIZE.padBottom);
      d.y0 = SIZE.padTop; d.base = SIZE.phoneAxisX;
      // full city names on the left of the years, one word per line: the axis moves right to make room for the longest word
      const words = CVData.cities().flatMap(c => CVData.cityName(c).split(" "));
      d.monoFont = css.getPropertyValue("--f-mono");
      d.base = Math.max(SIZE.phoneAxisX, 46 + Math.max(...words.map(w => textW(d, w, SIZE.phoneCitySize, 600, d.monoFont))));
    }
    d.vcol = null;                               // phone: x offset of the single label column

    // (t, o) → [x, y]. In horizontal mode y grows upward from the axis (fixed later by a transform).
    d.P = (t, o) => d.h ? [d.x0 + d.sc(t), -o] : [d.base + o, d.y0 + d.sc(t)];
    d.px = (a, b) => Math.abs(d.sc(b) - d.sc(a));

    d.el = (tag, attrs, parent) => {
      const n = document.createElementNS(NS, tag);
      for (const k in attrs) if (attrs[k] !== undefined && attrs[k] !== null) n.setAttribute(k, attrs[k]);
      (parent || d.g).appendChild(n);
      return n;
    };
    d.g = d.el("g", {}, svg);
    return d;
  }

  /* text width with the real font */
  const ctx = document.createElement("canvas").getContext("2d");
  function textW(d, txt, size, weight, font = d.font) {
    ctx.font = `${weight || 400} ${size}px ${font}`;
    return ctx.measureText(txt).width;
  }

  const hit = (a, b, gap = 3) =>
    a.x0 < b.x1 + gap && b.x0 < a.x1 + gap && a.y0 < b.y1 + gap / 2 && b.y0 < a.y1 + gap / 2 &&
    !(a.id && a.id === b.id);

  /* ---------------------------------------------------------------- primitives */
  function text(d, x, y, txt, size, cls, anchor, weight, id) {
    const w = textW(d, txt, size, weight);
    const x0 = anchor === "middle" ? x - w / 2 : anchor === "end" ? x - w : x;
    d.boxes.push({ x0, x1: x0 + w, y0: y - size * 0.8, y1: y + size * 0.25, id });
    const n = d.el("text", { x, y, "font-size": size, "text-anchor": anchor || "start",
                             "font-weight": weight || 400, class: cls, "data-id": id });
    n.textContent = txt;
    return n;
  }
  function bar(d, a, b, o, th, cls, id) {
    const [xa, ya] = d.P(a, o - th / 2), [xb, yb] = d.P(b, o + th / 2);
    const r = { x: Math.min(xa, xb), y: Math.min(ya, yb), w: Math.max(Math.abs(xb - xa), 1.5), h: Math.max(Math.abs(yb - ya), 1.5) };
    d.obst.push({ x0: r.x, x1: r.x + r.w, y0: r.y, y1: r.y + r.h, id });
    return d.el("rect", { x: r.x, y: r.y, width: r.w, height: r.h, class: cls, "data-id": id });
  }
  function line(d, a, b, cls) {
    const [x1, y1] = d.P(...a), [x2, y2] = d.P(...b);
    return d.el("line", { x1, y1, x2, y2, class: cls });
  }
  function path(d, cmds, cls, id, obstacle) {
    let s = "";
    for (const [c, pts] of cmds) s += c + pts.map(p => d.P(...p).map(v => v.toFixed(1)).join(",")).join(" ") + " ";
    if (obstacle) {                                // register points ALONG the curve as obstacles for labels
      let prev = null;
      const add = (t, o) => { const [x, y] = d.P(t, o); d.obst.push({ x0: x - 2, x1: x + 2, y0: y - 2, y1: y + 2, id }); };
      for (const [c, pts] of cmds) {
        if (c === "C" && prev) {
          const [p0, p1, p2, p3] = [prev, ...pts];
          for (let i = 1; i <= 80; i++) {
            const u = i / 80, v = 1 - u, b = [v * v * v, 3 * v * v * u, 3 * v * u * u, u * u * u];
            add(b[0] * p0[0] + b[1] * p1[0] + b[2] * p2[0] + b[3] * p3[0], b[0] * p0[1] + b[1] * p1[1] + b[2] * p2[1] + b[3] * p3[1]);
          }
        } else pts.forEach(p => add(...p));
        prev = pts[pts.length - 1];
      }
    }
    return d.el("path", { d: s, class: cls, "data-id": id });
  }

  /** Label for an item: bold name, kind of studies (`degree`, if any), years, one under the other. Auto-placed (see header). */
  function label(d, it, t, o, side = 1, center = false, place = null) {
    const mark = d.P(t, o - 3 * side);                                                  // the item's own mark (top of its arc)
    if (!d.h && d.vcol !== null) { o = d.vcol; side = 1; center = false; }
    const name = I18N.t(it.timelineName || it.short || it.name), kind = it.degree ? I18N.t(it.degree) : "";
    const yrs = Dates.label(it) + (kind && !d.h ? " · " + kind : "");                  // phone: beside the years, there is room
    const deg = d.h ? kind : "", D = deg ? SIZE.yearSize + 3 : 0;   // D = height of the degree line
    const N = SIZE.nameSize, Y = SIZE.yearSize;
    const step = (d.h ? N + Y + 4 : N + Y + 3) + D;
    // each candidate = [other side?, distance pushed away, sideways nudge]; the nudge comes first: it costs no height
    const nudges = center ? [0, 8, -8, 16, -16, 24, -24] : [0];
    // place (arcs layout): own list of sideways nudges, then a row above everything (or a second row if that one is full), joined by a thin line
    // it.centerName (cv-data.js): first try the exact middle of the arc, closer to its neighbours, then the middle in a row above
    const middle = it.centerName && place ? [[false, 0, 0, 3], [false, place.top - o, 0], [false, place.top - o + step + 4, 0]] : [];
    const cands = d.h && place
      ? middle.concat(place.rowsOnly ? [] : place.nudges.map(n => [false, 0, n]), ...[0, 1].map(row => place.nudges.map(n => [false, place.top - o + row * (step + 4), n])))
      : d.h
      ? nudges.map(n => [false, 0, n]).concat([1, 2, 3].map(k => [false, k * step]), [0, 1, 2].map(k => [true, k * step]))
      : Array.from({ length: 41 }, (_, i) => [false, 2 * (i % 2 ? -1 : 1) * Math.ceil(i / 2)]);   // phone: the nearest free place, above first (2 px at a time)
    const [ax, ay] = mark;
    for (let i = 0; i <= cands.length; i++) {
      const [flip, shift, nudge = 0, gap = place ? 8 : 3] = cands[Math.min(i, cands.length - 1)];
      const s = flip ? -side : side;
      const oo = flip ? o - 16 * side : o;
      const nb = d.boxes.length, ng = d.g.childNodes.length;
      let [x, y] = d.P(t, oo);
      let anchor = center ? "middle" : "start";
      if (d.h) {
        x += nudge; y += s > 0 ? -shift : shift;
        if (deg) text(d, x + (center ? 0 : 1), s > 0 ? y - Y - 2 : y + N + Y + 2, deg, Y, "tl-degree", anchor, 400, it.id);
        if (s > 0) { text(d, x + (center ? 0 : 1), y - Y - 3 - D, name, N, "tl-name", anchor, 700, it.id); text(d, x + (center ? 0 : 1), y, yrs, Y, "tl-years", anchor, 400, it.id); }
        else       { text(d, x + (center ? 0 : 1), y + N, name, N, "tl-name", anchor, 700, it.id); text(d, x + (center ? 0 : 1), y + N + Y + 2 + D, yrs, Y, "tl-years", anchor, 400, it.id); }
      } else {
        y += shift;
        text(d, x + 6, y + N * 0.35, name, N, "tl-name", "start", 700, it.id);
        text(d, x + 6, y + N * 0.35 + Y + 2, yrs, Y, "tl-years", "start", 400, it.id);
      }
      const fresh = d.boxes.slice(nb), old = d.boxes.slice(0, nb).concat(d.obst);
      const ok = !fresh.some(a => old.some(b => hit(a, b, gap)));
      if (ok || i === cands.length) {
        if (d.h ? shift || flip : it.phoneLine) {             // leader line back to the mark (phone: only for phoneLine: true in cv-data.js)
          const b0 = fresh.find(b => b.y0 === Math.min(...fresh.map(f => f.y0))), end = Math.max(...fresh.map(f => f.y1));
          const tx = d.h ? ax : b0.x0 - 2, ty = d.h ? (s > 0 ? end + 1 : b0.y0 - 1) : (b0.y0 + end) / 2;
          d.el("line", { x1: ax, y1: ay, x2: tx, y2: ty, class: "tl-leader", "data-id": it.id });
        }
        return;
      }
      d.boxes.length = nb;
      while (d.g.childNodes.length > ng) d.g.lastChild.remove();
    }
  }

  /* ---------------------------------------------------------------- shared pieces */
  function axis(d, o = 0) {
    const s = d.sc;
    line(d, [s.t0, o], [s.brk, o], "tl-axis is-compressed");
    line(d, [s.brk, o], [s.t1, o], "tl-axis");
    // ticks: start, city changes in the squeezed part, then every year (or every 2 if crowded)
    const ticks = [Math.ceil(s.t0)];
    CVData.cities().forEach(c => { const t = Dates.start(c); if (t < s.brk && d.px(ticks[ticks.length - 1], t) > 36) ticks.push(t); });
    const every = d.px(2015, 2016) < 36 ? 2 : 1;
    for (let y = Math.ceil(s.brk); y <= Math.floor(s.t1); y += every) ticks.push(y);
    ticks.forEach(y => {
      line(d, [y, o - 3], [y, o + 3], "tl-tick");
      const [x, yy] = d.P(y, o);
      if (d.h) text(d, x, yy + 16, String(y), SIZE.axisSize, "tl-axis-label", "middle");
      else     text(d, x - 10, yy + 4, String(y), SIZE.axisSize, "tl-axis-label", "end");
    });
    // NOW
    const n = Dates.now(), [nx, ny] = d.P(n, o);
    line(d, [n, o], [n, o + (d.h ? 175 : 300)], "tl-now");
    if (d.h) text(d, nx + 4, ny - 4, I18N.t(CV.timeline.nowLabel), SIZE.axisSize, "tl-now-label", "start", 700);
    else     text(d, nx + 6, ny + 14, I18N.t(CV.timeline.nowLabel), SIZE.axisSize, "tl-now-label", "start", 700);
  }

  /** The ground line: one block per city stay, name or 3-letter code if it fits */
  function cityBand(d, o) {
    CVData.cities().forEach((c, i) => {
      const a = Dates.start(c), b = Dates.end(c);
      bar(d, a, b, o, SIZE.cityBand, "tl-city " + (i % 2 ? "is-odd" : "is-even"), c.id);
      const [x, y] = d.P((a + b) / 2, o);
      if (!d.h) {                                              // phone: full name, one word per line
        const size = SIZE.phoneCitySize, words = CVData.cityName(c).split(" ");
        words.forEach((w, k) => text(d, d.base - 44, y + size * 0.35 + (k - (words.length - 1) / 2) * size, w, size, "tl-city-label is-side " + (i % 2 ? "is-odd" : "is-even"), "end", 600, c.id));
        return;
      }
      const txt = [CVData.cityName(c), c.code].find(s => textW(d, s, SIZE.yearSize, 600) <= d.px(a, b) - 4);
      if (txt) text(d, x, y + 4, txt, SIZE.yearSize, "tl-city-label", "middle", 600, c.id);
    });
  }
  /** Phone: height left for the job arcs once the longest label has its place, so that no label is cut on the right */
  function phoneRoom(d) {
    const all = CVData.studies().concat(CVData.jobs());
    const longest = Math.max(...all.map(it => Math.max(
      textW(d, I18N.t(it.timelineName || it.short || it.name), SIZE.nameSize, 700),
      textW(d, Dates.label(it) + (it.degree ? " · " + I18N.t(it.degree) : ""), SIZE.yearSize, 400, d.monoFont))));
    return Math.max(30, d.W - d.base - SIZE.arcs.base - 16 - 6 - longest - 6);      // 16 and 6: gaps around the arc and the label
  }
  const arcCmd = (a, b, g, h) => [["M", [[a, g]]], ["C", [[a, g + h * 4 / 3], [b, g + h * 4 / 3], [b, g]]]];

  /** height of an item's arc (whose top is h) at the moment t */
  function arcHeight(it, t, h) {
    const x = (t - Dates.start(it)) / (Dates.end(it) - Dates.start(it));
    let lo = 0, hi = 1;
    for (let i = 0; i < 30; i++) { const s = (lo + hi) / 2; s * s * (3 - 2 * s) < x ? lo = s : hi = s; }
    return 4 * h * lo * (1 - lo);
  }
  /** labelLeft (cv-data.js): where the thin line can go down to the left half of the arc without touching
      a name or a job's arc: the middle of the widest free gap. null = no such place (narrow window). */
  function leftSpot(d, it, h) {
    const a = Dates.start(it), m = (a + Dates.end(it)) / 2;
    const jobs = CVData.jobs().map(j => [d.P(Dates.start(j), 0)[0], d.P(Dates.end(j), 0)[0]]);
    const free = x => !jobs.some(([l, r]) => x > l - 4 && x < r + 4) && !d.boxes.some(b => b.y1 < -SIZE.arcs.base && x > b.x0 - 4 && x < b.x1 + 4);
    let best = null, run = [];
    const close = () => { if (run.length && (!best || run.length > best.length)) best = run; run = []; };
    for (let k = 1; k <= 60; k++) { const t = a + (m - a) * k / 60; free(d.P(t, 0)[0]) ? run.push(t) : close(); }
    close();
    return best && best[Math.floor(best.length / 2)];
  }

  /* ---------------------------------------------------------------- LAYOUTS */
  const LAYOUTS = {

    /** TB1 · bounce arcs: studies = low arcs, jobs = high arcs, width = real duration */
    arcs(d) {
      const A = SIZE.arcs;
      const job = d.h ? Math.max(A.jobMin, Math.min(A.jobMax, innerHeight * A.screenShare - A.rest)) : Math.min(A.phoneJob, phoneRoom(d));
      const study = d.h ? job * A.study : Math.min(A.phoneStudy, job * 0.7);
      d.vcol = A.base + job + 16;
      axis(d); cityBand(d, 14);
      const groups = [["study", study, CVData.studies()], ["job", job, CVData.jobs()]];
      // 1) all arcs first, so that labels can avoid every one of them
      groups.forEach(([kind, h, list]) => list.forEach(it => {
        const a = Dates.start(it), b = Dates.end(it);
        path(d, arcCmd(a, b, A.base, h), "tl-hit", it.id);
        path(d, arcCmd(a, b, A.base, h), "tl-arc tl-" + kind, it.id, true);
      }));
      // 2) labels: jobs (top, most room) then studies
      //    RULE · every name is ABOVE its arc. A study whose name would touch a job's arc or another name
      //    slides sideways (NUDGES, px), or else goes to a row above everything, with a thin line down.
      const mid = it => (Dates.start(it) + Dates.end(it)) / 2, span = it => Dates.end(it) - Dates.start(it);
      const top = A.base + job + 4 + SIZE.nameSize + SIZE.yearSize + 8;
      const NUDGES = [0]; for (let n = 6; n <= 60; n += 6) NUDGES.push(n, -n);
      CVData.jobs().forEach(it => label(d, it, mid(it), A.base + job + 4, 1, true));
      CVData.studies().slice().sort((a, b) => d.h ? span(a) - span(b) : 0)                 // shortest first: they have the least room
        .forEach(it => {
          const t = d.h && it.labelLeft ? leftSpot(d, it, study) : null;
          if (t === null) label(d, it, mid(it), A.base + study + 4, 1, true, { nudges: NUDGES, top });
          else label(d, it, t, A.base + arcHeight(it, t, study) + 4, 1, true, { nudges: NUDGES, top, rowsOnly: true });
        });
    },

    /** Swimlanes (Priestley): CITY · STUDY · WORK, square bars */
    lanes(d) {
      const L = SIZE.lanes;
      d.vcol = 22 + 2 * L.gap * (d.h ? 1 : 0.45) + 14;
      const lane = { study: 22 + L.gap * (d.h ? 1 : 0.45), job: 22 + 2 * L.gap * (d.h ? 1 : 0.45) };
      axis(d); cityBand(d, 22);
      ["study", "job"].forEach(kind => {
        const o = lane[kind];
        line(d, [d.sc.t0, o], [Dates.now(), o], "tl-lane");
        (kind === "study" ? CVData.studies() : CVData.jobs()).forEach(it => {
          bar(d, Dates.start(it), Dates.end(it), o, L.bar, "tl-bar tl-" + kind, it.id);
        });
      });
      ["study", "job"].forEach(kind => (kind === "study" ? CVData.studies() : CVData.jobs())
        .forEach(it => label(d, it, Dates.start(it), lane[kind] + L.bar / 2 + 3, 1)));
      [["cities", 22], ["studies", lane.study], ["work", lane.job]].forEach(([k, o]) => {
        const [x, y] = d.P(d.sc.t0, o);
        if (d.h) text(d, x - 10, y + 4, I18N.ui(k).toUpperCase(), SIZE.axisSize, "tl-lane-label", "end", 700);
        else     text(d, x, 16, I18N.ui(k).toUpperCase().slice(0, 5), 10, "tl-lane-label", "middle", 700);
      });
    },

    /** Two threads: SOCIAL SCIENCES and TECH pinch together when an experience is "both" */
    storyline(d) {
      const S = SIZE.storyline, mid = S.mid, D = S.spread, k = S.together;
      d.vcol = mid + D + 26;
      axis(d); cityBand(d, 14);
      const all = CVData.items();
      const together = t => all.some(it => Dates.start(it) <= t && t < Dates.end(it) && (it.domain === "both" || it.domain === "root")) ? 1 : 0;
      const tog = t => { let acc = 0; for (let i = 0; i < 12; i++) acc += together(t - S.ramp / 2 + S.ramp * (i + .5) / 12); const x = acc / 12; return x * x * (3 - 2 * x); };
      const ts = []; for (let t = d.sc.t0; t < Dates.now(); t += 0.05) ts.push(t); ts.push(Dates.now());
      [[1, "soc"], [-1, "tech"]].forEach(([sg, key]) => {
        const pts = ts.map(t => [t, mid + sg * (D - (D - k) * tog(t))]);
        path(d, [["M", [pts[0]]], ["L", pts.slice(1)]], "tl-thread tl-" + key, null, true);
      });
      all.forEach(it => {
        const a = Dates.start(it), b = Dates.end(it), job = it.kind === "job";
        let o, th, cls, side, lo;
        if (it.domain === "both" || it.domain === "root") { o = mid; th = 2 * k + 10; cls = "tl-both"; side = job ? -1 : 1; lo = job ? mid - D - 6 : mid + D + (d.h ? 30 : 14); }
        else { const sg = it.domain === "soc" ? 1 : -1; o = mid + sg * (D + 8); th = 7; cls = "tl-" + it.domain; side = sg; lo = mid + sg * (D + 16); }
        if ((it.domain === "soc" || it.domain === "tech") && job) { const sg = it.domain === "soc" ? 1 : -1; o += 9 * sg; lo += 9 * sg; }   // a job next to a study of the same side
        bar(d, a, b, o, th, "tl-bar " + cls + (job ? " is-job" : ""), it.id);
        label(d, it, a, lo, side);
      });
      if (d.h) {
        const [x] = d.P(d.sc.t1, 0);
        text(d, x + 30, -(mid + D + 4), I18N.ui("threadSoc"), 10, "tl-thread-label tl-soc-text", "end", 700);
        text(d, x + 30, -(mid - D - 14), I18N.ui("threadTech"), 10, "tl-thread-label tl-tech-text", "end", 700);
      }
    }
  };

  /* ---------------------------------------------------------------- render */
  function render() {
    if (!host || !host.offsetParent) return;           // drawer closed: nothing to draw
    host.innerHTML = "";
    const width = Math.max(320, host.clientWidth);
    const d = makeDrawing(width);
    const L = LAYOUTS[CV.timeline.layout] || LAYOUTS.arcs;
    L(d);
    // fit the drawing: grow so nothing is cut, then set the viewBox
    const all = d.boxes.concat(d.obst);
    const minX = Math.min(0, ...all.map(b => b.x0)) - 6, maxX = Math.max(width, ...all.map(b => b.x1)) + 6;
    const minY = Math.min(...all.map(b => b.y0)) - 8, maxY = Math.max(...all.map(b => b.y1)) + 8;
    const H = maxY - minY;
    d.svg.setAttribute("viewBox", `${minX} ${minY} ${maxX - minX} ${H}`);
    d.svg.setAttribute("width", "100%");
    d.svg.style.height = d.h ? H + "px" : "auto";
    d.svg.setAttribute("role", "img");
    d.svg.setAttribute("aria-label", I18N.ui("aTimeline"));
    host.appendChild(d.svg);
    Selection.paint(d.svg);
  }

  function mount(el) {
    host = el;
    // one click handler for the whole drawing (item → select, empty space → clear)
    host.addEventListener("click", e => {
      const n = e.target.closest("[data-id]");
      if (!n) return Selection.clear();
      const it = CVData.byId(n.dataset.id);
      Selection.set("timeline", it && it.kind === "city" ? CVData.idsForCityName(it.name) : CVData.idsForItem(n.dataset.id),
        { id: n.dataset.id, label: () => it ? (it.kind === "city" ? CVData.cityName(it) : I18N.t(it.short || it.name)) + " " + Dates.label(it) : "" });
    });
    Selection.on(() => { const s = host.querySelector("svg"); if (s) Selection.paint(s); });
    I18N.onChange(render);
    let t; window.addEventListener("resize", () => { clearTimeout(t); t = setTimeout(render, 150); });
  }

  return { mount, render, LAYOUTS, SIZE };
})();
