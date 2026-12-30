// Écrit Amerique-du-Nord/index.html et Villes/index.html, à partir de resume.json et resume-villes.json.
//   node tools/local/gen.mjs && node tools/local/villes.mjs && node tools/master.mjs && node tools/local/portails.mjs
import fs from 'node:fs';import path from 'node:path';import{fileURLToPath}from'node:url';
import{POLITICS,strip,share}from'../politics.mjs';import{topBar,flag,pdfButton}from'../currency.mjs';import{write}from'../ecrire.mjs';import{switcher}from'./commutateur.mjs';import{country}from'../taxes/texte.mjs';import{duties}from'../taxes/obligations.mjs';import{SEARCH_SCRIPT,SEARCH_STATUS,searchField}from'../recherche.mjs';
const HERE=path.dirname(fileURLToPath(import.meta.url)),ROOT=path.join(HERE,'../..'),rd=f=>fs.readFileSync(path.join(ROOT,f),'utf8'),NB='\u00a0';
const home=rd('index.html'),STYLE=home.match(/<style>([\s\S]*?)<\/style>/)[1],OG=home.match(/<meta property="og:image"[\s\S]*?summary_large_image">/)?.[0]??'';
const num=s=>{const m=s.replace(/[\s\u00a0\u202f]/g,'').match(/-?\d+(,\d+)?/);return m?+m[0].replace(',','.'):null};
const norm=t=>t.replace(/ (de l’État|du District|de la province|du territoire|de la ville|du Québec|du gouvernement)$/,'').replace(/^Dette de l’État et.*/,'Dette').replace(/^Avec les collectivités$/,'Dette avec les collectivités');
const x1=v=>v.toLocaleString('fr-FR',{minimumFractionDigits:v>=9.95?0:1,maximumFractionDigits:v>=9.95?0:1});
const pts=a=>a.map((v,i)=>v==null?null:[1974.5+i,v]).filter(Boolean),last=a=>a.at(-1);
// Dépenses publiques : sur chaque tuile, après la dette ; l'année est écrite quand le chiffre est ancien.
// Le nombre d’impôts est montré en dernier, sans tri : d’un pays à l’autre, il n’est pas compté de la même façon.
const NTAX=/^(Types d’impôts|Impôts (et taxes )?différents|Impôts locaux dans)/;
const depenses=c=>{const L=c.cards.filter(q=>!/^(Toutes les dépenses|Dépenses)/.test(q[0])&&!NTAX.test(q[0])),old=c.cards.find(q=>/^(Toutes les dépenses|Dépenses)/.test(q[0])),d=c.dep??(old?[old[0].replace(/^(Toutes les dépenses|Dépenses)/,'Dépenses publiques'),...old.slice(1)]:['Dépenses publiques','non trouvées','']);let i=L.findLastIndex(q=>/^(Dette|Avec les coll)/.test(q[0]))+1;L.splice(i,0,d);L.push(c.cards.find(q=>NTAX.test(q[0]))??['Impôts et taxes différents','non publié','']);return L};
// Courbes d'une tuile : la première, les dépenses si elles n'y sont pas déjà, puis l'économie ou les impôts.
// Repère des trois chiffres que le sommaire du ZIP reprend (pdf.js) : dette, dépenses, impôts
const F1=(c,i)=>{const k=[['q',/^Dette/],['s',/^Dépenses/],['t',/^Impôts/]].find(([,re])=>c.cards.findIndex(z=>re.test(z[0])&&!NTAX.test(z[0]))==i);return k?` data-f="${k[0]}"`:''};
const CU=c=>[c.main,c.spent,c.gdp].filter((q,i,a)=>q&&pts(q[1]).length&&a.findIndex(z=>z&&z[0]==q[0])==i);
function build({dir,title,h,lede,note,groups,items,verb}){
 items=items.map(c=>({...c,cards:depenses(c)}));for(const c of items)if(c.pol)POLITICS[c.gov]={gouvernement:c.pol};
 const curves=items.flatMap(c=>CU(c).flatMap(q=>pts(q[1]).map(p=>p[1]))),FLOOR=.22,lo=Math.log2(Math.max(FLOOR,Math.min(...curves))),hi=Math.log2(Math.max(...curves))+.15,W=510,H=150;
 const x=t=>((t-1974)/52*W).toFixed(1),y=v=>(H-(Math.log2(v)-lo)/(hi-lo)*H).toFixed(1);
 const line=a=>{let o='',p=null;a.forEach((v,i)=>{if(v==null)return;o+=(p!=null&&i-p<=1?'L':'M')+x(1974.5+i)+' '+y(v);p=i});return o};
 const ticks=[];for(let e=Math.ceil(lo);e<=hi;e++)if(e)ticks.push(`M0 ${y(2**e)}H${W}`);
 const CL=q=>/^PIB/.test(q[0])?'pib':/^Dette/.test(q[0])?'dette':/^Dépenses/.test(q[0])?'depenses':'impots',NAME=q=>q[0]=='PIB'?'Économie (PIB)':q[0].replace(/^Dépenses(?! publ)/,'Dépenses publiques');
 const sorts=new Map;
 const cell=c=>{const cu=CU(c),d={m:last(pts(c.main[1]))[1]};sorts.set('m','Hausse depuis la première année');
  for(const[t,v,w]of c.cards){if(NTAX.test(t))continue;const n=norm(t),k='c'+n.normalize('NFD').replace(/[^a-z]/gi,'').toLowerCase();if(/par (jour|mois)/.test(w)||/brut par mois/.test(w))continue;const q=num(v);if(q!=null){d[k]=q;sorts.set(k,n)}}
  return`<li class="c" data-g="${c.g}"${Object.entries(d).map(([k,v])=>` data-${k}="${v}"`).join('')}><h2><a href="${c.href}"><span>${c.name}</span></a></h2><span class="y">depuis ${c.base}</span>
<svg viewBox="0 0 ${W} ${H+15}" preserveAspectRatio="none" aria-hidden="true"><use href="#gr"/>${[...cu].reverse().map(q=>`<path class="${CL(q)}" d="${line(q[1])}"/>`).join('')}${c.gov?strip(c.gov,t=>+x(t),H+6,9):''}</svg>
<ul class="k">${cu.map(q=>{const l=last(pts(q[1]));return`<li><i class="${CL(q)}"></i><span>${NAME(q)}${l[0]<2023?` (${Math.floor(l[0])})`:''}</span><b>×${NB}${l[1]<.95?l[1].toLocaleString('fr-FR',{maximumFractionDigits:2}):x1(l[1])}</b></li>`}).join('')}${c.etat?`<li class="et"><i></i><span>État américain</span><b>${c.etat}</b></li>`:''}${c.gov?`<li class="po"><i></i><span>Au pouvoir : ${share(c.gov)}</span></li>`:''}${c.cards.map(([t,v,w],i)=>`<li${i?'':' class="q"'}${F1(c,i)}><i></i><span>${t=='Avec les collectivités'?'Dette avec les collectivités':t}${/par (jour|mois)/.test(w)?', '+w.match(/par (jour|mois)/)[0]:''}${/^Dépenses/.test(t)&&+w.match(/\d{4}$/)?.[0]<2022?` (${w.match(/\d{4}$/)[0]})`:''}${w.match(/personnes tuées/)?', nombre':/^du PIB/.test(w)?', % du PIB':/^pour 100 000 hab/.test(w)?' pour 100 000 hab.':''}</span><b>${v}</b></li>`).join('')}</ul></li>`};
 const body=groups.map(g=>{const L=items.filter(c=>c.g==g.k).sort((a,b)=>a.name.localeCompare(b.name,'fr'));return`<section><h2 class="pg" id="${g.k}">${flag(g.flag,22,'../')}<span>${g.name}</span><small>${g.count(L.length)}</small></h2>\n<ul class="l">\n${L.map(cell).join('\n')}\n</ul></section>`}).join('\n');
 const html=`<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<meta name="description" content="${lede}">
<meta property="og:type" content="website">
<meta property="og:title" content="NAUFRAGES : ${h}">
<meta property="og:description" content="${lede}">
<meta property="og:url" content="https://www.libertarien.net/Naufrages/${dir}/">
${OG}
<link rel="canonical" href="https://www.libertarien.net/Naufrages/${dir}/">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600&family=Source+Serif+4:wght@600&display=swap">
<style>${STYLE}
.c{grid-row:span 3}.fpp,.fpq{fill:var(--grid)}.pg{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;margin:44px 0 0;font-size:30px}.pg img{margin:0}.pg small{font:14px Inter,sans-serif;color:var(--mut)}.pg+.l{margin-top:16px}.j{display:flex;flex-wrap:wrap;gap:4px 18px;margin:18px 0 0;font-weight:600}.j a{min-height:32px;display:flex;align-items:center}
</style></head><body>${topBar('../')}<main>
<header><a class="lt" href="https://www.libertarien.net/">Libertarien.net</a><h1>NAUFRAGES</h1>
<p class="s">${h}</p>
${switcher(dir+'/','../')}
<p>${lede}</p></header>
<p class="n">Chaque courbe part de 1 l’année indiquée, hors inflation. L’échelle est la même pour toute la page : chaque ligne horizontale marque un doublement. ${note}</p>
<p class="n le"><b>Ligne sous chaque graphique : couleur politique ${verb}</b>${[['pg','gauche'],['pc','centre'],['pd','droite'],['pn','sans parti'],['grid','sans majorité, ou non trouvé']].map(([k,n])=>`<span><i style="background:var(--${k})"></i>${n}</span>`).join('')}</p>
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><g id="gr"><path class="g" d="${ticks.join('')}"/><path class="o" d="M0 ${y(1)}H${W}"/></g></defs></svg>
<nav class="j" aria-label="Aller à un pays">${groups.map(g=>`<a href="#${g.k}">${g.name}</a>`).join('')}</nav>
<div class="t">${searchField(dir=='Villes'?'Ville ou pays':'État ou province')}<label for="ks">Trier par <select id="ks"><option value="">Nom</option>@@SORTS</select></label><button class="b" id="di" type="button" title="Inverser l’ordre">↓ De A à Z</button><button class="b" id="pdf" type="button">Tout télécharger en PDF (ZIP)</button></div>
${SEARCH_STATUS}
${body}
</main><script>
{const s=document.getElementById('ks'),b=document.getElementById('di'),U=[...document.querySelectorAll('.l')].map(u=>[u,[...u.children]]);let up=false;
const apply=()=>{const k=s.value;b.textContent=(up?'↑ ':'↓ ')+(k?(up?'Du plus petit au plus grand':'Du plus grand au plus petit'):up?'De Z à A':'De A à Z');
for(const[u,li]of U){u.className=k?'l s':'l';const v=e=>e.dataset[k]==null?null:+e.dataset[k];for(const e of li)e.classList.toggle('x',!!k&&v(e)==null);const a=li.filter(e=>!e.classList.contains('x'));if(k)a.sort((p,q)=>(v(q)-v(p))*(up?-1:1));else if(up)a.reverse();u.append(...a,...li.filter(e=>e.classList.contains('x')))}};
s.onchange=apply;b.onclick=()=>{up=!up;apply()};if(s.value)apply()}
${SEARCH_SCRIPT}
</script><script>${pdfButton('../')}</script></body></html>
`.replace('@@SORTS',[...sorts].map(([k,n])=>`<option value="${k}">${n}</option>`).join(''));
 if(/NaN|undefined|@@/.test(html))throw Error(dir+' : '+html.match(/.{60}(NaN|undefined|@@).{40}/)?.[0]);
 write(path.join(ROOT,dir,'index.html'),html);console.log(dir,items.length,'pages',html.length,'signes ; tris :',[...sorts.values()].join(', '))}

const R=JSON.parse(fs.readFileSync(path.join(HERE,'resume.json'),'utf8')).map(c=>({...c,g:c.k,href:c.dir+'/'}));
// Le Québec a déjà sa page complète
{const h=rd('Quebec/index.html'),a=h.lastIndexOf('<script>',h.indexOf('const Y='))+9,z=h.indexOf('const $=',a),{I,P,D}=new Function('window','document',h.slice(a,z)+';return{I,P,D}')({},{getElementById:()=>({})}),nul=v=>v==null||!Number.isFinite(v)?null:v,find=re=>I.find(q=>re.test(q[0])).map((v,i)=>i==1?v.map(nul):v);
 const s=P.find(p=>p.id=='dette').s[0][1],i=s.findLastIndex(v=>v!=null);const e=P.find(p=>p.id=='etat').s[0];if(e[0]!='Gouvernement du Québec')throw Error('Québec : '+e[0]);const ie=e[1].findLastIndex(v=>v!=null);const m=find(/^Dette du Qu/),b=1974+m[1].findIndex(v=>v!=null);
 R.push({name:'Québec',g:'CA',href:'../Quebec/',base:b,main:m,gdp:find(/^PIB/),gov:'Quebec',spent:find(/^Dépenses du Qu/).map((v,i)=>i?v:'Dépenses de la province'),dep:['Dépenses publiques de la province',`${(e[1][ie]/D.pib[ie]*100).toLocaleString('fr-FR',{minimumFractionDigits:1,maximumFractionDigits:1})} %`,`du PIB, ${1974+ie}`],cards:[['Dette',`${(s[i]/D.pib[i]*100).toLocaleString('fr-FR',{minimumFractionDigits:1,maximumFractionDigits:1})} %`,`du PIB, ${1974+i}`],country('Quebec').card,...duties('Quebec').cards]})}
build({dir:'Amerique-du-Nord',title:'NAUFRAGES : États, provinces et territoires d’Amérique du Nord',h:'Amérique du Nord',verb:'du gouverneur ou du premier ministre',items:R,
 lede:'Les États des États-Unis et du Mexique, les provinces et territoires du Canada : dette, impôts, dépenses, taxes locales, agents publics, obligations écrites dans les lois et règlements, criminalité et salaire des élus.',
 note:'Les chiffres viennent des instituts officiels de chaque pays et ne se comparent pas d’un pays à l’autre. Ce qui manque n’a pas été trouvé dans une source publique ; rien n’est estimé. Le Québec a une page complète, aussi détaillée que celle d’un pays. Québec, Ontario, Colombie-Britannique et Alberta : le nombre d’impôts comprend les impôts fédéraux et les cotisations sociales. Il ne se compare pas à celui des autres provinces et des États, qui ne les comptent pas.',
 groups:[{k:'US',name:'États-Unis',flag:'Etats-Unis',count:n=>'50 États et le district de Columbia'},{k:'CA',name:'Canada',flag:'Canada',count:n=>'10 provinces et 3 territoires'},{k:'MX',name:'Mexique',flag:'Mexique',count:n=>'31 États et la ville de Mexico'}]});
const V=JSON.parse(fs.readFileSync(path.join(HERE,'resume-villes.json'),'utf8')).map(c=>({...c,g:c.k,href:c.dir+'/'}));
const F={US:'Etats-Unis',CA:'Canada',BR:'Bresil',FR:'France',UK:'Royaume-Uni',ES:'Espagne',SE:'Suede',NO:'Norvege',CZ:'Tchequie',NL:'Pays-Bas',CH:'Suisse',DE:'Allemagne',IT:'Italie',AU:'Australie',IN:'Inde',AR:'Argentine',CO:'Colombie',JP:'Japon',RU:'Russie',BE:'Belgique',PT:'Portugal',FI:'Finlande',AT:'Autriche',LV:'Lettonie',EE:'Estonie',SK:'Slovaquie',SI:'Slovenie',IS:'Islande',ZA:'Afrique-du-Sud',GH:'Ghana',NG:'Nigeria',GL:'Groenland',UY:'Uruguay',CL:'Chili',PL:'Pologne'};
build({dir:'Villes',title:'NAUFRAGES : grandes villes et capitales',h:'Villes',verb:'du maire ou du conseil',items:V,
 lede:`${({34:'Trente-quatre',75:'Soixante-quinze',94:'Quatre-vingt-quatorze',138:'Cent trente-huit',149:'Cent quarante-neuf',152:'Cent cinquante-deux',156:'Cent cinquante-six'})[V.length]??V.length} grandes villes et capitales, regroupées par pays : dette municipale, impôts et taxes de la ville, dépenses, criminalité et salaire du maire, année par année.`,
 note:'La période varie avec ce que chaque pays publie. Rien n’est estimé. Manquent encore, faute de série publique trouvée. Canada : Calgary, Fredericton, Charlottetown, Saint-Jean de Terre-Neuve. Europe : Anvers, Copenhague, Aarhus, Athènes, Thessalonique, Budapest, Bucarest, Sofia, Kiev, Zagreb, Dublin, Vilnius et les capitales plus petites. Asie et Océanie : Séoul, Busan, Incheon, Istanbul, Ankara, Novossibirsk, Delhi, Bangalore. Amérique du Sud : Asunción, Caracas, Georgetown, La Paz, Lima, Paramaribo, Quito. Afrique : toutes les capitales sauf Abuja, Accra et les trois capitales d’Afrique du Sud.',
 groups:Object.keys(F).map(k=>({k,name:V.find(c=>c.k==k).pays,flag:F[k],count:n=>`${n} ville${n>1?'s':''}`})).sort((a,b)=>a.name.localeCompare(b.name,'fr'))});
