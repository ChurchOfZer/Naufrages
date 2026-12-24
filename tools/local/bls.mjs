import fs from 'node:fs';
const F='01 02 04 05 06 08 09 10 11 12 13 15 16 17 18 19 20 21 22 23 24 25 26 27 28 29 30 31 32 33 34 35 36 37 38 39 40 41 42 44 45 46 47 48 49 50 51 53 54 55 56'.split(' ');const R={};
const jobs=[];for(let a=0;a<F.length;a+=25)for(const[s,e]of[[1990,1999],[2000,2009],[2010,2019],[2020,2025]])jobs.push([F.slice(a,a+25),s,e]);
async function one([f,s,e]){const r=await fetch('https://api.bls.gov/publicAPI/v1/timeseries/data/',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({seriesid:f.map(x=>`SMU${x}000009000000001`),startyear:''+s,endyear:''+e})});const j=await r.json();if(j.status!='REQUEST_SUCCEEDED'){console.log(s,j.status,j.message);return}
 for(const q of j.Results.series){const k=q.seriesID.slice(3,5),m={};for(const d of q.data)if(/^M(0\d|1[0-2])$/.test(d.period)&&+d.value)(m[d.year]??=[]).push(+d.value);for(const y in m)if(m[y].length>=11)(R[k]??={})[y]=+(m[y].reduce((a,b)=>a+b)/m[y].length).toFixed(1)}}
for(let i=0;i<jobs.length;i+=3)await Promise.all(jobs.slice(i,i+3).map(one));
fs.writeFileSync('us_jobs.json',JSON.stringify(R));console.log('États',Object.keys(R).length,'Texas',R['48']?.[1990],R['48']?.[2024],'années',Object.keys(R['48']||{}).length)
