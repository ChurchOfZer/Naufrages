// Varsovie, Cracovie, Wrocław.   node pologne.mjs <pl.json>   (écrit ../villes.json ; à relancer sans risque)
// pl.json : réponses gardées de https://bdl.stat.gov.pl/api/v1/data/by-unit/… (GUS, Bank Danych Lokalnych)
//   dépenses 76476 ; impôts = 76048 (parts de l'impôt sur le revenu et les sociétés) + 77173 (impôts locaux, depuis 2005) ; population 72305
//   crimes 58562 et 400005 (vie et santé), 58564 et 400006 (biens), par département urbain
// Dettes : Cracovie et Wrocław, rapports annuels des villes (2025 de Cracovie : Atlas Polityczny, d'après le ministère) ;
//   Varsovie : rapports et guide du budget de la ville, 2025 Atlas Polityczny. L'année 2020 de Varsovie n'a pas été trouvée.
import fs from 'node:fs';
const J = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), F = new URL('../villes.json', import.meta.url), V = JSON.parse(fs.readFileSync(F, 'utf8'));
const q = (v, k = 1) => +(v / k).toPrecision(6);
const get = (unit, id) => { const o = {}; for (const [k, r] of Object.entries(J)) if (k.includes('by-unit/' + unit + '?')) for (const x of r.results ?? []) if (x.id == id) for (const v of x.values) o[v.year] = v.val; return o; };
const map = (o, f, from = 0) => Object.fromEntries(Object.keys(o).filter((y) => +y >= from).map((y) => [y, f(o[y], y)]).filter(([, v]) => v != null));
const DEBT = {
  Varsovie: { 2019: 3.896, 2021: 5.811, 2022: 5.272, 2023: 5.395, 2024: 5.785, 2025: 6.30 },
  Cracovie: { 2018: 2.549579656, 2019: 3.070739869, 2020: 3.47769173, 2021: 4.189718751, 2022: 4.692466626, 2023: 6.051981797, 2024: 6.840368949, 2025: 7.87 },
  Wroclaw: { 2016: 2.764076605, 2017: 2.67354573, 2018: 2.538737066, 2019: 2.589664102, 2020: 3.146811417, 2021: 3.682918681, 2022: 3.757153997, 2023: 4.281964811, 2024: 4.364408224, 2025: 4.521885773 } };
for (const [d, g, p, from] of [['Varsovie', '071412865011', '071412865000', 2003], ['Cracovie', '011212161011', '011212161000', 1995], ['Wroclaw', '030210564011', '030210564000', 1995]]) {
  const pop = get(g, 72305), loc = get(g, 77173), rate = (a, b) => map({ ...get(p, a), ...get(p, b) }, (v, y) => pop[y] ? +(v / pop[y] * 1e5).toFixed(2) : null);
  V[d] = { debt: map(DEBT[d], (v) => q(v)), tax: map(get(g, 76048), (v, y) => loc[y] ? q(v + loc[y], 1e9) : null, 2005), exp: map(get(g, 76476), (v) => q(v, 1e9), from), viol: rate(400005, 58562), theft: rate(400006, 58564) };
  console.log(d, Object.entries(V[d]).map(([k, o]) => `${k} ${Object.keys(o)[0]}-${Object.keys(o).at(-1)} (${Object.keys(o).length}) ${Object.values(o).at(-1)}`).join(' | '));
}
fs.writeFileSync(F, JSON.stringify(V));
