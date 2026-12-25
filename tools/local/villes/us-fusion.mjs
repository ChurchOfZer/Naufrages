import fs from'node:fs';const L=process.argv[2];// dossier loc
const U=JSON.parse(fs.readFileSync(L+'/usv/villes-us.json')),V=JSON.parse(fs.readFileSync('tools/local/villes.json'));
const c=JSON.parse(fs.readFileSync(L+'/crime/oc_ci.json')).find(x=>x.city=='Metropolitan Nashville Police Department');U.Nashville.crime={y:c.year,h:c.murderRate,v:c.violentRate,t:c.propertyRate};
const r=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i),NAME={debt:'dette',tax:'impôts',exp:'dépenses'};
// trous manifestes : la valeur chute ou grimpe d'un coup, puis revient à son niveau
const HOLE={Denver:{debt:[1993]},Baltimore:{debt:r(2016,2021)},Louisville:{debt:[2022,2023]},Charleston:{debt:[1993,2012,2017,2018]},Wichita:{debt:[1986]},Newark:{debt:[2021]},Burlington:{tax:r(1999,2001)},Indianapolis:{tax:[2005,2006]},'Manchester-New-Hampshire':{tax:r(2002,2004)},'Salt-Lake-City':{exp:[2024]}};
const START={Louisville:2003,Anchorage:1976};
for(const d in U){const o=U[d],x={debt:new Set(HOLE[d]?.debt),tax:new Set(HOLE[d]?.tax),exp:new Set(HOLE[d]?.exp)};
 for(const k of['debt','tax','exp']){for(const y in o[k])if(+y<(START[d]??0))delete o[k][y];const Y=Object.keys(o[k]).map(Number);for(const y of Y){if(!(o[k][y]>0))x[k].add(y);else if(o[k][y]===o[k][y-1])x[k].add(y)}}
 for(const y in o.prop)if(+y<(START[d]??0))for(const k of['prop','sales','inc'])delete o[k][y];
 o.ret={};for(const k in x){const a=[...x[k]].sort();for(const y of a){delete o[k][y];if(k=='tax')for(const q of['prop','sales','inc'])delete o[q][y]}if(a.length)o.ret[k]=a}
 V[d]=o;if(Object.keys(o.ret).length)console.log(d,JSON.stringify(o.ret));else delete o.ret}
fs.writeFileSync('tools/local/villes.json',JSON.stringify(V));console.log(Object.keys(V).length);
