/* =============================================================================
   dates.js — EVERYTHING ABOUT DATES, in one place
   =============================================================================
   Dates in cv-data.js are strings: "2018" or "2018-09". end: null means "now".
   All pages use these functions, so changing a rule here changes it everywhere.
   ============================================================================= */

window.Dates = (function () {

  /** Current moment as a decimal year (2026.96 for mid-December 2026). */
  function now() {
    const d = new Date();
    return d.getFullYear() + (d.getMonth() + d.getDate() / 31) / 12;
  }

  /** "2018" → 2018 · "2018-09" → 2018.67 · null → now (only for end dates) */
  function parse(s, isEnd) {
    if (s === null || s === undefined || s === "") return isEnd ? now() : NaN;
    const [y, m] = String(s).split("-").map(Number);
    if (m) return y + (m - 1) / 12;
    // a bare year as END means "during that year" → end of the year; as START → its beginning
    return isEnd ? y + 0.999 : y;
  }

  /** Start / end of an entry as decimal years. A bare-year end like "2020" means Dec 2020,
      but for consecutive stays ("2015"–"2017" then "2017"–"2018") we treat a bare END year as
      the START of that year so stays touch instead of overlapping. Change END_IS_INCLUSIVE if you
      prefer the other convention. */
  const END_IS_INCLUSIVE = false;
  function start(e) { return parse(e.start, false); }
  function end(e) {
    if (e.end === null || e.end === undefined) return now();
    return String(e.end).includes("-") || END_IS_INCLUSIVE ? parse(e.end, true) : Number(e.end);
  }
  function isOngoing(e) { return e.end === null || e.end === undefined; }

  /** Text shown for an entry: "2018–2020", "2025–now". Uses e.years if given. */
  function label(e) {
    if (e.years) return I18N.t(e.years);
    const a = String(e.start).split("-")[0];
    if (isOngoing(e)) return a + "–" + I18N.ui("now");
    const b = String(e.end).split("-")[0];
    return a === b ? a : a + "–" + b;
  }

  /** Years alone, for the ticket: "2018" · "2020", or "now" while ongoing */
  function startYear(e) { return String(e.start).split("-")[0]; }
  function endYear(e) { return isOngoing(e) ? I18N.ui("now") : String(e.end).split("-")[0]; }

  /** Is the entry active at decimal year t? */
  function contains(e, t) { return start(e) <= t && t < end(e); }

  /** Do two entries overlap in time? */
  function overlaps(a, b) { return start(a) < end(b) && start(b) < end(a); }

  /** Sort helper: chronological */
  function byStart(a, b) { return start(a) - start(b); }

  return { now, parse, start, end, isOngoing, label, startYear, endYear, contains, overlaps, byStart };
})();
