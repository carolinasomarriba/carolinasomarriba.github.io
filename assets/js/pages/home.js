/* =============================================================================
   home.js — HOME PAGE
   =============================================================================
   1. fillTexts()  : name, intro, contacts, PDF button from CV.person (cv-data.js)
   2. buildAnim()  : the 20 s loop world → Barcelona → metro → chip → back out.
                     The metro and the chip are simplified copies of the City and Chip pages.
                     Drawing is in a 640 × 480 box; the timing is pure CSS (home.css, ".hz").
   ============================================================================= */
(function () {
  const P = CV.person;

  /* ---------------------------------------------------------------- 1 · texts */
  const ICONS = {
    github:   '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M8 0C3.6 0 0 3.6 0 8c0 3.5 2.3 6.5 5.5 7.6.4.1.5-.2.5-.4v-1.4c-2.2.5-2.7-1-2.7-1-.4-.9-.9-1.2-.9-1.2-.7-.5.1-.5.1-.5.8.1 1.2.8 1.2.8.7 1.2 1.9.9 2.3.7.1-.5.3-.9.5-1.1-1.8-.2-3.6-.9-3.6-4 0-.9.3-1.6.8-2.1-.1-.2-.4-1 .1-2.1 0 0 .7-.2 2.2.8.6-.2 1.3-.3 2-.3s1.4.1 2 .3c1.5-1 2.2-.8 2.2-.8.4 1.1.2 1.9.1 2.1.5.6.8 1.3.8 2.1 0 3.1-1.9 3.7-3.7 3.9.3.3.6.8.6 1.5v2.2c0 .2.1.5.6.4C13.7 14.5 16 11.5 16 8c0-4.4-3.6-8-8-8z"/></svg>',
    linkedin: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M0 1.1C0 .5.5 0 1.2 0h13.6c.7 0 1.2.5 1.2 1.1v13.8c0 .6-.5 1.1-1.2 1.1H1.2C.5 16 0 15.5 0 14.9V1.1zM4.9 13.4V6.2H2.5v7.2h2.4zM3.7 5.2c.8 0 1.4-.6 1.4-1.3S4.5 2.6 3.7 2.6 2.3 3.1 2.3 3.9s.6 1.3 1.4 1.3zm4.9 8.2v-4c0-.2 0-.4.1-.6.2-.4.6-.9 1.3-.9.9 0 1.3.7 1.3 1.7v3.8h2.4V9.3c0-2.2-1.2-3.2-2.7-3.2-1.3 0-1.8.7-2.2 1.2V6.2H6.2v7.2h2.4z"/></svg>',
    email:    '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.4" d="M1.5 3.5h13v9h-13zM1.5 3.5 8 9l6.5-5.5"/></svg>'
  };

  function fillTexts() {
    document.getElementById("kicker").textContent = I18N.t(P.kicker);
    document.getElementById("name").innerHTML = P.nameLines.map(l => `<span>${l}</span>`).join("");
    const photo = document.getElementById("photo");
    photo.innerHTML = P.photo ? `<img src="${P.photo}" alt="${P.nameLines.join(" ")}">` : "";   // no photo = empty square
    document.getElementById("intro").textContent = I18N.t(P.intro);
    document.getElementById("outro").textContent = I18N.t(P.outro);

    // contacts: a button only for the ones filled in cv-data.js
    const c = P.contacts, box = document.getElementById("contacts");
    const items = [
      ["github", "GitHub", c.github, c.github && c.github.replace(/^https?:\/\/(www\.)?github\.com\//, "")],
      ["linkedin", "LinkedIn", c.linkedin, c.linkedin && c.linkedin.replace(/^https?:\/\/(www\.)?linkedin\.com\/in\//, "").replace(/\/$/, "")],
      ["email", I18N.ui("email"), c.email && "mailto:" + c.email, c.email]
    ].filter(x => x[2]);
    box.innerHTML = items.map(([k, label, href, shown]) =>
      `<a href="${href}" ${k !== "email" ? 'target="_blank" rel="noopener"' : ""}>${ICONS[k]}<span><small>${label.toUpperCase()}</small>${shown}</span></a>`).join("");
    box.hidden = !items.length;

    const pdf = document.getElementById("pdf");
    if (P.pdf) pdf.href = I18N.t(P.pdf); else pdf.hidden = true;   // the PDF in the page's language
  }

  /* ---------------------------------------------------------------- 2 · animation */

  /* METRO of the animation: the City map, simplified (no names). Same coordinates as the City page
     (LAYOUT.stations in layout.js, 880 × 540). If the real map changes a lot, update it here too. */
  const METRO = {
    lines: [                       // [colour, path]
      ["#e86aa6", "M340 520 270.5 450.5H130V250L180 200V90L226.5 43.5H470"],
      ["#e2231a", "M177.5 92.5 250 165V443.5H473.5V36.5H696.5L790 130"],
      ["#7cc4e8", "M466.5 40V220H380L466.5 306.5V316.5H250"],
      ["#2fa35b", "M470 323.5H258.4L364.4 429.5H475.6L581.6 323.5H650"],
      ["#2b3f86", "M247.5 322.5 361.6 436.5H478.4L584.4 330.5H650"],
      ["#8a5bb8", "M472.5 322.5 703.5 91.4V40"],
      ["#f0c419", "M182.5 87.5 404.4 309.5H475.6L696.5 88.6V40"]
    ],
    changes: [[470, 40, 20, 20], [700, 40, 20, 18], [180, 90, 18, 18], [250, 162, 16, 20], [470, 220, 20, 14], [250, 320, 24, 22],
              [470, 316, 24, 28], [471, 437, 20, 28], [250, 447, 14, 20], [650, 327, 14, 22]],                 // [x, y, width, height]
    stops: [[790, 130], [130, 250], [380, 220], [130, 450], [340, 520]]
  };
  function metro() {
    return METRO.lines.map(([c, p]) => `<path class="dr" pathLength="1" d="${p}" stroke="${c}" stroke-width="7" stroke-linejoin="round" fill="none"/>`).join("") +
      `<g fill="#fff" stroke="#111" stroke-width="2.6">` +
      METRO.changes.map(([x, y, w, h]) => `<rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="6"/>`).join("") +
      METRO.stops.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7"/>`).join("") + `</g>`;
  }

  /* CHIP of the animation: the Chip board, simplified (no names, fewer pins). Same coordinates as
     the Chip page (LAYOUT.cpu, parts and pins in layout.js, 1000 × 640). */
  function chip() {
    const CY = "#4fe3ff", GO = "#f5c542", BODY = "#0b2a57", DIE = "#081f43";
    const box = (x, y, w, h, fill, stroke, sw = 2, rx = 6) => `<rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
    const line = (d, c, w = 2) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none"/>`;
    const ring = (x, y, rad, c, w = 2, fill = "none") => `<circle cx="${x}" cy="${y}" r="${rad}" stroke="${c}" stroke-width="${w}" fill="${fill}"/>`;
    const part = (x, y, w, h) => box(x, y, w, h, BODY, CY, 2.5);
    const pin = (x, y, w) => box(x, y, w, 17, BODY, GO, 2, 4);

    // wires: cyan = to the CPU, gold = skills
    const bus = "M332 249H430M304 362H430M678 248H570M678 362H570M443 458V370M556 458V370";
    let gold = "M270 310V267M270 310V356M705 310V265M705 310V356M750 310V356M782 183H850M782 213H850M455 490H540M610 490H812M803 490V390H782M821 490V244H782", pins = "";
    [24, 36, 60, 32, 38, 38, 64, 36].forEach((w, i) => {          // École 42 and its row of skills
      const k = i - 3.5, y = 180 + k * 25, turn = 149 + Math.abs(k) * 12;
      gold += `M132 ${y}H${turn}V${180 + k * 14}H208`; pins += pin(140 - w / 2, y, w);
    });
    [[270, 310, 48], [705, 310, 24], [750, 310, 40], [850, 183, 56], [850, 213, 50], [500, 490, 36], [812, 490, 40]].forEach(p => pins += pin(...p));

    let legs = "", rays = "";
    for (let i = 0; i < 9; i++) { const a = -56 + i * 14; legs += `M${500 + a} 222v8M${500 + a} 370v8M422 ${300 + a}h8M570 ${300 + a}h8`; }
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, c = Math.cos(a), n = Math.sin(a); rays += `M${575 + c * 9} ${490 + n * 9}L${575 + c * 22} ${490 + n * 22}`; }
    let school = "", memory = "";
    for (let i = 0; i < 6; i++) school += `M${233 + i * 14.8} 105v10M${233 + i * 14.8} 245v10`;
    for (let i = 0; i < 7; i++) memory += `M${693 + i * 12.3} 416v9`;

    return line(bus, CY, 9).replace("<path", '<path opacity=".22"') + line(bus, CY, 4) + `<path class="fl" d="${bus}" stroke="#fff" stroke-width="2.5" fill="none"/>` +
      line(gold, GO, 1.8) + pins +
      part(270, 180, 124, 174) + box(270, 180, 96, 130, DIE, CY, 1.5, 4) + line(school, GO, 5) +                               // École 42
        [147, 180, 213].map(y => line(`M244 ${y}H296`, GO) + ring(240, y, 4, GO, 2, DIE) + ring(300, y, 4, GO, 2, DIE)).join("") +
      part(270, 390, 68, 68) + ring(270, 390, 22, GO) + ring(270, 390, 17, CY) + ring(270, 390, 11, "none", 0, "#a9f4ff") +    // Macalester
      part(730, 220, 104, 90) + line("M713 188V252M720 188V252M740 188V252M747 188V252", GO, 2.6) +                            // Ing. Tráfico
        line("M686 211H706M686 220H706M686 229H706M754 211H774M754 220H774M754 229H774", CY) +
      part(730, 390, 104, 68) + box(730, 386, 86, 48, DIE, CY, 1.5, 3) + line("M696 382H724M734 382H764M696 392H714M724 392H754", CY) + line(memory, GO, 7) +   // Sciences Po
      part(405, 490, 100, 64) + box(405, 490, 62, 40, DIE, CY, 1.5, 4) + line("M360 478H368M360 490H368M360 502H368M442 478H450M442 490H450M442 502H450", GO) +  // Reborn Food
      part(575, 490, 70, 64) + line(rays, CY) + ring(575, 490, 7, CY) + ring(575, 490, 3, "none", 0, "#a9f4ff") +              // Cronos
      line(legs, GO, 3.5) + box(500, 300, 140, 140, BODY, "#fff", 4, 8) + box(500, 300, 112, 112, "none", CY, 2, 3) +
      `<text x="500" y="306" text-anchor="middle" fill="#fff" font-family="JetBrains Mono, monospace" font-weight="700" font-size="19">CSPD-01</text>`;
  }

  function buildAnim() {
    const W = 640, H = 480;
    const target = CV.cities.find(c => c.id === "barcelona-2") || CV.cities[CV.cities.length - 1];   // where we dive

    // World layer: real map from the topology, Barcelona in the zoom centre
    const proj = d3.geoEquirectangular().scale(W / (2 * Math.PI) * 1.05).translate([W / 2, H / 2 + 20]);
    const [bx, by] = proj(target.coords);
    const path = d3.geoPath(proj);
    const land = topojson.feature(WORLD_TOPOLOGY, WORLD_TOPOLOGY.objects.countries);
    const grat = d3.geoGraticule().step([20, 20])();

    const svg = `
<svg class="anim" viewBox="0 0 ${W} ${H}" role="img" data-i18n-aria="aAnim">
  <defs>
    <pattern id="ag-city" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#e6e1d3"/></pattern>
    <pattern id="ag-chip" width="80" height="80" patternUnits="userSpaceOnUse"><path d="M16 0V80M32 0V80M48 0V80M64 0V80M0 16H80M0 32H80M0 48H80M0 64H80" stroke="#183d72"/><path d="M80 0H0V80" fill="none" stroke="#254b82"/></pattern>
  </defs>
  <g class="hz zw" style="transform-origin:${bx.toFixed(1)}px ${by.toFixed(1)}px">
    <rect width="${W}" height="${H}" fill="#0c4a52"/>
    <path d="${path(grat)}" fill="none" stroke="#1d6068" stroke-width=".6"/>
    <path d="${path(land)}" fill="#e9d8a6" fill-opacity=".85" stroke="#0c4a52" stroke-width=".4"/>
    <circle cx="${bx}" cy="${by}" r="3" fill="#ff6b4a"/><circle cx="${bx}" cy="${by}" r="9" fill="none" stroke="#ff6b4a"/>
  </g>
  <g class="hz zc" style="transform-origin:328px 280px">
    <rect x="-${W}" y="-${H}" width="${3 * W}" height="${3 * H}" fill="#f7f4ec"/><rect x="-${W}" y="-${H}" width="${3 * W}" height="${3 * H}" fill="url(#ag-city)"/>
    <g transform="translate(-39 34) scale(.78)">${metro()}</g>
  </g>
  <g class="hz zp" style="transform-origin:326px 226px">
    <rect x="-${2 * W}" y="-${2 * H}" width="${5 * W}" height="${5 * H}" fill="#0e3266"/><rect x="-${2 * W}" y="-${2 * H}" width="${5 * W}" height="${5 * H}" fill="url(#ag-chip)"/>
    <g transform="translate(-44 4) scale(.74)">${chip()}</g>
  </g>
</svg>
<div class="anim-grid" aria-hidden="true"></div>
<div class="anim-label hz l1"><span data-i18n="w1"></span><span>1 : 40 000 000</span></div>
<div class="anim-label hz l2"><span data-i18n="w2"></span><span>1 : 20 000</span></div>
<div class="anim-label hz l3"><span data-i18n="w3"></span><span>1 : 0.001</span></div>
<div class="anim-dir hz di"><span data-i18n="zoomIn"></span> ▸</div><div class="anim-dir hz do">◂ <span data-i18n="zoomOut"></span></div>
<svg class="compass" viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="39" fill="#0c4a52"/><circle cx="40" cy="40" r="30" fill="none" stroke="#f3e9cf"/><circle cx="40" cy="40" r="24" fill="none" stroke="#f3e9cf" stroke-width=".5" stroke-dasharray="2 2"/><path d="M40 4 45 40 40 76 35 40Z" fill="#f3e9cf"/><path d="M4 40 40 35 76 40 40 45Z" fill="#f3e9cf" opacity=".6"/><path d="M40 4 45 40H40Z" fill="#ff6b4a"/></svg>
<nav class="anim-jump" data-i18n-aria="aJump"><a href="world/" data-i18n="world"></a><a href="city/" data-i18n="city"></a><a href="chip/" data-i18n="chip"></a></nav>`;
    document.getElementById("anim").innerHTML = svg;
  }

  /* ---------------------------------------------------------------- boot */
  function init() { fillTexts(); buildAnim(); I18N.apply(); }
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init();
  I18N.onChange(fillTexts);
})();
