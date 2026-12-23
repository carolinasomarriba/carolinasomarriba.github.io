/* =============================================================================
   selection.js — ONE SHARED "WHAT IS SELECTED" STATE
   =============================================================================
   Every page (map, metro, chip) and the timeline read and write the SAME state, so clicking a
   station lights the timeline and clicking the timeline lights the station.

   Selection = { source, ids }
     source: free text describing what was clicked ("city", "line", "station", "pin", "timeline"…)
     ids:    array of entry ids from cv-data.js (studies, jobs, cities) that should light up

   Rule (fixes the v14 "everything stays grey" bug):
     · something selected  → selected things normal, the rest DIMMED
     · Selection.clear()   → NOTHING dimmed (we remove the dimming, we never apply it to all)
   ============================================================================= */

window.Selection = (function () {
  let current = null;
  const listeners = [];

  function set(source, ids, extra) {
    current = { source, ids: Array.from(new Set(ids)), extra: extra || null };
    listeners.forEach(fn => fn(current));
  }
  function clear() {
    if (!current) return;
    current = null;
    listeners.forEach(fn => fn(null));
  }
  function get() { return current; }
  function has(id) { return !!current && current.ids.includes(id); }
  function on(fn) { listeners.push(fn); }

  /** Helper used by pages: set class "is-dim" / "is-on" on [data-id] elements inside root. */
  function paint(root, sel = current, attr = "id") {
    const nodes = root.querySelectorAll(`[data-${attr}]`);
    nodes.forEach(n => {
      const on = !!sel && sel.ids.includes(n.dataset[attr]);
      n.classList.toggle("is-on", on);
      n.classList.toggle("is-dim", !!sel && !on);
    });
  }

  /* RULE · same on every page: clicking the selected thing again (or a double click) KEEPS it selected.
     To reset: click an empty spot, inside the drawing (handled by each page) or around it (here), or Esc.
     KEEP = the parts of the pages where a click never resets. */
  const KEEP = "#metro, #board, #screen, #legend, .ticket, .sheet, .tl-drawer, .topbar, a, button";
  document.addEventListener("click", e => {
    if (e.target.isConnected && !e.target.closest(KEEP)) clear();   // not connected = just redrawn by its own click
  });

  // Escape key clears everything
  document.addEventListener("keydown", e => { if (e.key === "Escape") clear(); });

  return { set, clear, get, has, on, paint };
})();
