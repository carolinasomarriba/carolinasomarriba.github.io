/* =============================================================================
   home.js — HOME PAGE
   =============================================================================
   1. fillTexts()  : name, intro, contacts, PDF button from CV.person (cv-data.js)
   2. buildAnim()  : the 20 s loop world → Barcelona → metro → chip → back out.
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

  /* The chip of the animation: the CPU of the Chip page, with a few blue and yellow wires. */
  function chip() {
    const BLUE = "#4fe3ff", GOLD = "#f5c542";
    const blue = "M245 240H40M395 240H600M320 165V50M320 315V430";
    const gold = "M245 200H180V110H80M395 200H460V110H560M245 280H180V370H80M395 280H460V370H560" +
                 "M280 165V110H235M360 165V110H405M280 315V370H235M360 315V370H405";
    const ends = (list, c) => list.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="#0e3266" stroke="${c}" stroke-width="3"/>`).join("");
    let legs = "";
    for (let i = 0; i < 9; i++) { const a = -60 + i * 15; legs += `M${320 + a} 156v9M${320 + a} 315v9M236 ${240 + a}h9M395 ${240 + a}h9`; }
    return `<g fill="none">
      <path d="${gold}" stroke="${GOLD}" stroke-width="2.5" opacity=".7"/><path class="fl" d="${gold}" stroke="${GOLD}" stroke-width="3"/>
      <path d="${blue}" stroke="${BLUE}" stroke-width="12" opacity=".2"/><path d="${blue}" stroke="${BLUE}" stroke-width="4"/><path class="fl" d="${blue}" stroke="#fff" stroke-width="2.5"/>
      ${ends([[80, 110], [560, 110], [80, 370], [560, 370], [235, 110], [405, 110], [235, 370], [405, 370]], GOLD)}${ends([[40, 240], [600, 240], [320, 50], [320, 430]], BLUE)}
      <path d="${legs}" stroke="${GOLD}" stroke-width="4"/>
      <rect x="245" y="165" width="150" height="150" rx="9" fill="#0b2a57" stroke="#fff" stroke-width="4"/>
      <rect x="260" y="180" width="120" height="120" rx="3" stroke="${BLUE}" stroke-width="2"/>
    </g><text x="320" y="247" text-anchor="middle" fill="#fff" font-family="JetBrains Mono, monospace" font-weight="700" font-size="20">CSPD-01</text>`;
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
  <g class="hz zw" style="transform-origin:${bx.toFixed(1)}px ${by.toFixed(1)}px">
    <rect width="${W}" height="${H}" fill="#0c4a52"/>
    <path d="${path(grat)}" fill="none" stroke="#1d6068" stroke-width=".6"/>
    <path d="${path(land)}" fill="#e9d8a6" fill-opacity=".85" stroke="#0c4a52" stroke-width=".4"/>
    <circle cx="${bx}" cy="${by}" r="3" fill="#ff6b4a"/><circle cx="${bx}" cy="${by}" r="9" fill="none" stroke="#ff6b4a"/>
  </g>
  <g class="hz zc" style="transform-origin:320px 240px">
    <rect width="${W}" height="${H}" fill="#0c4a52"/>
    <path d="M0 40H640M0 100H640M0 160H640M0 220H640M0 280H640M0 340H640M0 400H640M40 0V480M120 0V480M200 0V480M280 0V480M360 0V480M440 0V480M520 0V480M600 0V480" stroke="#145861"/>
    <path class="dr" pathLength="1" d="M40 120H200L320 240H600" stroke="#e5484d" stroke-width="7" fill="none"/>
    <path class="dr" pathLength="1" d="M40 129H196L316 249H600" stroke="#58b8e0" stroke-width="7" fill="none"/>
    <path class="dr" pathLength="1" d="M320 20V460" stroke="#f5b82e" stroke-width="7" fill="none"/>
    <path class="dr" pathLength="1" d="M80 410H200L320 290" stroke="#a371f7" stroke-width="7" fill="none"/>
    <rect x="306" y="228" width="28" height="30" rx="12" fill="#f3e9cf" stroke="#0c4a52" stroke-width="3"/>
    <g fill="#f3e9cf" stroke="#0c4a52" stroke-width="3">
      <rect x="111" y="112" width="18" height="25" rx="9"/><rect x="471" y="232" width="18" height="25" rx="9"/>
      <circle cx="320" cy="294" r="10"/><circle cx="320" cy="90" r="9"/><circle cx="140" cy="410" r="9"/>
    </g>
  </g>
  <g class="hz zp" style="transform-origin:320px 240px">
    <rect x="-${2 * W}" y="-${2 * H}" width="${5 * W}" height="${5 * H}" fill="#0e3266"/>
    ${chip()}
  </g>
</svg>
<div class="anim-grid" aria-hidden="true"></div>
<div class="anim-label hz l1"><span data-i18n="w1"></span><span>1 : 40 000 000</span></div>
<div class="anim-label hz l2"><span data-i18n="w2"></span><span>1 : 20 000</span></div>
<div class="anim-label hz l3"><span data-i18n="w3"></span><span>1 : 0.001</span></div>
<svg class="compass hz l1" viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="30" fill="none" stroke="#f3e9cf"/><circle cx="40" cy="40" r="24" fill="none" stroke="#f3e9cf" stroke-width=".5" stroke-dasharray="2 2"/><path d="M40 4 45 40 40 76 35 40Z" fill="#f3e9cf"/><path d="M4 40 40 35 76 40 40 45Z" fill="#f3e9cf" opacity=".6"/><path d="M40 4 45 40H40Z" fill="#ff6b4a"/></svg>
<svg class="compass hz l2" viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="31" fill="#e5484d" stroke="#f3e9cf" stroke-width="4"/><path d="M26 54V27L40 45 54 27V54" fill="none" stroke="#f3e9cf" stroke-width="6.5" stroke-linejoin="round" stroke-linecap="round"/></svg>
<svg class="compass hz l3" viewBox="0 0 80 80" aria-hidden="true"><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M12 58A38 38 0 0 0 68 58" stroke="#f5c542" stroke-width="2" stroke-dasharray="4 4"/><path d="M40 5V12M37 21 21 66M43 21 59 66" stroke="#d8ecff" stroke-width="3.5"/><path d="M29 44Q40 50 51 44" stroke="#4fe3ff" stroke-width="2.5"/><circle cx="40" cy="17" r="5.5" fill="#0e3266" stroke="#4fe3ff" stroke-width="3"/></g></svg>
<nav class="anim-jump" data-i18n-aria="aJump"><a href="world/" data-i18n="world"></a><a href="city/" data-i18n="city"></a><a href="chip/" data-i18n="chip"></a></nav>`;
    document.getElementById("anim").innerHTML = svg;
  }

  /* ---------------------------------------------------------------- boot */
  function init() { fillTexts(); buildAnim(); I18N.apply(); }
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init();
  I18N.onChange(fillTexts);
})();
