import{book}from'../v/xl.mjs';import fs from'node:fs';const b=book('ntl/ntl.xlsx');const O={};
for(const s of b.names.slice(2)){const r=b.rows(b.names.indexOf(s)),h=r.findIndex(x=>/^STO/.test(x[0]||'')&&x.some(v=>+v==1995)),H=r[h],y0=H.findIndex(v=>+v==1995),det=H.findIndex(v=>/^DETAILS/.test(v||''));const L=[];let last={};
for(const x of r.slice(h+1)){if(!/^D/.test(x[0]||''))continue;L.push({s:x[0],d:x[det],n:x[2],e:x[5],v:Object.fromEntries(H.slice(y0).map((y,i)=>[y,x[y0+i]]).filter(([y,v])=>+y>1990&&+y<2030&&typeof v=='number'))})}O[s]=L;
const c=y=>L.filter(e=>/^C/.test(e.d)&&!/^D61|^D995/.test(e.s)&&e.v[y]).length,u=y=>new Set(L.filter(e=>/^C/.test(e.d)&&!/^D61|^D995/.test(e.s)&&e.v[y]).map(e=>e.e?.trim().toLowerCase())).size;
console.log(s,L.length,[1995,2000,2005,2010,2015,2020,2022,2023,2024].map(y=>c(y)+'/'+u(y)).join(' '))}
fs.writeFileSync('ntl.json',JSON.stringify(O));
const cat=new Set(Object.values(O).flatMap(L=>L.map(e=>e.s+' '+e.d.replace(/\d+/,'')+' '+(e.d=='_T'?e.e:''))));console.log([...cat].filter(x=>/_T/.test(x)).slice(0,70).join(' ; '))
