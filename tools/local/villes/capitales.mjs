// Décembre 2026 : dettes françaises 2018-2025 et anglaises, Hambourg, Cologne, Francfort, Nuuk, capitales d'Afrique et d'Amérique du Sud.
//   node capitales.mjs <dossier des fichiers téléchargés>   (écrit ../villes.json ; à relancer sans risque)
import fs from'node:fs';const S=process.argv[2],F=new URL('../villes.json',import.meta.url);const J=f=>JSON.parse(fs.readFileSync(S+'/'+f,'utf8'));
const V=JSON.parse(fs.readFileSync(F,'utf8')),q=(v,k)=>+(v/k).toPrecision(6),L=(y,s,k=1e3)=>Object.fromEntries(s.split(' ').map((v,i)=>[y+i,v=='-'?null:q(+v,k)]).filter(x=>x[1]!=null));
// France : Journal du Net, d'après le ministère ; recouvrement 2000-2017 contrôlé, seules les années suivantes sont ajoutées
{const f=J('jdn/fr-dette.json');for(const d in f)for(let y=2018;y<=2025;y++)V[d].debt[y]=q(f[d][y],1e9)}
// Angleterre : encours au 31 mars, en milliers de livres ; l'année est celle du début de l'exercice
{const u=J('de2/uk.json');for(const[d,n]of[['Londres','Greater London Authority'],['Birmingham','Birmingham'],['Leeds','Leeds'],['Manchester','Manchester'],['Sheffield','Sheffield']]){const o={};for(let y=2009;y<=2025;y++){const p=String(y%100).padStart(2,'0')+'-'+String((y+1)%100).padStart(2,'0'),r=u[n][p]??u[n][p+'_Q4'];if(!r)throw Error(d+p);const t=r[1].reduce((a,b)=>a+(b||0),0);if(t)o[y]=q(t,1e6)}V[d].debt=o}}
// Allemagne : montants par habitant × population
{const w=J('de2/dewk.json');for(const[d,n]of[['Cologne','koeln'],['Francfort','frankfurt-am-main']]){const g=re=>w[n][Object.keys(w[n]).find(k=>re.test(k))],P=g(/^Bev/),m=t=>Object.fromEntries(Object.keys(t).filter(y=>t[y]!=null&&P[y]).map(y=>[y,q(t[y]*P[y],1e9)]));V[d]={debt:m(g(/^Verschuldung/)),exp:m(g(/^Auszahlungen lfd/)),pay:m(g(/^Personal/))}}}
V.Hambourg={debt:{...L(1990,'9791 10332 10913 12258 13329 13812 14744 15037 15320 16043 16990 17977 18522 19682 20669 21465 21890 21889 21873 22879 21983 21421 20933 23627 23358 23654 23221 23716'),...L(1970,'1777'),...L(1975,'3856'),...L(1980,'4676'),...L(1985,'7770'),...L(2020,'25006 25491 25122 22674 22027 24006')},exp:L(1990,'8380 9200 9974 9909 10200 10376 10802 10734 9361 9490 9729 9582 9757 10595 10491 9952 10348 10397 11091 10449 11123 11502 11752 11701 11873')};delete V.Hambourg.debt[1970];
// Afrique du Sud : Trésor national, comptes vérifiés
{const o=J('cap/za_o.json'),s=J('cap/za2.json'),T={};for(const k in o)for(const c of o[k].cells)if(c['amount.sum']!=null)T[[k,c['demarcation.code'],c['item.code'],c['financial_year_end.year']]]=c['amount.sum'];
 const OUT={TSH:[2021,2022,2023],MAN:[2023,2024,2025]};
 for(const[d,c]of[['Le-Cap','CPT'],['Pretoria','TSH'],['Bloemfontein','MAN']]){const r={debt:{},tax:{},exp:{},pay:{}},g=(k,i,y)=>T[[k,c,i,y]];
  for(let y=2009;y<=2025;y++){const D=y<=2019?[g('bs1','0900',y),g('bs1','2700',y),g('bs1','2800',y)]:[g('bs2','0360',y),g('bs2','0450',y)];if(D.some(v=>v!=null)&&!OUT[c]?.includes(y))r.debt[y]=q(D.reduce((a,b)=>a+(b||0),0),1e9);
   const x=y<=2017?(g('ie1','0200',y)||0)+(g('ie1','0300',y)||0):g('ie2','1800',y);if(x)r.tax[y]=q(x,1e9);
   const z=y<=2019?g('ie1','4600',y):s[c]?.[y]?Object.values(s[c][y]).reduce((a,b)=>a+b,0)*1e6:null;if(z)r.exp[y]=q(z,1e9);
   const p=y<=2019?(g('ie1','3000',y)||0)+(g('ie1','3100',y)||0):g('ie2','3100',y);if(p)r.pay[y]=q(p,1e9)}
  if(OUT[c])r.ret={debt:OUT[c].filter(y=>T[['bs2',c,'0360',y]]!=null||T[['bs2',c,'0450',y]]!=null)};V[d]=r}}
V.Nuuk={debt:L(2010,'24888 20653 19471 18232 16933 15571 14143 12646',1e6),tax:{...Object.fromEntries('882527+64909 875984+52351 948705+62375 981254+53106 983949+84690 1041827+104838 1083607+69691 1205983+110066 1279943+79824'.split(' ').map((s,i)=>[2009+i,q(s.split('+').reduce((a,b)=>+a+ +b),1e6)])),...L(2018,'1460829 1490082 1534584 1578799 1759144 1828854 1932695',1e6)}};
V.Montevideo={tax:L(2006,'3614 3968 4241 4433 4866 5358 5490 6375 7108 8176 9528 10628 11716 12668 13371 15224 17443'),exp:L(2006,'6518 7391 7875 8671 10030 11052 12458 13737 15186 16286 17326 19186 21433 24531 26249 28726 28739'),pay:L(2006,'3509 4208 3893 4518 4717 5142 5588 6275 7113 7549 8110 8759 9504 10419 11318 12305 13639')};
V.Santiago={tax:L(2016,'26889292 28318363 28347656 28837591 29097632 31048261 35695917 39397683 41106832 43295909',1e6),exp:L(2018,'157798820 167556213 155522814 172234085 188955019 211872172 222127450 224548486',1e6)};
V.Accra={tax:L(2016,'38.26608 45.14730 40.58910 20.39316 11.82880 14.85659 15.53589 18.13667 25.66758'),exp:L(2015,'61.78126 86.88187 96.76014 84.41888 43.70997 46.52063 41.55864 41.99730 46.26958 72.39093'),pay:L(2015,'29.48387 26.67577 53.80160 30.67374 22.41018 28.76225 26.54908 22.89205 21.13885 32.92273')};
V.Abuja={debt:{2019:108.17,2020:69.5324,2023:91.5199,2024:63.5573,2025:188.86}};
fs.writeFileSync(F,JSON.stringify(V));for(const d of['Londres','Birmingham','Hambourg','Cologne','Francfort','Le-Cap','Pretoria','Bloemfontein','Nuuk','Montevideo','Santiago','Accra','Abuja'])console.log(d,Object.entries(V[d]).map(([k,o])=>k+' '+Object.entries(o).map(([y,v])=>y+':'+(typeof v=='number'?+v.toPrecision(3):v)).join(' ')).join('\n   '));
