// Ajoute les villes du second lot (décembre 2026) à villes.json. Lancer depuis le dossier de travail (fichiers bruts) :  node ajout2.mjs chemin/villes.json
import fs from'node:fs';import{book}from'./xl.mjs';
const F=process.argv[2],O=JSON.parse(fs.readFileSync(F,'utf8')),J=f=>JSON.parse(fs.readFileSync(f,'utf8')),r7=v=>+(+v).toPrecision(7);
const T=(y0,s,k=1e3)=>Object.fromEntries(s.trim().split(/ +/).map((v,i)=>[y0+i,v=='-'?null:r7(+v/k)]).filter(q=>q[1]!=null)),K=(o,k)=>Object.fromEntries(Object.entries(o).filter(([y,v])=>v!=null&&v&&y<=2025).map(([y,v])=>[y,r7(Math.abs(v)/k)]));
// Japon : jpfin.json, déjà en milliards de yens
{const j=J('jpfin.json');for(const c of['Tokyo','Yokohama','Osaka'])O[c]=Object.fromEntries(['debt','tax','exp'].map(k=>[k,K(j[c][k],1)]))}
// Russie : dépenses réelles, milliards de roubles
O.Moscou={exp:T(1999,'107 173 229 304 356 407 503 691 928 1316 1155 1106 1399 1535 1529 1601 1522 1737 2097 2315 - 3006.4 3445.7 3601.2 4400.5 4809.3',1)};
O['Saint-Petersbourg']={exp:T(2003,'77 92 134 183 259 356 322 359 404 376 443 441 432 497 557 570 650 710 796 1043 1174 1347',1)};
// Bruxelles : IBSA, milliers d'euros
{const b=book('eu/bx.xlsx'),o=O.Bruxelles={debt:{},tax:{},exp:{}},R=n=>[...b.rows(n)].filter(r=>r&&r[0]=='Bruxelles');for(const r of R('10.2.1.7'))o.tax[r[1]]=r7(r[9]/1e6);const d=R('10.2.2.1')[0],e=R('10.2.1.1')[0];for(let y=2010;y<=2024;y++){o.debt[y]=r7(d[y-2009]/1e6);o.exp[y]=r7(e[2*(y-2010)+2]/1e6)}}
// Rotterdam : mêmes tableaux du CBS qu'Amsterdam
{const n=J('nl-rott.json');O.Rotterdam={ozb:K(n['t:Totaal onroerendezaakbelasting'],1e6),debt:Object.fromEntries(n.bal.map(x=>[x.Perioden.slice(0,4),r7((x.TotaalVasteSchuld_30)/1e6)])),lev:K(n.tax,1e6)}}
// Göteborg : SCB
{const s=J('se.json'),g=k=>K(s[k],1e6);O.Goteborg={debt:g('BalansKcrN|1480|LONG-TERM LIABILITIES'),tax:g('ResultKcrN|1480|Tax revenues'),exp:g('ResultKcrN|1480|Total costs for operations')};for(const k in O.Goteborg)delete O.Goteborg[k][1998]}
// Bergen : SSB
{const b=J('no-bergen.json'),t=b['Skatt på inntekt og formue inkludert naturressursskatt'],e=b['Eiendomsskatt totalt'];O.Bergen={debt:K(b['Langsiktig gjeld ekskl. pensjonsforpliktelser'],1e6),tax:K(Object.fromEntries(Object.keys(t).map(y=>[y,t[y]&&t[y]+e[y]])),1e6),exp:K(b['Brutto driftsutgifter totalt'],1e6)}}
// Finlande : euros par habitant multipliés par la population
{const f=J('fi.json');for(const c of['Helsinki','Espoo']){const m=k=>Object.fromEntries(Object.entries(f[c+k]).filter(([y])=>f[c+127][y]).map(([y,v])=>[y,+(v*f[c+127][y]/1e9).toPrecision(4)]));O[c]={debt:m(3180),tax:m(3177)}}}
// Portugal : Anuário financeiro dos municípios
{const L=fs.readFileSync('eu/pt20.txt','utf8').split('\n'),g=(n,c)=>{const l=L[n-1].split('|');if(l[1]!=c)throw c+n;return Object.fromEntries(l.slice(3,14).map((v,i)=>[2010+i,r7(+v.replace(/\D/g,'')/1e9)]))};O.Lisbonne={debt:g(7857,'Lisboa'),tax:g(2166,'Lisboa'),exp:g(4214,'Lisboa')};O.Porto={debt:g(7871,'Porto'),tax:g(2167,'Porto'),exp:g(4215,'Porto')}}
// Vienne : comptes de la ville, millions d'euros
O.Vienne={debt:T(1998,'3793.59 3581.295 2044.206 2083.896 2104.449 1566.569 1565.488 1546.259 1473.474 1394.631 1460.06 1874.07 3070.454 4027.377 4349.733 4635.231 4893.407 5420 6000.68 6411.271 6700.327 6691.147 7800.809 9073.785 8827.848 10170.18 11937.977'),
 tax:T(2000,'970.173 889.157 881.567 895.448 908.321 937.434 968.802 1027.346 1100.555 1114.374 1136.419 1175.919 1262.29 1303.485 1340.989 1315.077 1337.053 1409.03 1714.43 1797.649 1721.992 1794.712 2024.417 2255.932 2342.398'),
 exp:T(1998,'9945.388 10364.117 - 10055.667 9492.48 9818.38 9542.471 9695.835 10146.15 10523.666 11079.731 11314.071 11877.813 12083.893 12325.021 12471.103 12344.011 13080.481 13381.524 14693.342 13996.351 14212.725')};
// Riga : ministère des Finances de Lettonie, millions d'euros
O.Riga={debt:T(2010,'206.77 205.78 197.82 217.58 225.65 251.24 267.40 290.23 306.37 571.48 563.66 562.29 550.37 546.19 548.27 616.74'),
 tax:T(2010,'440.143 457.787 491.761 510.277 528.895 562.029 626.712 683.727 691.088 765.516 727.366 722.53 818.217 915.859 999.768 1016.596'),
 exp:T(2010,'588.044 655.775 689.858 749.804 744.406 766.182 789.097 891.051 960.181 972.134 956.105 960.284 1112.36 1316.723 1433.037 1545.451')};
// Tallinn : Statistique Estonie, fonctionnement + investissements, milliers d'euros
{const a=[564572.9,604325.4,625251.4,684994,805826.3,935641.6,981628.2,1010566.2],i=[91100,111396.9,90472.9,148026.5,122775.9,155024.3,126954.6,142421.2];O.Tallinn={tax:T(2018,'462503.4 511645.5 530168.9 571475.7 643935.6 706588.1 772895.4 808136',1e6),exp:Object.fromEntries(a.map((v,n)=>[2018+n,r7((v+i[n])/1e6)])),cap:T(2018,i.join(' '),1e6)}}
// Bratislava et Ljubljana
{const s=J('sk.json');O.Bratislava={debt:K(s.debt,1e9),tax:K(s.tax,1e9),exp:K(s.exp,1e9)};const l=J('si.json');O.Ljubljana={debt:T(2008,'90.127828 115.426744 127.788365 130.103214 129.870477 120.574666 119.298793 117.398511 115.250195 114.084279 95.185783 93.573428 100.083402 105.075144 110.477587 114.795722 120.121952 114.619544'),tax:K(l.tax,1e9),exp:K(l.exp,1e9)}}
// Reykjavik : comptes de la ville seule (A-hluti), millions de couronnes
O.Reykjavik={debt:{...T(2013,'36525.306 37812.887 39855.128 - 47057.743 52396.224'),...T(2022,'107321.784 123010.781 134833.002 141491.564')},tax:{...T(2013,'60650.042 64729.79 69284.591 - 85021.305 92660.626'),...T(2021,'110501 118591 135321 144747 156511')},exp:{...T(2013,'76712.02 82814.306 99745.013 - 106621.015 109687.678 117090 128731 138233 158407 168458 176291 199340')}};
for(const c of Object.keys(O).slice(75))console.log(c,Object.entries(O[c]).map(([k,o])=>{const y=Object.keys(o);return`${k} ${y[0]}-${y.at(-1)} (${y.length}) ${o[y[0]]}→${o[y.at(-1)]}`}).join(' | '));
fs.writeFileSync(F,JSON.stringify(O));
