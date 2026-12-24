import fs from 'node:fs';const R={};
for(const f of fs.readdirSync('law').filter(f=>/^cs_20(22|23)_(19|20)/.test(f))){const h=fs.readFileSync('law/'+f,'utf8').replace(/<tr/g,'\n<tr');const t=h.match(/<title>([^<]*)/)[1],y=t.match(/: (20\d\d)/)[1],k=/Special/.test(t)?'s':'r';for(const l of h.split('\n')){if(!l.startsWith('<tr'))continue;const c=[...l.matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/g)].map(m=>m[1].replace(/<[^>]*>/g,' ').replace(/&#\d+;|&nbsp;/g,' ').replace(/\s+/g,' ').trim());if(c.length>4)((R[y+k]??=[]).push(c))}}
for(const k in R){console.log(k,R[k].length);console.log(R[k].slice(0,6).map(r=>r.join(' ¦ ')).join('\n'))}
fs.writeFileSync('laws.json',JSON.stringify(R));
