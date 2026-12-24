import fs from 'node:fs';import {spawn} from 'node:child_process';import rl from 'node:readline';
const csv=l=>{const o=[];let c='',q=0;for(const ch of l){if(ch=='"')q^=1;else if(ch==','&&!q){o.push(c);c=''}else c+=ch}o.push(c);return o};
async function T(z,f,cb){const p=spawn('unzip',['-p',z,f]);let h,buf='';for await(let l of rl.createInterface({input:p.stdout})){if(buf)l=buf+'\n'+l;if((l.split('"').length-1)%2){buf=l;continue}buf='';const r=csv(l);if(!h){h=r;continue}const o={};h.forEach((k,i)=>o[k]=r[i]);cb(o)}}
const R={};const add=(j,k,y,o)=>{const e=(((R[j]??={})[k]??={})[y]??={r:0,w:0,n:0});e.r+=+o.restrictions||0;e.w+=+o.words||0;e.n++};
const jobs=[];for(const y of [2020,2021,2022,2023])jobs.push(T('reg/State-RegData-5-0_Regulations.zip',`data_by_year/${y}_regulation_restrictions.csv`,o=>add(o.jurisdiction_name,'reg',y,o)));
for(const y of [2021,2022,2023])jobs.push(T('reg/State-RegData-5-0_Statutes.zip',`data_by_year/${y}_statute_restrictions.csv`,o=>add(o.jurisdiction_name,'law',y,o)));
await Promise.all(jobs);fs.writeFileSync('reg.json',JSON.stringify(R));
const J=Object.keys(R).sort();console.log(J.length);for(const j of J)console.log(j,'R',[2020,2021,2022,2023].map(y=>R[j].reg?.[y]?.r??'-').join(' '),'| L',[2021,2022,2023].map(y=>R[j].law?.[y]?.r??'-').join(' '));
