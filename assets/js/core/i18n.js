/* =============================================================================
   i18n.js — LANGUAGE SWITCH (EN · ES · FR · CA)
   =============================================================================
   · Interface words (buttons, titles…) are in UI below: add / fix a word in every language.
   · Spanish = Spanish from SPAIN (idiomas, billete, he vivido…), never Latin American.
   · Content texts live in cv-data.js and use I18N.t(value): a plain string, or {en, es, fr, ca}.
   · A text or word missing in one language is shown in English.
   · In HTML, any element with data-i18n="key" gets UI[lang][key] as its text;
     data-i18n-aria="key" does the same for its aria-label (read aloud by screen readers).
   · The chosen language is remembered (localStorage) and can be forced with ?lang=fr in the URL.
   ============================================================================= */

window.I18N = (function () {

  const LANGS = ["en", "es", "fr", "ca"];

  const UI = {
    en: {
      now: "now", world: "World", city: "City", chip: "Chip", timeline: "Timeline",
      studies: "Studies", work: "Work", cities: "Cities",
      pdf: "Download PDF CV", howToRead: "How to read this CV",
      readWorld: "where I’m from and the languages I speak.",
      readCity: "what I study: cities, policies, people.",
      readChip: "what I build: code, data, tools.",
      w1: "01 · WORLD — where I come from", w2: "02 · CITY — what I study", w3: "03 · CHIP — what I build",
      intlKicker: "01 · International profile", filters: "Filters", layNat: "Nationalities", layLang: "Languages", layCities: "Cities lived in",
      citiesLived: "Cities lived in", languages: "Languages", nationalities: "Nationalities",
      landed: "Landed", europe: "Europe", close: "Close",
      notOfficial: "(not official)",
      mapHelp: "HOW TO READ THE MAP · Three layers, to be shown separately or combined. Languages: one colour per language spoken, in the countries where it is an official language, by law or in fact; the same colour in a lighter tint where it is not official but in common use in administration and education; stripes where several of them are official. Nationalities: the four countries of citizenship, filled with their flag. Cities: click the Europe frame to zoom in, or a city to highlight the corresponding years on the timeline.",
      cityKicker: "02 · Social sciences profile", cityTitle: "The city as a network",
      ticket: "Ticket", admit: "Admit one", departure: "Departure", arrival: "Arrival", station: "Station", stops: "Stops on line",
      skills: "skills", readAll: "Read all ↓", lineSelected: "line selected", pickLine: "Click a line, on the map or in its legend, to see its ticket, or a station to see on the timeline the experiences linked to that skill.",
      chipKicker: "03 · Technology profile", chipTitle: "Experience, in circuit", datasheet: "Datasheet", sheetNo: "Sheet", scale: "Scale", drawnBy: "Drawn by",
      year: "Year", location: "Location", projects: "Projects", pins: "pins",
      chipHint: "Click a component to see the details of the experience, or a pin (in yellow) to see on the timeline the experiences linked to that skill.",
      selected: "selected", clear: "Clear",
      // page titles, animation, and descriptions read aloud by screen readers (a…)
      titleWorld: "International",
      titleCity: "Social sciences",
      titleChip: "Tech",
      zoomIn: "ZOOM IN",
      zoomOut: "ZOOM OUT",
      email: "E-mail",
      threadSoc: "SOCIAL SCIENCES",
      threadTech: "TECH",
      aHome: "Home",
      aZoomLevel: "Zoom level",
      aLanguage: "Language",
      aTimeline: "Timeline of studies, jobs and cities",
      aJump: "Jump to a level",
      aAnim: "Animated zoom: the world map dives into a city, becomes a metro map, then a microchip, then zooms back out",
      aWorldMap: "World map",
      aZoomEurope: "Zoom into Europe",
      aMetro: "Metro map of skills",
      aBoard: "Circuit board of experiences and technical skills"
    },
    es: {
      now: "hoy", world: "Mundo", city: "Ciudad", chip: "Chip", timeline: "Cronología",
      studies: "Estudios", work: "Trabajo", cities: "Ciudades",
      pdf: "Descargar CV en PDF", howToRead: "Cómo leer este CV",
      readWorld: "de dónde vengo y los idiomas que hablo.",
      readCity: "lo que estudio: ciudades, políticas, personas.",
      readChip: "lo que construyo: código, datos, herramientas.",
      w1: "01 · MUNDO — de dónde vengo", w2: "02 · CIUDAD — lo que estudio", w3: "03 · CHIP — lo que construyo",
      intlKicker: "01 · Perfil internacional", filters: "Filtros", layNat: "Nacionalidades", layLang: "Idiomas", layCities: "Ciudades en las que he vivido",
      citiesLived: "Ciudades en las que he vivido", languages: "Idiomas", nationalities: "Nacionalidades",
      landed: "Aterrizado", europe: "Europa", close: "Cerrar",
      notOfficial: "(no oficial)",
      mapHelp: "CÓMO LEER EL MAPA · Tres capas, que se pueden mostrar por separado o combinar. Idiomas: un color por idioma hablado, en los países donde es lengua oficial, de derecho o de hecho; el mismo color en un tono más claro donde no es oficial pero sí de uso habitual en la administración y la enseñanza; rayas donde varios de ellos son oficiales. Nacionalidades: los cuatro países de nacionalidad, rellenos con su bandera. Ciudades: hacer clic en el marco de Europa para ampliar, o en una ciudad para resaltar los años correspondientes en la cronología.",
      cityKicker: "02 · Perfil en ciencias sociales", cityTitle: "La ciudad como red",
      ticket: "Billete", admit: "Billete sencillo", departure: "Salida", arrival: "Llegada", station: "Estación", stops: "Paradas de la línea",
      skills: "competencias", readAll: "Leer todo ↓", lineSelected: "línea seleccionada", pickLine: "Hacer clic en una línea, en el mapa o en su leyenda, para ver su billete, o en una estación para ver en la cronología las experiencias vinculadas a esa competencia.",
      chipKicker: "03 · Perfil tecnológico", chipTitle: "La experiencia, en circuito", datasheet: "Ficha técnica", sheetNo: "Plano", scale: "Escala", drawnBy: "Dibujado por",
      year: "Año", location: "Lugar", projects: "Proyectos", pins: "pines",
      chipHint: "Hacer clic en un componente para ver el detalle de la experiencia, o en un pin (en amarillo) para ver en la cronología las experiencias vinculadas a esa competencia.",
      selected: "seleccionado", clear: "Borrar",
      // page titles, animation, and descriptions read aloud by screen readers (a…)
      titleWorld: "Internacional",
      titleCity: "Ciencias sociales",
      titleChip: "Tecnología",
      zoomIn: "ACERCAR",
      zoomOut: "ALEJAR",
      email: "Correo",
      threadSoc: "CIENCIAS SOCIALES",
      threadTech: "TECNOLOGÍA",
      aHome: "Inicio",
      aZoomLevel: "Nivel de zoom",
      aLanguage: "Idioma",
      aTimeline: "Cronología de estudios, trabajos y ciudades",
      aJump: "Ir a un nivel",
      aAnim: "Zoom animado: el mapa del mundo se acerca a una ciudad, se convierte en un plano de metro, luego en un microchip y vuelve a alejarse",
      aWorldMap: "Mapa del mundo",
      aZoomEurope: "Ampliar Europa",
      aMetro: "Plano de metro de las competencias",
      aBoard: "Circuito de experiencias y competencias técnicas"
    },
    fr: {
      now: "auj.", world: "Monde", city: "Ville", chip: "Puce", timeline: "Frise",
      studies: "Études", work: "Emplois", cities: "Villes",
      pdf: "Télécharger le CV en PDF", howToRead: "Comment lire ce CV",
      readWorld: "d’où je viens et les langues que je parle.",
      readCity: "ce que j’étudie : villes, politiques, personnes.",
      readChip: "ce que je construis : code, données, outils.",
      w1: "01 · MONDE — d’où je viens", w2: "02 · VILLE — ce que j’étudie", w3: "03 · PUCE — ce que je construis",
      intlKicker: "01 · Profil international", filters: "Filtres", layNat: "Nationalités", layLang: "Langues", layCities: "Villes habitées",
      citiesLived: "Villes habitées", languages: "Langues", nationalities: "Nationalités",
      landed: "Arrivée", europe: "Europe", close: "Fermer",
      notOfficial: "(non officiel)",
      mapHelp: "COMMENT LIRE LA CARTE · Trois calques, à afficher séparément ou à combiner. Langues : une couleur par langue parlée, dans les pays où elle est officielle, de droit ou de fait ; la même couleur, en plus clair, là où elle n’est pas officielle mais d’usage courant dans l’administration et l’enseignement ; des rayures là où plusieurs d’entre elles sont officielles. Nationalités : les quatre pays de nationalité, remplis de leur drapeau. Villes : cliquer sur le cadre Europe pour zoomer, ou sur une ville pour mettre en évidence les années correspondantes sur la frise.",
      cityKicker: "02 · Profil en sciences sociales", cityTitle: "La ville comme réseau",
      ticket: "Ticket", admit: "Aller simple", departure: "Départ", arrival: "Arrivée", station: "Station", stops: "Arrêts de la ligne",
      skills: "compétences", readAll: "Tout lire ↓", lineSelected: "ligne sélectionnée", pickLine: "Cliquer sur une ligne, sur la carte ou dans sa légende, pour voir son ticket, ou sur une station pour voir sur la frise les expériences liées à cette compétence.",
      chipKicker: "03 · Profil technologique", chipTitle: "L’expérience, en circuit", datasheet: "Fiche technique", sheetNo: "Plan", scale: "Échelle", drawnBy: "Dessiné par",
      year: "Année", location: "Lieu", projects: "Projets", pins: "broches",
      chipHint: "Cliquer sur un composant pour voir le détail de l’expérience, ou sur une broche (en jaune) pour voir sur la frise les expériences liées à cette compétence.",
      selected: "sélectionné", clear: "Effacer",
      // page titles, animation, and descriptions read aloud by screen readers (a…)
      titleWorld: "International",
      titleCity: "Sciences sociales",
      titleChip: "Technologie",
      zoomIn: "ZOOM AVANT",
      zoomOut: "ZOOM ARRIÈRE",
      email: "E-mail",
      threadSoc: "SCIENCES SOCIALES",
      threadTech: "TECH",
      aHome: "Accueil",
      aZoomLevel: "Niveau de zoom",
      aLanguage: "Langue",
      aTimeline: "Frise des études, des emplois et des villes",
      aJump: "Aller à un niveau",
      aAnim: "Zoom animé : la carte du monde plonge vers une ville, devient un plan de métro, puis une puce électronique, avant de revenir en arrière",
      aWorldMap: "Carte du monde",
      aZoomEurope: "Zoomer sur l’Europe",
      aMetro: "Plan de métro des compétences",
      aBoard: "Circuit des expériences et des compétences techniques"
    },
    ca: {
      now: "avui", world: "Món", city: "Ciutat", chip: "Xip", timeline: "Cronologia",
      studies: "Estudis", work: "Feina", cities: "Ciutats",
      pdf: "Descarregar el CV en PDF", howToRead: "Com llegir aquest CV",
      readWorld: "d’on vinc i les llengües que parlo.",
      readCity: "el que estudio: ciutats, polítiques, persones.",
      readChip: "el que construeixo: codi, dades, eines.",
      w1: "01 · MÓN — d’on vinc", w2: "02 · CIUTAT — el que estudio", w3: "03 · XIP — el que construeixo",
      intlKicker: "01 · Perfil internacional", filters: "Filtres", layNat: "Nacionalitats", layLang: "Llengües", layCities: "Ciutats on he viscut",
      citiesLived: "Ciutats on he viscut", languages: "Llengües", nationalities: "Nacionalitats",
      landed: "Aterrat", europe: "Europa", close: "Tancar",
      notOfficial: "(no oficial)",
      mapHelp: "COM LLEGIR EL MAPA · Tres capes, que es poden mostrar per separat o combinar. Llengües: un color per llengua parlada, als països on és oficial, de dret o de fet; el mateix color en un to més clar allà on no és oficial però sí d’ús habitual a l’administració i l’ensenyament; ratlles allà on n’hi ha diverses d’oficials. Nacionalitats: els quatre països de nacionalitat, omplerts amb la seva bandera. Ciutats: fer clic al marc d’Europa per ampliar, o en una ciutat per ressaltar els anys corresponents a la cronologia.",
      cityKicker: "02 · Perfil en ciències socials", cityTitle: "La ciutat com a xarxa",
      ticket: "Bitllet", admit: "Bitllet senzill", departure: "Sortida", arrival: "Arribada", station: "Estació", stops: "Parades de la línia",
      skills: "competències", readAll: "Llegir-ho tot ↓", lineSelected: "línia seleccionada", pickLine: "Fer clic en una línia, al mapa o a la llegenda, per veure’n el bitllet, o en una estació per veure a la cronologia les experiències vinculades a aquella competència.",
      chipKicker: "03 · Perfil tecnològic", chipTitle: "L’experiència, en circuit", datasheet: "Fitxa tècnica", sheetNo: "Plànol", scale: "Escala", drawnBy: "Dibuixat per",
      year: "Any", location: "Lloc", projects: "Projectes", pins: "pins",
      chipHint: "Fer clic en un component per veure el detall de l’experiència, o en un pin (en groc) per veure a la cronologia les experiències vinculades a aquella competència.",
      selected: "seleccionat", clear: "Esborrar",
      // page titles, animation, and descriptions read aloud by screen readers (a…)
      titleWorld: "Internacional",
      titleCity: "Ciències socials",
      titleChip: "Tecnologia",
      zoomIn: "APROPAR",
      zoomOut: "ALLUNYAR",
      email: "Correu",
      threadSoc: "CIÈNCIES SOCIALS",
      threadTech: "TECNOLOGIA",
      aHome: "Inici",
      aZoomLevel: "Nivell de zoom",
      aLanguage: "Llengua",
      aTimeline: "Cronologia d’estudis, feines i ciutats",
      aJump: "Anar a un nivell",
      aAnim: "Zoom animat: el mapa del món s’apropa a una ciutat, es converteix en un plànol de metro, després en un microxip i es torna a allunyar",
      aWorldMap: "Mapa del món",
      aZoomEurope: "Ampliar Europa",
      aMetro: "Plànol de metro de les competències",
      aBoard: "Circuit d’experiències i competències tècniques"
    }
  };

  function readStored() { try { return localStorage.getItem("cv-lang"); } catch (e) { return null; } }
  function store(l) { try { localStorage.setItem("cv-lang", l); } catch (e) { /* private mode */ } }

  let lang = new URLSearchParams(location.search).get("lang") || readStored()
          || (navigator.language || "en").slice(0, 2);
  if (!LANGS.includes(lang)) lang = "en";

  const listeners = [];

  /** Content text: plain string or {en, es, fr, ca} → string in the current language */
  function t(v) {
    if (v === null || v === undefined) return "";
    if (typeof v === "string" || typeof v === "number") return String(v);
    return v[lang] ?? v.en ?? Object.values(v)[0] ?? "";
  }
  /** Interface word */
  function ui(key) { return UI[lang][key] ?? UI.en[key] ?? key; }

  /** Fill every [data-i18n] element */
  function apply(root = document) {
    document.documentElement.lang = lang;
    root.querySelectorAll("[data-i18n]").forEach(el => { el.textContent = ui(el.dataset.i18n); });
    root.querySelectorAll("[data-i18n-aria]").forEach(el => { el.setAttribute("aria-label", ui(el.dataset.i18nAria)); });
    // title of the browser tab
    const title = { world: "titleWorld", city: "titleCity", chip: "titleChip" }[document.body.dataset.page];
    document.title = title ? ui(title) + " — " + CV.person.name : CV.person.name + " — CV";
  }

  function set(l) {
    if (!LANGS.includes(l) || l === lang) return;
    lang = l; store(l); apply();
    listeners.forEach(fn => fn(l));
  }
  /** Pages register a redraw here so content follows the language */
  function onChange(fn) { listeners.push(fn); }

  return { LANGS, UI, t, ui, apply, set, onChange, get lang() { return lang; } };
})();
