// Ajoute les villes de décembre 2026 à villes.json. Lancer depuis le dossier de travail (fichiers bruts) :  node ajout.mjs chemin/villes.json
import fs from'node:fs';import{xls}from'./biff.mjs';import{book}from'./xl.mjs';
const F=process.argv[2],O=JSON.parse(fs.readFileSync(F,'utf8')),J=f=>JSON.parse(fs.readFileSync(f,'utf8')),r6=v=>+(+v).toPrecision(7);
const T=(y0,s,k=1e6)=>Object.fromEntries(s.trim().split(/ +/).map((v,i)=>[y0+i,v=='-'?null:r6(+v/k)]).filter(q=>q[1]!=null)),R=(y1,s,k)=>T(y1-s.trim().split(/ +/).length+1,s.trim().split(/ +/).reverse().join(' '),k);
const clean=o=>{for(const k in o){if(o[k]&&typeof o[k]=='object')for(const y in o[k])if(o[k][y]==null||y<1974||y>2025)delete o[k][y]}return o};
// France
const fr=J('fr.json'),DF={'Le Havre':'Le-Havre',Valence:'Valence-Drome','Chambéry':'Chambery','Montélimar':'Montelimar'};for(const n in fr){const{name,...o}=fr[n];const d=DF[n]??n.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ /g,'-');if(O[d]?.loc)continue;O[d]=clean(o)}
// Québec : ministère des Affaires municipales
{const rd=f=>{const b=fs.readFileSync('qc/'+f);let s=b.toString('utf8');if(s.includes('\ufffd'))s=b.toString('latin1');return s.replace(/^\ufeff/,'')},sp=l=>{const o=[];let c='',q=0;for(const x of l){if(x=='"')q^=1;else if(x==','&&!q){o.push(c);c=''}else c+=x}o.push(c);return o};
const M={66023:'Montreal',23027:'Ville-de-Quebec'};for(const c in M)O[M[c]]={debt:{},tax:{},exp:{}};
const G=(f,y,K)=>{const L=rd(f).split(/\r?\n/),h=sp(L[0]),i=h.findIndex(x=>/^cod_geo/.test(x));for(const l of L.slice(1)){const r=sp(l);const n=M[r[i]];if(!n)continue;for(const k in K){const v=r[h.indexOf(K[k])];if(v!=null&&v!=='')O[n][k][y]=r6(+v/1e9)}}};
for(let y=2014;y<=2022;y++)G(`pf-mun-${y+1}-${y}.csv`,y,{debt:'POSTE_3047',tax:'POSTE_3163',exp:'POSTE_3181'});for(const y of[2023,2024])G(`PF-${y}-${y}.csv`,y,{debt:'CIIIX01953',tax:'CIIIX01955',exp:'CIIIX01968'})}
// Autres villes du Canada
const bc=J('bc.json');O.Vancouver=clean(bc.Vancouver);O.Victoria=clean(bc.Victoria);for(const y of[2005,2006,2007,2008])delete O.Vancouver.debt[y];
O.Edmonton={debt:Object.fromEntries([[2025,915356+4071905],[2024,947661+3848319],[2023,992523+3634125],[2022,963163+3467293],[2021,1006080+3063839]].map(([y,v])=>[y,r6(v/1e6)])),tax:R(2025,'2934284 2704268 2452674 2327762 2259343'),exp:R(2025,'4043938 3819822 3658741 3425981 3093503'),pay:R(2025,'2074239 1885034 1790672 1669501 1590910')};
O.Winnipeg={debt:T(2008,'753092 678517 715089 800928 1046662 985284 1068264 1049077 1113590 1110169 1135776 1471422 1555562 1506928 1511197 1485551 1726635 1703494'),
 tax:T(2008,'521684 534571 550994 563779 587578 611813 640801 660323 691016 712209 746089 764588 779994 800949 836980 884442 915450 982300'),
 exp:T(2008,'1061474 1150433 1184638 1273234 1299723 1396800 1503859 1485986 1572712 1583335 1619030 1703879 1727569 1754461 1913480 1915408 2077723 2150672'),
 pay:T(2008,'565071 598576 623232 664221 695849 730133 779586 805889 836857 845087 860556 898682 906039 932407 980478 997609 1081361 1117294')};
O.Regina={debt:R(2025,'538312 440004 313121 322241 331657 292989'),tax:R(2025,'362158 332414 322119 307087 292063'),exp:R(2025,'808927 776544 765498 731910 662588'),pay:R(2025,'380996 361380 363688 325407 305911')};
O.Halifax={debt:T(2020,'133986 187869 198262 245837 226922'),tax:T(2021,'869158 909735 952216 1024576'),exp:T(2021,'1094995 1181179 1274758 1350788')};
const cr=J('cc/ca_crime.json');for(const[d,g]of Object.entries({Montreal:'Montréal, Quebec [24462]','Ville-de-Quebec':'Québec, Quebec [24421]',Vancouver:'Vancouver, British Columbia [59933]',Victoria:'Victoria, British Columbia [59935]',Edmonton:'Edmonton, Alberta [48835]',Winnipeg:'Winnipeg, Manitoba [46602]',Regina:'Regina, Saskatchewan [47705]',Halifax:'Halifax, Nova Scotia [12205]'}))Object.assign(O[d],{hom:cr[g].hom,viol:cr[g].viol,theft:cr[g].prop});
// Suisse : Statistique des villes suisses (OFS), éditions 2021 à 2024 = années 2018 à 2021
{const M={Bern:'Berne','Genève':'Geneve',Lausanne:'Lausanne','Zürich':'Zurich'};for(const m of Object.values(M))O[m]={debt:{},tax:{},exp:{},pay:{}};
for(let e=2021;e<=2024;e++)for(const t of['18.02.02','18.03.01','18.03.02'])for(const r of book(`ch/b/su-b-ssv-${t}-${e}.bin`).rows(0)){if(!r)continue;const i=[0,1].find(i=>M[String(r[i]??'').trim()]);if(i==null)continue;const o=O[M[String(r[i]).trim()]],y=e-3,g=j=>+r[i+j];if(t=='18.02.02')o.debt[y]=r6((g(4)+g(7))/1e6);else if(t=='18.03.01')o.tax[y]=r6(g(3)/1e6);else{o.exp[y]=r6(g(1)/1e6);o.pay[y]=r6(g(3)/1e6)}}
delete O.Berne.pay;O.Berne.exp=Object.fromEntries(fs.readFileSync('ch/bern1802.txt','utf8').split('\n').flatMap(l=>[...l.replace(/\s*\|\s*/g,'|').matchAll(/(?:^|\|)(19[789]\d|20[012]\d)\|([\d ]+)\|/g)].map(m=>[m[1],r6(+m[2].replace(/ /g,'')/1e6)])).filter(q=>q[0]>=1974))}
// Allemagne
O.Berlin={debt:T(1999,'31505552 33452765 38350115 44646851 48726767 53875928 57380282 58995066 56644918 55961375 58820696 60243355 61371731 60864915 60263256 59631723 58438100 57887070 56519165 54371936 53946391 59648243 59644411 59397291 58939668 61600604')};
const dw={...J('dewk.json'),...J('dewk2.json')},per=(c,q)=>{const o=dw[c],k=Object.keys(o).find(k=>q.test(k)),p=o['Bevölkerung (Anzahl)'];return Object.fromEntries(Object.entries(o[k]).filter(([y,v])=>v!=null&&p[y]).map(([y,v])=>[y,+(v*p[y]/1e9).toPrecision(4)]))};
for(const[d,c]of[['Stuttgart','stuttgart'],['Karlsruhe','karlsruhe'],['Munich','muenchen']])O[d]={debt:per(c,/Verschuldung im Kern/),exp:per(c,/^Auszahl/),pay:per(c,/^Personal/)};
O.Munich.debt=T(2004,'3380.5 3414.7 3334.6 2904.8 2306.1 2306.4 2222.6 1672.6 1361.8 967.8 906.5 815.2 766.3 724.1 680.4 635.1 1543.4 1505.7 2544.1 3959.8 5385.5 7313.5',1e3);
O.Munich.tax=T(2003,'1801142 2036778 2286274 2503540 3012312 2900588 2493610 2615515 3112399 3013713 3615204 3753406 3996444 4163019 4071215 4528633 4617152 3638650 5301559 5221079 5502495 5542861 5844740');
// Italie
const it=J('it.json');for(const[d,n]of[['Rome','Roma'],['Milan','Milano'],['Naples','Napoli']]){const o=it[n];O[d]={debt:{...o.debt},tax:o.tax,exp:o.cor,tot:o.tot};for(const y of[2005,2006])delete O[d].debt[y];if(d=='Rome')delete O[d].debt[2007];for(const k in O[d])for(const y in O[d][k])O[d][k][y]=r6(O[d][k][y])}
// Australie : l'année est celle du début de l'exercice
O.Sydney={tax:Object.fromEntries([[2011,49.21015+175.20777],[2012,51.2827+188.83479],[2013,54.26215+190.07645],[2014,57.06851821+193.7033335],[2015,59.6763619+199.3356591],[2016,63.490+204.721],[2017,66.68656+197.16304],[2018,75.75543+230.39732],[2019,74.956+228.83],[2020,78.853+231.003],[2021,81.684+232.832],[2022,84.119+239.507],[2023,93.088+241.805],[2024,99.503+255.249],[2025,105.129+267.53]].map(([y,v])=>[y,r6(v/1e3)])),exp:T(2009,'378.77004 390.79794 424.5488 485.39788 500.73887 525.0394182 567.1586805 577.898 540.5544009 651.7401549 626.474 652.209 611.551 670.904 746.656 776.286 797.53',1e3)};
{const o=O.Brisbane={debt:{},tax:{},exp:{},pay:{}};for(const l of fs.readFileSync('au/qldfin.csv','utf8').split(/\r?\n/).filter(l=>/^Brisbane City/.test(l))){const f=[];let c='',q=0;for(const x of l){if(x=='"')q^=1;else if(x==','&&!q){f.push(c);c=''}else c+=x}f.push(c);const y=f[1].slice(0,4),n=i=>+f[i].replace(/,/g,'');o.debt[y]=r6(n(32)/1e6);o.tax[y]=r6(n(2)/1e6);o.pay[y]=r6(n(4)/1e6);o.exp[y]=r6((n(7)||n(9)+0)/1e6+n(11)/1e6)}}
// Inde (crores de roupies : 1 crore = 10 millions), Colombie (billones), Argentine (millions de pesos)
O.Bombay={exp:T(2017,'22488 22829 26912 27610 23427 24558 27726',100),cap:T(2017,'4978 5432 7569 8237 12535 13958 18282',100)};
O.Bogota={debt:T(2015,'1400 1300 1200 1200 2500 3400 5700 7900 9300 10900 14500',1)};
{const a=J('ar.json'),o=O['Buenos-Aires']={tax:{},exp:{},pay:{}};for(let y=1991;y<=2025;y++){o.tax[y]=r6(a[y].taxl/1e3);o.exp[y]=r6(a[y].tot/1e3);o.pay[y]=r6(a[y].pay/1e3)}}
for(const y in O.Bombay.exp)O.Bombay.exp[y]=r6(O.Bombay.exp[y]+O.Bombay.cap[y]);
fs.writeFileSync(F,JSON.stringify(O));for(const d of Object.keys(O).slice(34))console.log(d.padEnd(18),Object.entries(O[d]).map(([k,v])=>{const y=Object.keys(v);return`${k} ${y[0]}-${y.at(-1)}(${y.length}) ${v[y[0]]}→${v[y.at(-1)]}`}).join(' | '))
