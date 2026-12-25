/* =============================================================================
   chip.js — TECH PAGE (circuit board)
   =============================================================================
   Data:   CV.chipParts (which experience, which symbol) + that experience's techSkills = pins
   Layout: LAYOUT.cpu, LAYOUT.parts, LAYOUT.pins, LAYOUT.pinRing (layout.js)
   1. pins()      where each skill pin goes: fixed (LAYOUT.pins), between its components if
                  shared, else on a ring around its component, away from the CPU
   2. build()     CPU, cyan buses with flowing current, components with their symbol,
                  gold traces from each pin to the component(s) that use it
   3. sheet()     the frosted-glass datasheet of the selected component
   4. selection   component / pin ↔ timeline, through Selection
   ============================================================================= */
(function () {
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.getElementById("board");
  const el = (tag, attrs, parent) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); parent && parent.appendChild(n); return n; };
  const C = LAYOUT.cpu, CX = C.at[0], CY = C.at[1];
  const DEFAULT_SIZE = [104, 50];                                   // for a component missing in LAYOUT.partSizes
  const G = LAYOUT.chipGrid || 1, snap = v => Math.round(v / G) * G; // everything sits on the board grid

  const PARTS = CV.chipParts.map((p, i) => {
    const item = CVData.byId(p.item);
    if (!item) { console.warn("[chip] unknown item", p.item); return null; }
    let at = LAYOUT.parts[p.item];
    if (!at) { console.warn("[chip] no position for", p.item, "→ add it to LAYOUT.parts"); at = [120 + i * 140, 600]; }
    const skills = item.techSkills || [];
    // a component grows taller with its number of traces, like a chip with more legs
    const [w, minH] = (LAYOUT.partSizes || {})[p.item] || DEFAULT_SIZE;
    const h = Math.max(minH, skills.length * LAYOUT.traceSpacing + 2 * LAYOUT.traceEdgeMargin);
    return { ...p, item, x: snap(at[0]), y: snap(at[1]), w, h, u: "U" + (i + 1), skills };
  }).filter(Boolean);

  /* ---------------------------------------------------------------- 1 · pin positions */
  const ctx = document.createElement("canvas").getContext("2d");
  const pinW = s => { ctx.font = "11px JetBrains Mono, monospace"; return Math.ceil(ctx.measureText(s).width) + 16; };
  function placePins() {
    const pins = {};
    const users = {};
    PARTS.forEach(p => p.skills.forEach(s => (users[s] ||= []).push(p)));
    const boxes = PARTS.map(p => ({ x0: p.x - p.w / 2 - 6, x1: p.x + p.w / 2 + 6, y0: p.y - p.h / 2 - 6, y1: p.y + p.h / 2 + 22 }))
                  .concat([{ x0: CX - C.w / 2 - 14, x1: CX + C.w / 2 + 14, y0: CY - C.h / 2 - 14, y1: CY + C.h / 2 + 14 }]);
    const free = (x, y, w) => x - w / 2 > 4 && x + w / 2 < 996 && y > 14 && y < 626 &&
      !boxes.some(b => x - w / 2 < b.x1 && b.x0 < x + w / 2 && y - 12 < b.y1 && b.y0 < y + 12);
    const take = (s, x, y) => { x = snap(x); y = snap(y); const w = pinW(s); pins[s] = { s, x, y, w, users: users[s] }; boxes.push({ x0: x - w / 2 - 4, x1: x + w / 2 + 4, y0: y - 12, y1: y + 12 }); };

    // a) fixed positions from layout.js
    Object.entries(LAYOUT.pins || {}).forEach(([s, at]) => { if (users[s]) take(s, at[0], at[1]); });
    /* b) RULE · a component's own skills form a compact HEADER, like a pin connector on a printed
          board: tidy columns right beside the component, on its outer side (away from the CPU),
          LAYOUT.pinRows pins per column, LAYOUT.pinPitch px apart. Every other column is shifted
          by half a pitch, so the traces of the outer columns run BETWEEN the inner pins.
          Settings: layout.js. */
    PARTS.forEach(p => {
      const own = p.skills.filter(s => !pins[s] && users[s].length === 1);
      if (!own.length) return;
      const dir = p.x < CX ? -1 : 1;
      let cursor = p.x + dir * (p.w / 2 + LAYOUT.pinHeaderGap);
      for (let c = 0; c < own.length; c += LAYOUT.pinRows) {
        const col = own.slice(c, c + LAYOUT.pinRows), w = Math.max(...col.map(pinW));
        const stagger = (c / LAYOUT.pinRows) % 2 ? LAYOUT.pinPitch / 2 : 0;
        col.forEach((s, k) => { const x = cursor + dir * pinW(s) / 2, y = p.y + stagger + (k - (col.length - 1) / 2) * LAYOUT.pinPitch; if (free(snap(x), snap(y), pinW(s))) take(s, x, y); });
        cursor += dir * (w + LAYOUT.pinColGap);
      }
    });
    // c) shared skills: between their components
    Object.keys(users).filter(s => !pins[s] && users[s].length > 1).forEach(s => {
      const u = users[s], mx = u.reduce((a, p) => a + p.x, 0) / u.length, my = u.reduce((a, p) => a + p.y, 0) / u.length;
      for (let r = 0; r < 200; r += 10) { let ok = false; for (let a = 0; a < 360; a += 30) { const x = mx + r * Math.cos(a * Math.PI / 180), y = my + r * Math.sin(a * Math.PI / 180); if (free(snap(x), snap(y), pinW(s))) { take(s, x, y); ok = true; break; } } if (ok) break; }
    });
    // d) anything left (no room in its header): ring around the component, away from the CPU
    PARTS.forEach(p => {
      const own = p.skills.filter(s => !pins[s]);
      const away = Math.atan2(p.y - CY, p.x - CX);
      own.forEach((s, k) => {
        const w = pinW(s);
        for (let R = LAYOUT.pinRing; R < LAYOUT.pinRing + 260; R += 24) {
          let done = false;
          for (let j = 0; j < 24; j++) {              // fan out: 0, +1, -1, +2, -2 … steps of 15°
            const a = away + (j % 2 ? 1 : -1) * Math.ceil(j / 2) * Math.PI / 12;
            const x = p.x + R * Math.cos(a), y = p.y + R * 0.75 * Math.sin(a);
            if (free(x, y, w)) { take(s, x, y); done = true; break; }
          }
          if (done) break;
        }
        if (!pins[s]) { console.warn("[chip] no room for pin", s); take(s, p.x, p.y + 60 + k * 26); }
      });
    });
    return pins;
  }

  /* ---------------------------------------------------------------- 2 · drawing */
  /* The drawings of version 14 (see chip.png): each one FILLS its component, like a real part.
     Each function gets the group (0,0 = centre of the component) and the component's width / height.
     Classes (chip.css): sym = cyan line · die = dark inner plate · dot = bright dot · leg = gold pin. */
  const box = (g, x, y, w, h, cls, rx = 1) => el("rect", { x, y, width: w, height: h, rx, class: cls }, g);
  const line = (g, d, cls = "sym") => el("path", { d, class: cls }, g);
  const dot = (g, cx, cy, r, cls = "dot") => el("circle", { cx, cy, r, class: cls }, g);
  const rays = (g, n, r0, r1) => { for (let i = 0; i < n; i++) { const a = i * 2 * Math.PI / n, c = Math.cos(a), s = Math.sin(a); line(g, `M${c * r0} ${s * r0}L${c * r1} ${s * r1}`); } };
  const SYMBOLS = {
    // integrated circuit with its two rows of gold legs (École 42)
    ic: (g, w, h) => {
      const a = w / 2 - 14, b = h / 2 - 22;
      for (let i = 0; i < 6; i++) { const x = -a + 11 + i * (2 * a - 22) / 5 - 2.5; box(g, x, -b - 10, 5, 10, "leg"); box(g, x, b, 5, 10, "leg"); }
      box(g, -a, -b, 2 * a, 2 * b, "die", 4);
      line(g, `M${-a} -6a6 6 0 0 1 0 12`);                         // notch
      (h > 130 ? [-b / 2, 0, b / 2] : [0]).forEach(y => { line(g, `M${-a + 24} ${y}H${a - 20}`, "sym-gold"); dot(g, -a + 20, y, 4, "ring-gold"); dot(g, a - 16, y, 4, "ring-gold"); });   // one printed line, three on a tall chip
    },
    // capacitors (Ingeniería de Tráfico)
    cap: (g, w, h) => {
      const b = h / 2 - 13;
      [-1, 1].forEach(k => { line(g, `M${k * 10} ${-b}V${b}M${k * 17} ${-b}V${b}`, "plate"); [-9, 0, 9].forEach(y => line(g, `M${k * 23} ${y}H${k * (w / 2 - 8)}`)); });
    },
    // round sensor (Macalester)
    sensor: (g, w, h) => {
      const r = Math.min(w, h) / 2 - 13;
      line(g, `M${-w / 2 + 3} 0H${-r}M${r} 0H${w / 2 - 3}M0 ${-h / 2 + 3}V${-r}M0 ${r}V${h / 2 - 3}`, "sym-gold");
      rays(g, 16, r + 3, r + 6); dot(g, 0, 0, r, "ring-gold"); dot(g, 0, 0, r - 4, "ring"); dot(g, 0, 0, r - 9);
      [-1, 1].forEach(i => [-1, 1].forEach(j => dot(g, i * (w / 2 - 7), j * (h / 2 - 7), 1.4)));
    },
    // screen with side contacts (Reborn Food)
    reg: (g, w, h) => {
      box(g, -w / 2 + 19, -h / 2 + 12, w - 38, h - 24, "die", 4);
      [-1, 1].forEach(k => [-12, 0, 12].forEach(y => line(g, `M${k * (w / 2 - 5)} ${y}H${k * (w / 2 - 13)}`, "sym-gold")));
    },
    // hub with rays (Cronos)
    osc: (g, w, h) => {
      const r = Math.min(w, h) / 2;
      line(g, `M0 ${-r + 3}V${-r + 10}M0 ${r - 3}V${r - 10}M${-r + 3} 0H${-r + 10}M${r - 3} 0H${r - 10}`, "sym-gold");
      rays(g, 8, 7, r - 11); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; dot(g, Math.cos(a) * (r - 11), Math.sin(a) * (r - 11), 1.7); }
      dot(g, 0, 0, 6.5, "ring"); dot(g, 0, 0, 3);
    },
    // memory module: printed lines and gold contacts on its lower edge (Sciences Po)
    res: (g, w, h) => {
      box(g, -w / 2 + 9, -h / 2 + 8, w - 18, h - 20, "die", 3);
      line(g, `M${-w / 2 + 18} -6H-6M2 -6H${w / 2 - 18}M${-w / 2 + 18} 2H-16M-8 2H${w / 2 - 26}`);
      for (let i = 0; i < 7; i++) box(g, -w / 2 + 12 + i * (w - 31) / 6, h / 2 - 7, 7, 9, "leg");
    }
  };

  /** RULE · every wire to the CPU leaves from the MIDDLE of one of its sides, as on a real chip (the legs around
      the middle: one per component on that side) and reaches the middle of the component's facing side,
      with two bends. i = rank of the component on its side, n = how many there are. */
  const LEGS = 8, legStep = size => (size - 28) / (LEGS - 1);      // legs per side of the CPU, px between two legs
  const BEND = 44;                                                // px between the CPU and the bends (the same all around)
  const bend = (from, to) => to + Math.sign(from - to) * Math.min(BEND, Math.abs(from - to) / 2);
  function busPath(p, i, n, side) {
    const hor = side === "L" || side === "R", sign = side === "L" || side === "T" ? -1 : 1;
    const leg = (i - (n - 1) / 2) * legStep(hor ? C.h : C.w);
    if (hor) {
      const from = p.x - sign * p.w / 2, to = CX + sign * C.w / 2, y = CY + leg;
      return Math.abs(p.y - y) < 1 ? `M${from},${y}H${to}` : `M${from},${p.y}H${bend(from, to)}V${y}H${to}`;
    }
    const from = p.y - sign * p.h / 2, to = CY + sign * C.h / 2, x = CX + leg;
    return Math.abs(p.x - x) < 1 ? `M${x},${from}V${to}` : `M${p.x},${from}V${bend(from, to)}H${x}V${to}`;
  }

  /** traces decided in layout.js: a written route (LAYOUT.routes), or a straight line when a pin
      with a fixed position (LAYOUT.pins) is in line with its component. null = automatic trace. */
  function plannedPath(pin, p) {
    const L = p.x - p.w / 2, R = p.x + p.w / 2, T = p.y - p.h / 2, B = p.y + p.h / 2, m = LAYOUT.traceEdgeMargin;
    const route = (LAYOUT.routes || {})[pin.s + "|" + p.item.id];
    if (route) {
      let x = pin.x, y = pin.y, d = "", last;
      route.trim().split(/\s+/).forEach(t => {
        const v = +t.slice(1);
        if (t[0] === "x") { x = v; return; }
        if (t[0] === "y") { y = v; return; }
        last = t[0];
        if (!d) d = last === "V" ? `M${x},${y + Math.sign(v - y) * 11}` : `M${x + Math.sign(v - x) * pin.w / 2},${y}`;
        d += last + v; last === "V" ? y = v : x = v;
      });
      return d + (last === "V" ? `H${x < p.x ? L : R}` : `V${y < p.y ? T : B}`);
    }
    if (!(LAYOUT.pins || {})[pin.s]) return null;
    // a shared pin: its wires leave from different places, so they never look like one line (rule 6)
    const shared = pin.users.length > 1, sx = shared ? Math.min(14, pin.w / 2 - 5) : 0, sy = shared ? 5 : 0;
    if (pin.x >= L + m && pin.x <= R - m) return pin.y < p.y ? `M${pin.x + sx},${pin.y + 11}V${T}` : `M${pin.x - sx},${pin.y - 11}V${B}`;
    if (pin.y >= T + m && pin.y <= B - m) return pin.x < p.x ? `M${pin.x + pin.w / 2},${pin.y + sy}H${L}` : `M${pin.x - pin.w / 2},${pin.y - sy}H${R}`;
    return null;
  }

  /* RULE · automatic traces always end ON the border of their component.
     - which border: TOP if the pin is clearly above (|dy| > |dx| × LAYOUT.traceTopRatio),
       otherwise LEFT or RIGHT (the side the pin is on). Never the bottom: the name is there.
     - where on that border: the traces arriving on the same border are spread evenly,
       sorted so they don't cross, and kept LAYOUT.traceEdgeMargin px away from the corners.
     Settings: layout.js → traceEdgeMargin, traceTopRatio, traceDetour. */
  function traceSide(pin, p) {
    const dx = pin.x - p.x, dy = pin.y - p.y;
    if (dy < 0 && -dy > Math.abs(dx) * LAYOUT.traceTopRatio) return "T";
    return dx < 0 ? "L" : "R";
  }
  /** decide every trace's end point: { "<skill>|<item id>": {side, x, y} } */
  function traceEnds(pins) {
    const groups = {};
    Object.values(pins).forEach(pin => pin.users.filter(p => !plannedPath(pin, p)).forEach(p => {
      const side = traceSide(pin, p);
      (groups[p.item.id + side] ||= { p, side, list: [] }).list.push(pin);
    }));
    const ends = {}, m = LAYOUT.traceEdgeMargin;
    Object.values(groups).forEach(({ p, side, list }) => {
      const along = side === "T" ? (a => a.x) : (a => a.y);
      list.sort((a, b) => along(a) - along(b));
      const n = list.length, span = (side === "T" ? p.w : p.h) - 2 * m;
      list.forEach((pin, k) => {
        const t = -span / 2 + span * (k + 1) / (n + 1);
        ends[pin.s + "|" + p.item.id] = side === "T"
          ? { side, x: p.x + t, y: p.y - p.h / 2 }
          : { side, x: p.x + (side === "L" ? -p.w / 2 : p.w / 2), y: p.y + t };
      });
      // RULE · each trace of the group gets its OWN channel (the place where it turns), so traces
      // never run on top of each other; the trace that has the farthest to go turns closest to
      // the component, which is what keeps them from crossing. Spacing: LAYOUT.traceChannel.
      const dev = pin => { const e = ends[pin.s + "|" + p.item.id]; return Math.abs(side === "T" ? pin.x - e.x : pin.y - e.y); };
      // (the wires that go down and those that go up never meet: they can use the same channels)
      const before = pin => (side === "T" ? pin.x - ends[pin.s + "|" + p.item.id].x : pin.y - ends[pin.s + "|" + p.item.id].y) < 0;
      [list.filter(before), list.filter(q => !before(q))].forEach(half =>
        half.sort((a, b) => dev(b) - dev(a)).forEach((pin, c) => { ends[pin.s + "|" + p.item.id].ch = c; }));
    });
    return ends;
  }
  /** orthogonal trace from a pin to its end point on the component border, turning in its own channel */
  function tracePath(pin, e) {
    const CH = LAYOUT.traceChannel * (e.ch + 1);
    if (e.side === "T") {                                        // pin above: down, across, down
      const y0 = pin.y + 11;
      let my = e.y - CH; if (my <= y0 + 2) my = (y0 + e.y) / 2;
      return `M${pin.x},${y0}V${my}H${e.x}V${e.y}`;
    }
    const dir = e.side === "L" ? -1 : 1;                         // which way the border faces
    const clear = dir < 0 ? pin.x + pin.w / 2 <= e.x - 6 : pin.x - pin.w / 2 >= e.x + 6;
    if (clear) {                                                 // pin beside: across, up/down, across
      const x0 = pin.x - dir * pin.w / 2;
      let mx = e.x + dir * CH; if (dir < 0 ? mx <= x0 + 2 : mx >= x0 - 2) mx = (x0 + e.x) / 2;
      return `M${x0},${pin.y}H${mx}V${e.y}H${e.x}`;
    }
    // pin below/above the component: leave by the pin's outer side, go round the corner
    const x0 = pin.x + dir * pin.w / 2;
    // turn in its channel right beside the border (or past the pin if the pin sticks out further)
    const cx = dir < 0 ? Math.min(x0 - LAYOUT.traceDetour, e.x - CH) : Math.max(x0 + LAYOUT.traceDetour, e.x + CH);
    return `M${x0},${pin.y}H${cx}V${e.y}H${e.x}`;
  }

  let PINS = {};
  function build() {
    svg.innerHTML = `<defs>
      <filter id="glow" filterUnits="userSpaceOnUse" x="-500" y="-500" width="2000" height="1800"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <filter id="hot" filterUnits="userSpaceOnUse" x="-500" y="-500" width="2000" height="1800"><feGaussianBlur stdDeviation="4" result="b"/><feFlood flood-color="#fffbe0" flood-opacity=".7"/><feComposite in2="b" operator="in"/><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`;
    PINS = placePins();
    const gTr = el("g", {}, svg), gBus = el("g", {}, svg), gPins = el("g", {}, svg), gParts = el("g", {}, svg);

    // traces (gold) pin → component(s), each ending on the component's border
    const ENDS = traceEnds(PINS);
    Object.values(PINS).forEach(pin => pin.users.forEach(p => {
      const d = plannedPath(pin, p) || tracePath(pin, ENDS[pin.s + "|" + p.item.id]);
      el("path", { d, class: "trace", "data-id": p.item.id, "data-skill": pin.s }, gTr);
      el("path", { d, class: "trace-flow", "data-id": p.item.id }, gTr);
    }));

    // buses (cyan) component → CPU, grouped by side to spread the entry points
    const sideOf = p => { const dx = p.x - CX, dy = p.y - CY; return Math.abs(dx) > Math.abs(dy) * 1.1 ? (dx < 0 ? "L" : "R") : (dy < 0 ? "T" : "B"); };
    const bySide = {};
    PARTS.forEach(p => (bySide[sideOf(p)] ||= []).push(p));
    Object.entries(bySide).forEach(([side, list]) => list.sort((a, b) => (a.y - b.y) || (a.x - b.x)).forEach((p, i) => {
      const d = busPath(p, i, list.length, side);
      el("path", { d, class: "bus", "data-id": p.item.id }, gBus);
      el("path", { d, class: "flow", "data-id": p.item.id }, gBus);
    }));

    // CPU
    const cpu = el("g", { class: "cpu" }, svg);
    for (let k = 0; k < LEGS; k++) {
      const x = CX - C.w / 2 + 14 + k * legStep(C.w), y = CY - C.h / 2 + 14 + k * legStep(C.h);
      [[x, CY - C.h / 2, 0, -8], [x, CY + C.h / 2, 0, 8], [CX - C.w / 2, y, -8, 0], [CX + C.w / 2, y, 8, 0]]
        .forEach(([x1, y1, dx, dy]) => el("line", { x1, y1, x2: x1 + dx, y2: y1 + dy, class: "leg" }, cpu));
    }
    el("rect", { x: CX - C.w / 2, y: CY - C.h / 2, width: C.w, height: C.h, rx: 8, class: "body" }, cpu);
    el("rect", { x: CX - C.w / 2 + 14, y: CY - C.h / 2 + 14, width: C.w - 28, height: C.h - 28, rx: 3, class: "die" }, cpu);
    el("text", { x: CX, y: CY + 2 }, cpu).textContent = C.label;
    if (C.sub) el("text", { x: CX, y: CY + 18, class: "sub" }, cpu).textContent = C.sub;

    // pins
    Object.values(PINS).forEach(pin => {
      const g = el("g", { class: "pin" + (pin.users.length > 1 ? " is-shared" : ""), "data-skill": pin.s, tabindex: 0, role: "button", "aria-label": pin.s }, gPins);
      el("rect", { x: pin.x - pin.w / 2, y: pin.y - 11, width: pin.w, height: 22 }, g);
      el("text", { x: pin.x, y: pin.y + 4 }, g).textContent = pin.s;
    });

    // components
    PARTS.forEach(p => {
      const g = el("g", { class: "part", "data-id": p.item.id, tabindex: 0, role: "button", "aria-label": I18N.t(p.item.name) }, gParts);
      el("rect", { x: p.x - p.w / 2, y: p.y - p.h / 2, width: p.w, height: p.h, class: "body" }, g);
      const s = el("g", { transform: `translate(${p.x} ${p.y})` }, g);
      (SYMBOLS[p.symbol] || SYMBOLS.ic)(s, p.w, p.h);
      el("text", { x: p.x, y: (LAYOUT.partNameOnTop || []).includes(p.item.id) ? p.y - p.h / 2 - 10 : p.y + p.h / 2 + 18 }, g).textContent = I18N.t(p.item.short || p.item.name);
    });
    // crop the board to its drawing (LAYOUT.chipFit), so no space is wasted around it
    if (LAYOUT.chipFit) {
      const b = svg.getBBox(), m = LAYOUT.chipFitPadding;
      svg.setAttribute("viewBox", `${Math.floor(b.x - m)} ${Math.floor(b.y - m)} ${Math.ceil(b.width + 2 * m)} ${Math.ceil(b.height + 2 * m)}`);
    }
    centerGlow();
    paint();
  }

  /** the light spot of the blue background sits on the CPU (CSS variables used by chip.css) */
  function centerGlow() {
    const r = svg.querySelector(".cpu rect.body");
    if (!r) return;
    const b = r.getBoundingClientRect(), s = document.documentElement.style;
    s.setProperty("--glow-x", Math.round(b.left + b.width / 2 + scrollX) + "px");
    s.setProperty("--glow-y", Math.round(b.top + b.height / 2 + scrollY) + "px");
  }
  addEventListener("resize", centerGlow);
  new ResizeObserver(centerGlow).observe(svg);                    // the board shrinks when the timeline opens
  addEventListener("load", centerGlow);                           // again once fonts/images have settled

  // the current stops flowing while the board is out of sight: less work for a phone
  new IntersectionObserver(es => svg.classList.toggle("is-away", !es[es.length - 1].isIntersecting)).observe(svg);

  /** corner points of a drawn path (M, H, V, L) */
  function points(path) {
    const pts = []; let x = 0, y = 0;
    path.getAttribute("d").match(/[MHVL][^MHVL]*/g).forEach(c => { const v = c.slice(1).split(/[ ,]/).map(Number);
      if (c[0] === "M" || c[0] === "L") { x = v[0]; y = v[1]; } else if (c[0] === "H") x = v[0]; else y = v[0]; pts.push({ x, y }); });
    return pts;
  }

  /* CHECK · open the page with ?check (chip/?check): the console (F12) lists the wires (gold and
     cyan) that cross, run on top of each other, or pass over a pin, a component or a name; and
     any skill linked twice to the same experience. Rules: layout.js. */
  function checkTraces() {
    const wires = [...svg.querySelectorAll(".trace, .bus")];
    const segs = wires.flatMap(t => { const pts = points(t);
      return pts.slice(1).map((b, i) => ({ id: (t.dataset.skill || "CPU " + t.dataset.id) + ">" + t.dataset.id, a: pts[i], b })); });
    const links = [...svg.querySelectorAll(".trace")].map(t => t.dataset.skill + ">" + t.dataset.id);
    const twice = links.filter((l, i) => links.indexOf(l) !== i);
    const over = [];
    svg.querySelectorAll(".pin rect, .part rect.body, .part > text").forEach(n => {
      const b = n.getBBox(), g = n.parentNode, name = g.dataset.skill || g.dataset.id;
      segs.forEach(s => { if (Math.min(s.a.x, s.b.x) < b.x + b.width - 1 && Math.max(s.a.x, s.b.x) > b.x + 1 && Math.min(s.a.y, s.b.y) < b.y + b.height - 1 && Math.max(s.a.y, s.b.y) > b.y + 1) over.push(s.id + " over " + name); });
    });
    const cross = [], overlap = [];
    for (let i = 0; i < segs.length; i++) for (let j = i + 1; j < segs.length; j++) {
      const s = segs[i], t = segs[j]; if (s.id === t.id) continue;                              // same wire
      const sh = s.a.y === s.b.y, th = t.a.y === t.b.y, rng = (p, q) => [Math.min(p, q), Math.max(p, q)];
      if (sh === th) {                                             // parallel: same line and overlapping?
        const [k1, k2] = sh ? [s.a.y, t.a.y] : [s.a.x, t.a.x];
        const [a0, a1] = sh ? rng(s.a.x, s.b.x) : rng(s.a.y, s.b.y), [b0, b1] = sh ? rng(t.a.x, t.b.x) : rng(t.a.y, t.b.y);
        if (Math.abs(k1 - k2) < 1.5 && Math.min(a1, b1) - Math.max(a0, b0) > 1) overlap.push(s.id + " / " + t.id);
      } else {
        const [hs, vs] = sh ? [s, t] : [t, s], [x0, x1] = rng(hs.a.x, hs.b.x), [y0, y1] = rng(vs.a.y, vs.b.y);
        if (vs.a.x > x0 + .5 && vs.a.x < x1 - .5 && hs.a.y > y0 + .5 && hs.a.y < y1 - .5) cross.push(s.id + " × " + t.id);
      }
    }
    console.log(`[chip check] ${cross.length} crossing(s), ${overlap.length} overlap(s), ${over.length} over something, ${twice.length} double link(s)`, { cross, overlap, over, twice });
    return { cross, overlap, over, twice };
  }
  window.chipCheck = checkTraces;

  /* ---------------------------------------------------------------- 3 · datasheet */
  function sheet(sel = Selection.get()) {
    const box = document.getElementById("sheet");
    const p = sel && PARTS.find(x => sel.ids.includes(x.item.id) && (!sel.extra || !sel.extra.item || sel.extra.item === x.item.id));
    Shell.reading(false);                                         // a new sheet starts with its text cut
    document.getElementById("kickerSel").textContent = p ? ` · ${p.u} ${I18N.t(p.item.short || p.item.name)} ${I18N.ui("selected")}` : "";
    if (!p) {
      box.innerHTML = `<section><p class="sh-k">${I18N.ui("datasheet")}</p><p class="sh-hint">${I18N.ui("chipHint")}</p></section>`;
      return;
    }
    const it = p.item, city = CVData.cityOf(it);
    box.innerHTML = `
      <section class="sh-head"><div><p class="sh-k">${I18N.ui("datasheet")} · ${p.u}</p>
        <h2 class="sh-name">${I18N.t(it.name)}</h2><p class="sh-sub">${I18N.t(it.subtitle)}</p></div>
        <button type="button" class="sh-close" aria-label="${I18N.ui("close")}">×</button></section>
      <section class="sh-meta"><span><b>${I18N.ui("year")}:</b> ${Dates.label(it)}</span>${city ? `<span><b>${I18N.ui("location")}:</b> ${CVData.cityName(city)}</span>` : ""}</section>
      <section class="readall is-short"><p class="sh-text readall-text">${CVData.textOf(it, "chip")}</p>
        ${it.projects && it.projects.length ? `<div class="readall-rest"><p class="sh-k">${I18N.ui("projects")}</p><ul class="sh-list">${it.projects.map(x => `<li>${I18N.t(x)}</li>`).join("")}</ul></div>` : ""}
        <button type="button" class="readall-btn" aria-expanded="false">${I18N.ui("readAll")}</button></section>
      <section><p class="sh-k">${I18N.ui("skills")} · ${p.skills.length} ${I18N.ui("pins")}</p><div class="sh-tags">${p.skills.map(s => `<span>${s}</span>`).join("")}</div></section>`;
    box.querySelector(".sh-close").onclick = () => Selection.clear();
    Shell.readAll(box, Shell.reading);                            // opened: the sheet may scroll
  }

  /* ---------------------------------------------------------------- 4 · selection */
  function pickPart(id) {
    const it = CVData.byId(id);
    Selection.set("part", CVData.idsForItem(id), { item: id, label: () => `${I18N.t(it.short || it.name)} ${Dates.label(it)}` });
  }
  function pickPin(skill) {
    const ids = PINS[skill].users.flatMap(p => CVData.idsForItem(p.item.id));
    Selection.set("pin", ids, { skill, label: skill });
  }
  function paint(sel = Selection.get()) {
    Selection.paint(svg);
    svg.querySelectorAll(".pin").forEach(n => {
      const pin = PINS[n.dataset.skill];
      const on = !!sel && (sel.extra && sel.extra.skill ? sel.extra.skill === pin.s : pin.users.some(p => sel.ids.includes(p.item.id)));
      n.classList.toggle("is-on", on); n.classList.toggle("is-dim", !!sel && !on);
    });
    if (sel && sel.extra && sel.extra.skill) svg.querySelectorAll(".trace").forEach(t => { const on = t.dataset.skill === sel.extra.skill; t.classList.toggle("is-on", on); t.classList.toggle("is-dim", !on); });
    sheet(sel);
  }
  Selection.on(paint);

  svg.addEventListener("click", e => {
    const part = e.target.closest(".part"), pin = e.target.closest(".pin");
    if (part) pickPart(part.dataset.id); else if (pin) pickPin(pin.dataset.skill); else Selection.clear();
  });
  svg.addEventListener("keydown", e => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const part = e.target.closest(".part"), pin = e.target.closest(".pin");
    if (part || pin) { e.preventDefault(); part ? pickPart(part.dataset.id) : pickPin(pin.dataset.skill); }
  });

  /* ---------------------------------------------------------------- boot */
  function init() {
    document.getElementById("drawnBy").textContent = CV.person.initials.join("");   // CSPD
    build();
    if (/check/.test(location.search)) checkTraces();
  }
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init();
  I18N.onChange(build);
})();
