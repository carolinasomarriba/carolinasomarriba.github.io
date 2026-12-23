/* =============================================================================
   layout.js — WHERE THINGS ARE DRAWN (positions only; the content is in cv-data.js)
   =============================================================================
   You only need this file to move something on the City (metro) or Chip pages.
   Coordinates are in the drawing's own units (viewBox), not in screen pixels:
     City  map : 880 × 540   (0,0 = top-left)
     Chip board: 1000 × 640
   A station / skill that is used in cv-data.js but missing here is placed automatically
   and reported in the browser console, so the page never breaks.
   ============================================================================= */

window.LAYOUT = {

  /* ---------------------------------------------------------------- CITY: metro stations
     [x, y] for each skill used as a station. Lines are routed between consecutive stations with
     metro-style 45° bends. Lines running along the same stretch are drawn side by side,
     never on top of each other (their left-to-right order = the order of CV.metroLines).
     label: which side the name goes ("n","s","e","w","ne","nw","se","sw").
     axis (optional): "h" or "v" forces a station's pill horizontal / vertical (default: automatic). */
  stations: {
    "Statistics":           { at: [470, 40],  label: "n" },
    "Urban Governance":     { at: [700, 40],  label: "n" },
    "Public Policies":      { at: [790, 130], label: "s" },
    "Law":                  { at: [180, 90],  label: "w" },
    "Environmental Studies":{ at: [250, 160], label: "e" },
    "History":              { at: [130, 250], label: "w" },
    "Anthropology":         { at: [380, 220], label: "n" },
    "Sociology":            { at: [470, 220], label: "e" },
    "Mobility Studies":     { at: [250, 320], label: "w" },
    "Field Studies":        { at: [470, 320], label: "sw" },
    "Gender Studies":       { at: [650, 320], label: "e" },
    "Geography":            { at: [130, 440], label: "w" },
    "Economics":            { at: [250, 440], label: "s" },
    "Urban Safety":         { at: [470, 440], label: "s" },
    "Political Sciences":   { at: [340, 520], label: "e" }
  },
  metroParallelGap: 7,     // px between parallel lines on shared sections
  metroLineWidth: 6,
  metroLookAhead: 120,     // px a line is followed beyond a shared stretch to decide its side (avoids crossings)
  metroStationWeight: 0.2, // 0–1: how much a turn AT a station counts when ordering lanes (low = swaps happen under stations)

  /* ---------------------------------------------------------------- CHIP: components
     center of each experience's component (item id from cv-data.js). */
  cpu: { at: [500, 300], w: 140, h: 140, label: "CSPD-01" },

  /* RULES · how the chip is wired (keep them when you move or add something)
     1. A skill is linked to EXPERIENCES only, never to another skill.
     2. One link per skill and experience, never two.
     3. Skills: straight line first, put a pin in line with its components, so the wire has no bend.
        CPU: its wires leave from the middle of each side, like on a real chip, and bend to the components.
     4. No wire crosses another one, or passes over / under / between pins, a component or a name.
     5. Parallel wires keep at least 12 px between them (8 px in the fan of École 42).
     6. One separate wire per link: two wires of a skill never touch or share a stretch, and they
        leave its pin at different places (up/left on one side, down/right on the other), so that
        they do not look like one line joining two experiences through the pin.
     7. Air: at least 80 px between the CPU and every component.
     Check: open chip/?check, the console (F12) lists what breaks rules 1, 2 and 4. */
  parts: {                     // centre of each component
    "school42":   [270, 180],  // left column, Python in between
    "macalester": [270, 390],
    "trafico":    [730, 220],  // right column, R in between
    "sp-master":  [730, 390],
    "reborn":     [405, 490],  // bottom row, all on one line: Reborn · VBA · Cronos · QGIS
    "cronos":     [575, 490]
  },
  // [width, height] of each component (its drawing fills it). A component with many skills
  // still grows taller by itself so that every trace has room.
  partSizes: {
    "school42":   [124, 174],
    "macalester": [68, 68],
    "trafico":    [104, 90],
    "sp-master":  [104, 68],
    "reborn":     [100, 64],
    "cronos":     [70, 64]
  },
  // Name above the component instead of below (when a wire leaves by the bottom).
  partNameOnTop: ["school42", "trafico"],
  // Fixed positions for skill pins (centre). A pin in line with a component gets a straight wire.
  // Pins not listed are placed automatically: a component's own skills as a tidy header
  // beside it, shared skills between the components that use them.
  pins: {
    "Python":     [270, 310],
    "R":          [705, 310],
    "Stata":      [750, 310],
    "VBA":        [500, 490],
    "QGIS":       [812, 490],
    "PostgreSQL": [865, 183],
    "PostGIS":    [856, 213]
  },
  // Wires that must go round something: "skill|experience": the turns, starting from the pin.
  // x804 = (optional, first) where the wire leaves the pin · V560 = go up/down to y 560 · H850 = go left/right to x 850. The last bit, to the component, is automatic.
  routes: {
    "QGIS|sp-master": "x803 V390",
    "QGIS|trafico":   "x821 V256",
    "VBA|trafico":    "V560 H846 V240"   // under Cronos, then up on the right of QGIS
  },
  chipGrid: 5,             // board grid (px): components and pins snap to it
  chipFit: true,           // crop the board to what is drawn (no empty margins); false = full 1000 × 640
  chipFitPadding: 24,      // px kept around the drawing when cropping
  pinHeaderGap: 84,        // px between a component and its pin header (room for the trace channels)
  pinRows: 12,             // pins per header column (more pins → another column further out)
  pinPitch: 25,            // px between pins in a column (traces of the next column pass in the gaps)
  pinColGap: 10,           // px between header columns
  pinRing: 150,            // fallback only: distance of pins that found no room in their header
  traceSpacing: 6,         // px between traces on a component's border: a part with many skills grows taller

  // Gold traces (pin → component) always end ON the component's border:
  traceEdgeMargin: 8,      // px kept free at each corner of the border
  traceTopRatio: 1.2,      // pin above: enters by the TOP if |dy| > |dx| × this, else by the side (bigger = more side entries)
  traceDetour: 14,         // px a trace keeps from its pin when it must go round the component
  traceChannel: 9          // px between two traces running side by side (each trace turns in its own channel)
};
