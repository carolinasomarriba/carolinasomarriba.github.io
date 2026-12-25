# Interactive CV — Carolina Somarriba Pérez-Desoy

A CV built as a zoom in three levels: **World** (1 : 40 000 000) → **City** (1 : 20 000) → **Chip** (1 : 0.001).
Plain HTML / CSS / JavaScript: no build step, no install. Works on GitHub Pages and by double-clicking `index.html`.

---

## 1. What is where

```
index.html            Home (sea chart)                       → URL  /
world/index.html      International (airport, yellow/black)  → URL  /world/
city/index.html       Social sciences (paper metro map)      → URL  /city/
chip/index.html       Tech (glowing blueprint circuit)       → URL  /chip/

assets/
  data/
    cv-data.js        ★ ALL THE CONTENT: person, cities, studies, jobs, languages, nationalities,
                        metro lines, chip components, timeline settings. Start here.
    layout.js         ★ positions only: metro stations, chip components / pins
    countries.js        which of my languages each country uses: official / common but not official (World map colours)
  js/core/
    dates.js            date rules ("2018" / "2018-09", end:null = now, "2018–2020" labels)
    i18n.js             EN · ES · FR · CA: interface words + language switch
    cv.js               read functions used everywhere: studies(), jobs(), cities(), byId()…
    selection.js        the ONE shared "what is selected" (map/metro/chip ↔ timeline)
    timeline.js         the timeline: 3 layouts (arcs, lanes, storyline), phone = vertical
    shell.js            top bar (zoom scale + languages), TIMELINE ▴ drawer, page transitions
  js/pages/             one script per page: home.js, world.js, city.js, chip.js
  css/
    base.css            shared look (top bar, timeline drawer, transitions)
    home.css world.css city.css chip.css   each page's colours (variables at the top)
  vendor/               d3-geo, d3-array, topojson-client (ISC licences), world map data
  img/                  flags, and photo.jpg (home page and PDF CV)
```

Load order in every page (keep it): data → core (i18n, dates, selection, cv) → timeline → shell → page script.

## 2. Common edits

| I want to… | Edit |
|---|---|
| change a date | `cv-data.js` → the entry's `start` / `end` (`"2018"` or `"2018-09"`, `null` = now) |
| add a job / a study | copy an entry in `CV.jobs` / `CV.studies`, give it a new `id` |
| add a city stay | `CV.cities` (coords = `[longitude, latitude]`) and point the job/study's `city` to its id |
| change the skills of an experience | `socialSkills` (stations, City page) / `techSkills` (pins, Chip page) |
| change a description | `text` (Chip page) / `cityText` (City page); their project lists: `projects` / `cityProjects` |
| add a metro line | `CV.metroLines` (letter, colour, `item` = experience id); new stations → `layout.js` |
| move a station / a chip component | `layout.js` |
| resize a chip component | `layout.js` → `partSizes`; its drawing: `chip.js` → `SYMBOLS` |
| change how a chip wire goes round something | `layout.js` → `routes`; the wiring rules are written just above `parts`, check with `chip/?check` |
| change the photo of the home page | put it in `assets/img/`, then `person.photo` in `cv-data.js` (`""` = empty square) |
| change the zoom between pages | `base.css` → `--zoom-leave`, `--zoom-enter`, `vt-…` keyframes (and `LEAVE_MS` in `shell.js`) |
| add a chip component | `CV.chipParts` + its position in `layout.js` → `parts` |
| translate a text | write it as `{ en: "…", es: "…", fr: "…", ca: "…" }` (a missing language falls back to `en`). Skills: `CV.skillNames`; cities: `names` |
| change a button word | `i18n.js` → `UI` |
| choose the timeline | `cv-data.js` → `timeline.layout`: `"arcs"`, `"lanes"` or `"storyline"` |
| change the text under the map (computer only) | `i18n.js` → `mapHelpLang`, `mapHelpCities` |
| change the rhythm of the map filters | `world.js` → `AUTO_EVERY` |
| compress more / less the school years | `timeline.compressBefore` and `timeline.compressFactor` |
| hide something from the timeline | `cv.js` → `studies()` / `jobs()` / `cities()` (e.g. add a `.filter(...)`) |
| change the timeline geometry | `timeline.js` → `SIZE` at the top |
| change colours | the variables at the top of the page's css file |
| contacts, PDF | `cv-data.js` → `person.contacts`, `person.pdf` (one PDF per language, in `assets/cv/`; empty = button hidden) |

A missing station or component position never breaks the page: it is placed automatically and a
message appears in the browser console (F12).

## 3. Publish on GitHub Pages

The site is online at **https://carolinasomarriba.github.io/**. This folder is the git repository
`carolinasomarriba/carolinasomarriba.github.io`, branch `main`: whatever is pushed there is online a minute later.

```
git add -A
git commit -m "what changed"
git push
```

After changing a `.css` or `.js` file, also raise the version number `?v=12` in the four `index.html` (`?v=13`, …; one
search-and-replace): phones and browsers then take the new files at once instead of the ones they kept.

All paths are relative, so both kinds of address work. `.nojekyll` tells GitHub to serve the files as they are.

## 4. Notes

- Fonts come from Google Fonts; without internet the pages fall back to system fonts.
- Page transitions (zoom in / zoom out) use the browser's View Transitions; browsers without
  them get a simpler version (`shell.js`). Going back to the home page has no effect, on purpose. With "reduce motion" on, every animation becomes a short fade or stops.
- On a computer no page scrolls: the maps take the room that is left and the text columns (`data-fit`) shrink (`base.css` → "one screen", `shell.js` → `FIT_MIN`). Exceptions: a text opened with "Read all", and windows less than 500 px high. Phones and narrow windows (900 px or less) scroll.
- Keyboard: every clickable item is reachable with Tab and activates with Enter; Esc clears the selection.
