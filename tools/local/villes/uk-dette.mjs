import fs from'node:fs';import{execFileSync as X}from'node:child_process';
const x=X('unzip',['-p','hh/uk/q.ods','content.xml'],{maxBuffer:1<<30}).toString();
const row=r=>{const o=[];for(const m of r.matchAll(/<table:(?:covered-)?table-cell([^>]*?)(?:\/>|>([\s\S]*?)<\/table:(?:covered-)?table-cell>)/g)){const n=+(/number-columns-repeated="(\d+)"/.exec(m[1])?.[1]??1),v=/office:value="([^"]*)"/.exec(m[1])?.[1]??(m[2]??'').replace(/<[^>]*>/g,'');for(let i=0;i<Math.min(n,40);i++)o.push(v)}return o};
const O={};for(const t of x.split('<table:table ').slice(1)){const n=/table:name="([^"]*)"/.exec(t)[1];const R=()=>[...t.matchAll(/<table:table-row[^>]*>([\s\S]*?)<\/table:table-row>/g)].map(m=>row(m[1]));
if(n=='UK_Annual_Table_2010-2026')for(const r of R())if(/Total|end-Mar|LOBO|note/i.test(r[0]+r[1]))console.log(r.join('|').slice(0,420));
if(/^LA_Borrowing/.test(n)){const L=R(),h=L.find(r=>/LGF/.test(r[0]));const e=h.findIndex(c=>/^Country/.test(c));if(/26-27_Q2/.test(n))console.log(h.map((c,i)=>i+':'+c).join('\n'));for(const r of L)if(/^(Birmingham|Leeds|Manchester|Sheffield|Greater London Authority|United Kingdom)$/.test(r[1]))(O[r[1]]??={})[n.slice(13)]=[L[0][0].slice(-18),r.slice(2,e<0?23:e).map(Number)]}}
for(const c in O)for(const q in O[c]){const v=O[c][q][1];console.log(c,q,O[c][q][0],'somme',v.reduce((a,b)=>a+(b||0),0),'NaN',v.filter(isNaN).length,'n',v.length,v.slice(-3))}
fs.writeFileSync('uk.json',JSON.stringify(O));
