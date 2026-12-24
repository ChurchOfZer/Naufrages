import fs from 'node:fs';const O={};
const rows=t=>[...t.matchAll(/<tr[\s\S]*?<\/tr>/g)].map(m=>[...m[0].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/g)].map(c=>c[1].replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim())).filter(r=>/^\d\d$/.test(r[0]));
for(const y of[2022,2023]){for(const r of rows(fs.readFileSync(`pay/g${y}.html`,'utf8'))){const v=+(r[2]||'').replace(/\(.*\)/,'').replace(/[^\d]/g,'');(O[r[0]]??={n:r[1].replace(/\*/g,'')})['g'+y]=v>=1000?v:r[2]}
 const t=[...fs.readFileSync(`pay/l${y}.html`,'utf8').matchAll(/<table[\s\S]*?<\/table>/g)].map(m=>rows(m[0])).filter(x=>x.length>=50).at(-1);for(const r of t){O[r[0]]['d'+y]=r[2];O[r[0]]['a'+y]=r[3]}}
fs.writeFileSync('us_pay.json',JSON.stringify(O));for(const k in O)if(+k<=56)console.log(k,Object.values(O[k]).map(v=>String(v).slice(0,70)).join(' | '));
