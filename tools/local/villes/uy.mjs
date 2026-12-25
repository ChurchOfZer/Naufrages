import fs from'node:fs';const csv=l=>{const o=[];let c='',q=0;for(const x of l){if(x=='"')q^=1;else if(x==','&&!q){o.push(c);c=''}else c+=x}o.push(c);return o};const n=s=>/^-?[\d.,]+$/.test(s)?+s.replace(/\./g,m=>s.includes(',')?'':m).replace(',','.'):null;
const rd=f=>{let b=fs.readFileSync(f);let s=b.toString('utf8');if(s.includes('�'))s=b.toString('latin1');return s.split(/\r?\n/).filter(Boolean).map(csv)};
const I=rd('uy/in.csv').filter(r=>r[2]=='Montevideo'),E=rd('uy/eg.csv').filter(r=>r[2]=='Montevideo');
const T={};for(const r of I){const y=T[r[0]]??={};const k=r[3]+'/'+r[4];y[k]=(y[k]||0)+(n(r[9])||0)}
for(const y in T)console.log(y,Object.entries(T[y]).map(([k,v])=>k+'='+Math.round(v/1e6)).join(' | ').slice(0,520));
const G={};for(const r of E){const y=G[r[0]]??={p:0,e:0,g:{}};y.p+=n(r[6])||0;y.e+=n(r[7])||0;y.g[r[5]]=(y.g[r[5]]||0)+(n(r[7])||n(r[6])||0)}
for(const y in G)console.log(y,'pagado',Math.round(G[y].p/1e6),'ejecutado',Math.round(G[y].e/1e6),JSON.stringify(Object.fromEntries(Object.entries(G[y].g).map(([k,v])=>[k,Math.round(v/1e6)]))));
