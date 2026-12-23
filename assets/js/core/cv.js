/* =============================================================================
   cv.js — READ FUNCTIONS FOR THE CONTENT OF cv-data.js
   =============================================================================
   Every page and the timeline get their data ONLY through these functions. They are the
   "open" entry points: if you want, for instance, to hide the school years from the timeline,
   or to show only jobs after 2018, change the function here, not the drawing code.
   ============================================================================= */

window.CVData = (function () {
  const CV = window.CV;

  /* ---------- the three lists used by the timeline (edit freely) ---------- */

  /** Studies shown in the timeline, oldest first. Each gets kind:"study". */
  function studies() {
    return CV.studies.map(s => ({ ...s, kind: "study" })).sort(Dates.byStart);
  }

  /** Jobs shown in the timeline, oldest first. Each gets kind:"job". */
  function jobs() {
    return CV.jobs.map(j => ({ ...j, kind: "job" })).sort(Dates.byStart);
  }

  /** City stays shown in the timeline (ground line), oldest first. */
  function cities() {
    return CV.cities.map(c => ({ ...c, kind: "city" })).sort(Dates.byStart);
  }

  /* ---------- lookups ---------- */

  /** studies + jobs together */
  function items() { return studies().concat(jobs()); }

  /** Any entry (study, job or city stay) by id */
  function byId(id) {
    return items().find(i => i.id === id) || cities().find(c => c.id === id) || null;
  }

  /** City stay of an item ("paris-2") → the city object */
  function cityOf(item) { return CV.cities.find(c => c.id === item.city) || null; }

  /** Name of a city / of a skill in the current language (their `name` / English key never changes) */
  function cityName(c) { return (c.names && c.names[I18N.lang]) || c.name; }
  function skillName(s) { return ((CV.skillNames || {})[s] || {})[I18N.lang] || s; }

  /** All stays in the same city name (Paris ×3) */
  function staysNamed(name) { return CV.cities.filter(c => c.name === name); }

  /** Ids to light when a city is clicked: every stay with that name + everything done there */
  function idsForCityName(name) {
    const stays = staysNamed(name).map(c => c.id);
    const its = items().filter(i => stays.includes(i.city)).map(i => i.id);
    return stays.concat(its);
  }

  /** Items whose socialSkills / techSkills contain this skill */
  function itemsWithSkill(skill, field) {
    return items().filter(i => (i[field] || []).includes(skill));
  }

  /** Ids to light for an item: itself + its city stay */
  function idsForItem(id) {
    const it = byId(id);
    return it && it.city ? [id, it.city] : [id];
  }

  /** Projects of an item for a page ("city" or "chip") */
  function projectsOf(item, page) { return (page === "city" && item.cityText ? item.cityProjects : item.projects) || []; }

  /** Description of an item for a page: cityText on the City page if there is one, else text.
      A last sentence announcing a list ("Projects included:") is hidden while the list is empty. */
  function textOf(item, page) {
    const t = I18N.t(page === "city" && item.cityText ? item.cityText : item.text);
    return projectsOf(item, page).length ? t : t.replace(/\s*[^.!?\n]*:\s*$/, "");
  }

  /** Country name of a stay, from its code (for the airport board) */
  const COUNTRY = { US: "US", FR: "FR", UK: "UK", ES: "ES", BE: "BE" };

  return { studies, jobs, cities, items, byId, cityOf, cityName, skillName, staysNamed, idsForCityName,
           itemsWithSkill, idsForItem, textOf, projectsOf, COUNTRY };
})();
