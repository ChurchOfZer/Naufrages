import fs from'node:fs';
const split=l=>{const o=[];let q=0,c='';for(const ch of l){if(ch=='"')q=!q;else if(ch==','&&!q){o.push(c);c=''}else c+=ch}o.push(c);return o};
export const load=()=>{const R={};// iso -> {src:{key:{t,l,name,y:{}}}}
for(const f of['oecd','glo','asap','lac','afr']){const L=fs.readFileSync(f+'.csv','utf8').split('\n');for(let i=1;i<L.length;i++){if(!L[i])continue;const c=split(L[i].replace(/\r$/,''));const iso=c[1].slice(0,3),sec=c[3].split(':')[0],t=c[4].split(':')[0],l=c[5].split(':')[0],v=+c[9];if(c[2].split(':')[0]!='TAX_REV')continue;if(c[9]=='')continue;const g=((R[iso]??={})[f]??={});const k=t+'|'+l;const e=(g[k]??={t,l,tn:c[4].slice(c[4].indexOf(':')+2),n:c[5].slice(c[5].indexOf(':')+2),y:{}});e.y[c[8]]=(e.y[c[8]]??0)||v}}return R};
