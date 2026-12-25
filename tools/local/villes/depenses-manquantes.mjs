// Dépenses qui manquaient à 11 villes, et 4 villes ajoutées (Melbourne, Adélaïde, Liège, Charleroi).
//   node depenses-manquantes.mjs <conprel.csv>   (écrit ../villes.json ; à relancer sans risque)
// conprel.csv : annee;code;type;chapitre;montant, tiré des bases CONPREL du ministère espagnol des Finances
//   https://serviciostelematicosext.hacienda.gob.es/SGFAL/CONPREL (tb_economica, montants reconnus, chapitres 1 à 9)
import fs from 'node:fs';
const F = new URL('../villes.json', import.meta.url), V = JSON.parse(fs.readFileSync(F, 'utf8'));
// from : première année ; « - » : année absente ; k : diviseur pour obtenir des milliards
const T = (from, s, k = 1) => Object.fromEntries(s.trim().split(/\s+/).map((v, i) => [from + i, v]).filter(([, v]) => v != '-').map(([y, v]) => [y, +(v / k).toPrecision(7)]));
const add = (d, o) => { V[d] = { ...V[d], ...o }; };

// Espagne : dépenses des chapitres 1 à 7 (sans les opérations financières) ; impôts, chapitres 1 et 2 des recettes
const C = {};
for (const l of fs.readFileSync(process.argv[2], 'utf8').split(/\r?\n/).slice(1).filter(Boolean)) { const [y, c, t, k, v] = l.split(';'); ((C[c] ??= {})[y] ??= { G: {}, I: {} })[t][k] = +v; }
const es = (code, t, chap) => Object.fromEntries(Object.entries(C[code]).map(([y, x]) => [y, +(chap.reduce((a, k) => a + (x[t][k] ?? 0), 0) / 1e9).toPrecision(7)]));
for (const [d, code] of [['Madrid', '28079AA000'], ['Valence', '46250AA000']]) add(d, { tax: es(code, 'I', [1, 2]), exp: es(code, 'G', [1, 2, 3, 4, 5, 6, 7]) });
// Barcelone : données ouvertes de la ville, mêmes chapitres (contrôle : CONPREL donne les mêmes totaux)
add('Barcelone', { exp: T(1998, '1322.7 1327.3 1238.2 1417.9 1770.3 1796.4 1676.5 1753.3 1920.8 2087.8 2237.3 2604.7 2506.9 2321.3 2234.7 2172.4 2498.7 2477.0 2528.7 2525.0 2589.3 2581.3 2647.9 2857.4 3093.2 3337.3 3585.9 3648.1', 1e3), tax: T(1998, '588 600.1 614 616.8 640.6 594.5 608.1 736.1 752.2 824.4 835.6 847 886.6 905.5 935.5 977.1 1031.5 1097.6 1127.6 1146.6 1130.7 1172.2 1197.5 1239.8 1185.3 1254.6 1342.1 1441.4', 1e3) });
for (const [y, v] of Object.entries(es('08019AA000', 'G', [1, 2, 3, 4, 5, 6, 7]))) if (V.Barcelone.exp[y] && Math.abs(V.Barcelone.exp[y] / v - 1) > .005) console.log('Barcelone, écart CONPREL', y, V.Barcelone.exp[y], v);

// Berlin : statistik-berlin-brandenburg.de, comptes annuels ; dépenses ajustées, impôts et prélèvements assimilés, personnel
add('Berlin', { exp: T(2014, '22.965 24.507 26.147 26.691 27.819 29.048 32.889 36.019 36.672 37.145 39.629'), tax: T(2014, '13.15 13.653 14.79 15.425 17.054 17.569 20.761 24.679 27.262 26.41 27.345') });
// Bogota : DNP, Operaciones efectivas de caja, 2000-2024, millions de pesos (A1000 impôts, B dépenses)
add('Bogota', { exp: T(2000, '4144189 3616925 3862838 4069885 4284520 5299199 6752920 6921194 6763038 7553097 9193582 8461941 8646147 11011812 11142816 11781243 13722777 16053515 18194653 19441086 18129454 21007464 24892697 26895435 23166346', 1e3), tax: T(2000, '1117014 1192008 1307506 1718417 2008711 2241016 3028164 3221104 3600635 4202460 4151483 4645765 5430080 5482647 6571326 7219072 7804471 8272317 8966000 9489708 8983741 9379559 11592367 13372879 14031892', 1e3) });
// Abuja : rapport 2022 de la FCT sur la dette, dépenses réelles 2017-2021, millions de nairas
add('Abuja', { exp: T(2017, '169381 188696 193976 179027 277733', 1e3) });
// Nuuk : bank.stat.gl, OFXKOMR (2009-2017, comptes 01 à 50 sans 48) puis OFXKOMRN (2018-2024, comptes 13xx, 22xx, 3201, 3401), milliers de couronnes
add('Nuuk', { exp: T(2009, '1804580 1803183 1817757 1663935 1896195 1965315 2055817 2190434 2304600 2111109 2094283 2085508 2133468 3245992 2304502 2378217', 1e6) });
// Pays-Bas : CBS, comptes Iv3 par ville, charges par domaine sans les résultats ni les réserves (0.10, 0.11), milliers d'euros
add('Amsterdam', { exp: T(2017, '5158938 5462720 5428175 6065583 6466854 6096477 6395752 6989665 7568716', 1e6) });
add('Rotterdam', { exp: T(2017, '3563033 3516073 3519005 3947655 4152270 4387981 4572582 4690035 4843313', 1e6) });
// Finlande : Sotkanet 1074 (coûts de fonctionnement nets par habitant) × 127 (population)
const fi = (a, b) => { const p = b.split(' '); return Object.fromEntries(a.split(' ').map((v, i) => [2000 + i, +(v * p[i] / 1e9).toPrecision(5)])); };
add('Helsinki', { exp: fi('3552.9 3844.7 4095.2 4023.9 3968.1 4222.3 4350.8 4562.6 4809.5 5005.8 5180.5 5298.9 5510.4 5648.1 5482.1 5748 5521 5211.3 5380.3 5600.4 5930.5', '555474 559718 559716 559330 559046 560905 564521 568531 574564 583350 588549 595384 603968 612664 620715 628208 635181 643272 648042 653835 656920') });
add('Espoo', { exp: fi('3061.5 3376.5 3615.5 3680.1 3802.1 3930 4016.4 4366.5 4737.8 4945 4871 5120.8 5250 5432.1 5464.1 5727.7 5615.6 5382 5460.1 5684.9 5853.5', '213271 216836 221597 224231 227472 231704 235019 238047 241565 244330 247970 252439 256824 260753 265545 269800 274583 279044 283632 289731 292796') });

// Melbourne : rapports annuels, comptes de la ville seule ; l'année est celle du début de l'exercice (juillet à juin)
add('Melbourne', { debt: T(2022, '110 110 110', 1e3), tax: T(2016, '262323 271508 286833 301765 316147 325868 349162 375987 390313', 1e6), exp: T(2016, '414105 436418 459831 483704 521117 534298 542400 564407 596072', 1e6) });
// Adélaïde : comptes vérifiés ; dette = emprunts et loyers de longue durée (comptés depuis 2019), part à court terme comprise
add('Adelaide', { debt: T(2019, '92733 89853 58883 56276 44395 74386', 1e6), tax: T(2018, '108846 115634 118510 121350 124957 135538 144084', 1e6), exp: T(2018, '216917 218753 204315 204729 213793 229932 233715', 1e6) });
// Liège : comptes budgétaires (service ordinaire, dépenses engagées) et bilans (dettes à plus d'un an ; compte 70, fiscalité)
add('Liege', { debt: T(2020, '1056.803 1060.547 1083.647 1208.566 1167.905 1202.503', 1e3), tax: T(2020, '161.766 145.158 181.471 205.802 203.792 216.705', 1e3), exp: T(2021, '509.010 611.053 684.779 717.154 678.012', 1e3) });
// Charleroi : rapport de synthèse du budget 2026 (comptes, exercice propre) et bilans 2023 à 2025
add('Charleroi', { debt: T(2022, '914.674 1008.470 1132.813 1143.942', 1e3), tax: T(2022, '123.413 146.618 145.960 148.710', 1e3), exp: T(2019, '411.306 434.909 426.105 484.391 545.893 570.016', 1e3) });

fs.writeFileSync(F, JSON.stringify(V));
for (const d of ['Madrid', 'Barcelone', 'Valence', 'Amsterdam', 'Rotterdam', 'Berlin', 'Bogota', 'Helsinki', 'Espoo', 'Abuja', 'Nuuk', 'Melbourne', 'Adelaide', 'Liege', 'Charleroi']) console.log(d, ['debt', 'tax', 'exp'].filter((k) => V[d][k]).map((k) => { const o = V[d][k], y = Object.keys(o); return `${k} ${y[0]}-${y.at(-1)} (${y.length}) ${o[y[0]]} → ${o[y.at(-1)]}`; }).join(' | '));
