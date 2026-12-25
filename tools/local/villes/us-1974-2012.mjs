import fs from 'node:fs';import {execFileSync as X} from 'node:child_process';
const rd=(z,f)=>X('unzip',['-p',z,f],{maxBuffer:1<<30}).toString('latin1');
// état au sens du recensement (ordre alphabétique) -> [début du nom, dossier]
const ST='AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'.split(' ');
const W={AL:'BIRMINGHAM',AK:'ANCHORAGE',AR:'LITTLE ROCK',CO:'DENVER',CT:'BRIDGEPORT',DE:'WILMINGTON',FL:'JACKSONVILLE',GA:'ATLANTA',HI:'HONOLULU',ID:'BOISE',IN:'INDIANAPOLIS',IA:'DES MOINES',KS:'WICHITA',KY:'LOUISVILLE',LA:'NEW ORLEANS',ME:'PORTLAND',MD:'BALTIMORE',MA:'BOSTON',MI:'DETROIT',MN:'MINNEAPOLIS',MS:'JACKSON',MO:'KANSAS CITY',MT:'BILLINGS',NE:'OMAHA',NV:'LAS VEGAS',NH:'MANCHESTER',NJ:'NEWARK',NM:'ALBUQUERQUE',NC:'CHARLOTTE',ND:'FARGO',OH:'COLUMBUS',OK:'OKLAHOMA CITY',OR:'PORTLAND',RI:'PROVIDENCE',SC:'CHARLESTON',SD:'SIOUX FALLS',TN:'NASHVILLE',UT:'SALT LAKE CITY',VT:'BURLINGTON',VA:'VIRGINIA BEACH',WA:'SEATTLE',WV:'CHARLESTON',WI:'MILWAUKEE',WY:'CHEYENNE'};
const csv=l=>{const o=[];let c='',q=0;for(const ch of l){if(ch=='"')q^=1;else if(ch==','&&!q){o.push(c);c=''}else c+=ch}o.push(c);return o};
const out={};const[a0,a1]=process.argv.slice(2).map(Number);
for(let y=a0;y<=a1;y++){const t=String(y).slice(2),a=rd('us/indfin.zip',`IndFin${t}a.Txt`).split(/\r?\n/),c=rd('us/indfin.zip',`IndFin${t}c.Txt`).split(/\r?\n/),h=csv(a[0]),hc=csv(c[0]),want={},d={};
for(const l of a.slice(1)){const m=l.match(/^\d+,[^,]*,\d+,"?(\d{9})"?,/);if(!m||!'123'.includes(m[1][2]))continue;const s=ST[+m[1].slice(0,2)-1],w=W[s];if(!w||!l.includes(w))continue;const r=csv(l),nm=r[h.indexOf('Name')].trim();if(!nm.startsWith(w))continue;want[m[1]]=[s,nm,r]}
for(const l of c.slice(1)){const m=l.match(/^\d+,\d+,"?(\d{9})"?,/);if(m&&want[m[1]])d[m[1]]=csv(l)}
for(const id in want){const[s,nm,r]=want[id],g=n=>{const i=h.indexOf(n);if(i<0)throw n;return+r[i]};((out[s]??={})[id+' '+nm]??={})[y]={tax:g('Total Taxes'),prop:g('Property Tax'),sales:g('Tot Sales & Gr Rec Tax'),inc:g('Total Income Taxes'),exp:g('Total Expenditure'),pop:g('Population'),debt:d[id]?+d[id][hc.indexOf('Total Debt Outstanding')]:null}}}
fs.writeFileSync(`usv/a_${a0}.json`,JSON.stringify(out));
