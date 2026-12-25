import fs from'node:fs';import{execFileSync as X}from'node:child_process';
const x=X('unzip',['-p',process.argv[2],'content.xml'],{maxBuffer:1<<30}).toString();
const T=x.split('<table:table ').slice(1).map(t=>[/table:name="([^"]*)"/.exec(t)[1],t]);console.log(T.map(t=>t[0]+':'+t[1].length).join(' | '));
const row=r=>{const o=[];for(const m of r.matchAll(/<table:(?:covered-)?table-cell([^>]*?)(?:\/>|>([\s\S]*?)<\/table:(?:covered-)?table-cell>)/g)){const n=+(/number-columns-repeated="(\d+)"/.exec(m[1])?.[1]??1),v=/office:value="([^"]*)"/.exec(m[1])?.[1]??(m[2]??'').replace(/<[^>]*>/g,'');for(let i=0;i<Math.min(n,60);i++)o.push(v)}while(o.at(-1)==='')o.pop();return o};
const re=new RegExp(process.argv[3]);for(const[n,t]of T){const R=[...t.matchAll(/<table:table-row[^>]*>([\s\S]*?)<\/table:table-row>/g)].map(m=>row(m[1]));R.forEach((r,i)=>{if(r.some(c=>re.test(c))||(process.argv[4]&&n.includes(process.argv[4])&&i<14&&r.length))console.log(n,i,r.join('¦').slice(0,700))})}
