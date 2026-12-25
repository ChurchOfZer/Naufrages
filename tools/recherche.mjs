// Search field of the three main pages (master.mjs, local/portails.mjs): hides the tiles that do not match, as one types.
// A tile matches on its name, its folder (so that French names work in English), its country and its American state. Accents, capitals and hyphens do not count.
export const SEARCH_CSS = '.t input{font:16px Inter,sans-serif;min-height:44px;width:230px;max-width:100%;box-sizing:border-box;padding:0 10px;background:var(--bg);color:var(--ink);border:1px solid var(--mut);border-radius:4px}.t input:focus-visible{outline:3px solid var(--red);outline-offset:2px}#rn:empty{display:none}#rn{margin:10px 0 0;font-size:14px;color:var(--mut)}.c[hidden],section[hidden],.j a[hidden]{display:none}.l.s .c:not(.x){counter-increment:none;counter-reset:r var(--r,0)}#ks{width:290px}@media(max-width:600px){#ks{width:auto}.t label[for=rq]{width:100%}.t input{flex:1;width:auto;min-width:0}}';
export const searchField = (hint) => `<label for="rq">Rechercher <input id="rq" type="search" placeholder="${hint}" autocomplete="off" spellcheck="false"></label>`;
export const SEARCH_STATUS = '<p id="rn" role="status"></p>';
export const SEARCH_SCRIPT = `{const q=document.getElementById('rq'),out=document.getElementById('rn'),J=[...document.querySelectorAll('.j a')];
const plain=t=>t.normalize('NFD').replace(/[\\u0300-\\u036f\\u00ad]/g,'').toLowerCase().replace(/ł/g,'l').replace(/ø/g,'o').replace(/[^a-z0-9]+/g,' ').trim();
const T=[...document.querySelectorAll('.l > .c')].map(e=>{const a=e.querySelector('h2 a'),s=e.closest('section');return[e,' '+plain([a.textContent,decodeURI(a.getAttribute('href')),s?s.querySelector('h2 span').textContent:'',e.querySelector('.et b')?.textContent??''].join(' '))]});
const go=()=>{const w=plain(q.value).split(' ').filter(Boolean);let f=T.filter(t=>w.every(k=>t[1].includes(' '+k)));if(!f.length)f=T.filter(t=>w.every(k=>t[1].includes(k)));
if(!w.length&&q.value.trim())f=[];const ok=new Set(f.map(t=>t[0]));for(const[e]of T)e.hidden=!ok.has(e);
for(const s of document.querySelectorAll('main section'))if(s.querySelector('.l')){s.hidden=!s.querySelector('.c:not([hidden])');const h=s.querySelector('h2').id;for(const a of J)if(a.hash=='#'+h)a.hidden=s.hidden}
for(const u of document.querySelectorAll('.l')){let r=0;for(const e of u.children)if(!e.classList.contains('x'))e.style.setProperty('--r',++r)}
out.textContent=!q.value.trim()?'':f.length?'Résultats : '+f.length:'Aucun résultat'};
q.addEventListener('input',go);document.getElementById('ks').addEventListener('change',go);document.getElementById('di').addEventListener('click',go);go()}`;
