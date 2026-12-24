/* countries.js — which of MY languages each country uses (World page, "Languages" layer).
   Two lists, so that the map follows one clear rule (it is written under the map, "mapHelpLang" in i18n.js):
     COUNTRY_LANGUAGES       official language, by law or in fact (United Kingdom, Australia…) → full colour
     COUNTRY_LANGUAGES_USED  not official, but common in both administration and education    → lighter tint of the same colour
   A language learnt at school or spoken by a minority does not count. Checked in December 2026.
   Key = ISO 3166 numeric code (as in the world map). Value = language ids from CV.languages.
   Two or more ids → the country is drawn with stripes (e.g. Canada = English + French).
   To add a country: find its numeric code (https://en.wikipedia.org/wiki/ISO_3166-1_numeric) and add a line. */
window.COUNTRY_LANGUAGES = {
  "250": ["fr"],                  // France
  "492": ["fr"],                  // Monaco
  "032": ["es"],                  // Argentina
  "152": ["es"],                  // Chile
  "170": ["es"],                  // Colombia
  "188": ["es"],                  // Costa Rica
  "192": ["es"],                  // Cuba
  "214": ["es"],                  // Dominican Republic
  "218": ["es"],                  // Ecuador
  "222": ["es"],                  // El Salvador
  "320": ["es"],                  // Guatemala
  "340": ["es"],                  // Honduras
  "484": ["es"],                  // Mexico
  "558": ["es"],                  // Nicaragua
  "591": ["es"],                  // Panama
  "858": ["es"],                  // Uruguay
  "862": ["es"],                  // Venezuela, Bolivarian Republic of
  "020": ["ca"],                  // Andorra
  "840": ["en"],                  // United States
  "826": ["en"],                  // United Kingdom
  "036": ["en"],                  // Australia
  "044": ["en"],                  // Bahamas
  "052": ["en"],                  // Barbados
  "084": ["en"],                  // Belize
  "328": ["en"],                  // Guyana
  "388": ["en"],                  // Jamaica
  "780": ["en"],                  // Trinidad and Tobago
  "028": ["en"],                  // Antigua and Barbuda
  "212": ["en"],                  // Dominica
  "308": ["en"],                  // Grenada
  "659": ["en"],                  // Saint Kitts and Nevis
  "662": ["en"],                  // Saint Lucia
  "670": ["en"],                  // Saint Vincent and the Grenadines
  "620": ["pt"],                  // Portugal
  "076": ["pt"],                  // Brazil
  "678": ["pt"],                  // Sao Tome and Principe
  "392": ["ja"],                  // Japan
  "056": ["fr"],                  // Belgium
  "756": ["fr"],                  // Switzerland
  "442": ["fr"],                  // Luxembourg
  "332": ["fr"],                  // Haiti
  "686": ["fr"],                  // Senegal
  "384": ["fr"],                  // Côte d'Ivoire
  "768": ["fr"],                  // Togo
  "204": ["fr"],                  // Benin
  "324": ["fr"],                  // Guinea
  "178": ["fr"],                  // Congo
  "180": ["fr"],                  // Congo, The Democratic Republic of the
  "266": ["fr"],                  // Gabon
  "148": ["fr"],                  // Chad
  "140": ["fr"],                  // Central African Republic
  "262": ["fr"],                  // Djibouti
  "174": ["fr"],                  // Comoros
  "450": ["fr"],                  // Madagascar
  "108": ["fr", "en"],            // Burundi
  "068": ["es"],                  // Bolivia, Plurinational State of
  "604": ["es"],                  // Peru
  "600": ["es"],                  // Paraguay
  "372": ["en"],                  // Ireland
  "470": ["en"],                  // Malta
  "710": ["en"],                  // South Africa
  "566": ["en"],                  // Nigeria
  "288": ["en"],                  // Ghana
  "404": ["en"],                  // Kenya
  "800": ["en"],                  // Uganda
  "834": ["en"],                  // Tanzania, United Republic of
  "894": ["en"],                  // Zambia
  "716": ["en"],                  // Zimbabwe
  "454": ["en"],                  // Malawi
  "072": ["en"],                  // Botswana
  "516": ["en"],                  // Namibia
  "426": ["en"],                  // Lesotho
  "748": ["en"],                  // Eswatini
  "694": ["en"],                  // Sierra Leone
  "430": ["en"],                  // Liberia
  "270": ["en"],                  // Gambia
  "728": ["en"],                  // South Sudan
  "729": ["en"],                  // Sudan
  "356": ["en"],                  // India
  "586": ["en"],                  // Pakistan
  "608": ["en"],                  // Philippines
  "702": ["en"],                  // Singapore
  "344": ["en"],                  // Hong Kong
  "598": ["en"],                  // Papua New Guinea
  "242": ["en"],                  // Fiji
  "554": ["en"],                  // New Zealand
  "090": ["en"],                  // Solomon Islands
  "024": ["pt"],                  // Angola
  "508": ["pt"],                  // Mozambique
  "624": ["pt"],                  // Guinea-Bissau
  "132": ["pt"],                  // Cabo Verde
  "626": ["pt"],                  // Timor-Leste
  "724": ["es"],                  // Spain (+ Catalan in part of the country: CATALAN_AREA below)
  "124": ["en", "fr"],            // Canada
  "120": ["fr", "en"],            // Cameroon
  "646": ["fr", "en"],            // Rwanda
  "690": ["fr", "en"],            // Seychelles
  "480": ["en", "fr"],            // Mauritius
  "548": ["fr", "en"],            // Vanuatu
  "226": ["es", "fr", "pt"],      // Equatorial Guinea
  "540": ["fr"],                  // New Caledonia
  "238": ["en"],                  // Falkland Islands
  "630": ["es", "en"],            // Puerto Rico
};

/* Not official, but common in administration and education → lighter tint of the same colour. */
window.COUNTRY_LANGUAGES_USED = {
  "012": ["fr"],                  // Algeria
  "504": ["fr"],                  // Morocco
  "788": ["fr"],                  // Tunisia
  "478": ["fr"],                  // Mauritania
  "466": ["fr"],                  // Mali (official until 2023)
  "854": ["fr"],                  // Burkina Faso (official until 2024)
  "562": ["fr"],                  // Niger (official until 2025)
  "232": ["en"],                  // Eritrea
  "458": ["en"],                  // Malaysia
};

/* Part of Spain where Catalan is official too: Catalonia and the Valencian Community. It is drawn with
   yellow and red stripes over yellow Spain. (The Balearic Islands are too small for this world map.)
   Points = [lon, lat] of the inland border, simplified, from the Pyrenees down to Murcia, then a wide
   turn over the sea: whatever falls outside Spain is cut off.
   To stripe the whole country instead: "724": ["es", "ca"] above, and CATALAN_AREA = []. */
window.CATALAN_AREA = [
  [0.66,43.10],[0.66,42.69],[0.75,42.35],[0.60,42.10],[0.59,41.93],[0.33,41.68],[0.35,41.40],[0.38,41.23],[0.22,41.10],[0.28,40.97],[0.17,40.73],
  [-0.10,40.66],[-0.33,40.45],[-0.30,40.25],[-0.60,40.07],[-0.85,39.96],[-1.13,39.95],[-1.21,39.70],[-1.50,39.45],[-1.17,39.25],[-1.27,39.05],[-0.93,38.78],[-1.02,38.45],[-0.98,38.10],[-0.76,37.85],
  [-0.40,37.60],[2.00,38.50],[4.00,41.00],[4.00,43.10]
];
