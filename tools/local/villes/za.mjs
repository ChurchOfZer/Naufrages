import fs from'node:fs';const M='https://municipaldata.treasury.gov.za/api/cubes/';const O={};
const g=async(q,k)=>{for(let i=0;i<3;i++)try{const r=await(await fetch(M+q,{signal:AbortSignal.timeout(40000)})).json();if(r.status=='ok'||r.cells)return O[k]=r;console.log(k,JSON.stringify(r).slice(0,200));return}catch(e){if(i==2)console.log(k,e.message)}};
const D='demarcation.code:"CPT";"TSH";"MAN"';
const q=(c,items)=>`${c}/aggregate?cut=${encodeURIComponent('demarcation.code:"CPT";"TSH";"MAN"|item.code:'+items.map(i=>`"${i}"`).join(';')+'|amount_type.code:"AUDA"|period_length.length:"year"')}&drilldown=${encodeURIComponent('demarcation.code|financial_year_end.year|item.code')}&aggregates=amount.sum&pagesize=3000`;
await Promise.all([g(q('bsheet',['0900','2700','2800','1000','1600']),'bs1'),g(q('financial_position_v2',['0330','0340','0350','0360','0450','0500']),'bs2'),g(q('incexp',['0200','0300','4600','2100','3000','3100']),'ie1'),g(q('incexp_v2',['0200','1800','1900','2400','4400','3100']),'ie2')]);
fs.writeFileSync('za_o.json',JSON.stringify(O));
for(const k in O){const T={};for(const c of O[k].cells){const d=c['demarcation.code']+' '+c['item.code'];(T[d]??={})[c['financial_year_end.year']]=Math.round(c['amount.sum']/1e6)}for(const d of Object.keys(T).sort())console.log(k,d,JSON.stringify(T[d]))}
