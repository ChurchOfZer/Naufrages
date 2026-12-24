import fs from 'node:fs';import {execFileSync as X} from 'node:child_process';
const rd=(z,f)=>X('unzip',['-p',z,f],{maxBuffer:1<<30}).toString('latin1'),names=z=>X('unzip',['-Z1',z]).toString().split(/\r?\n/);
const y=+process.argv[2],z=`us/u${y}.zip`,n=names(z),f=re=>n.find(x=>re.test(x));
const CIT={33:{'NEW YORK CITY':'New-York'},'05':{'LOS ANGELES CITY':'Los-Angeles','SAN DIEGO CITY':'San-Diego'},14:{'CHICAGO CITY':'Chicago'},44:{'HOUSTON CITY':'Houston','SAN ANTONIO CITY':'San-Antonio','DALLAS CITY':'Dallas','FORT WORTH CITY':'Fort-Worth','FT WORTH CITY':'Fort-Worth'},'03':{'PHOENIX CITY':'Phoenix'},39:{'PHILADELPHIA CITY':'Philadelphie'}};
const pid=y>=2017,L=pid?12:14;const want={},nm={};const F=(a=>Object.fromEntries('AL01 AK02 AZ04 AR05 CA06 CO08 CT09 DE10 DC11 FL12 GA13 HI15 ID16 IL17 IN18 IA19 KS20 KY21 LA22 ME23 MD24 MA25 MI26 MN27 MS28 MO29 MT30 NE31 NV32 NH33 NJ34 NM35 NY36 NC37 ND38 OH39 OK40 OR41 PA42 RI44 SC45 SD46 TN47 TX48 UT49 VT50 VA51 WA53 WV54 WI55 WY56'.split(' ').map((x,i)=>[x.slice(2),String(i+1).padStart(2,'0')])))();
for(const l of rd(z,f(/Fin_[PG]ID/i)).split(/\r?\n/)){const id=l.slice(0,L),name=l.slice(L,L+64).trim(),st=pid?F[l.slice(0,2)]:l.slice(0,2);const k=l[2]=='2'?(CIT[st]?.[name]||(st=='09'?'DC':0)):l[2]=='0'?'S'+st:0;if(k){want[id]=k;nm[k]=name}}
const T={};for(const l of rd(z,f(/FinEst/i)).split(/\r?\n/)){const k=want[l.slice(0,L)];if(!k)continue;const c=l.slice(L,L+3).trim(),v=+l.slice(L+3,L+15);((T[k]??={})[c]=(T[k][c]||0)+v)}
const agg=(c)=>{const s=re=>Object.entries(c).filter(([k])=>re.test(k)).reduce((a,[,v])=>a+v,0);return{tax:s(/^T\d\d/),prop:s(/^T01/),sales:s(/^T(09|1\d)/),inc:s(/^T4[01]/),exp:s(/^([EFGIJKLMNOPQRS]\d\d|X1[12]|Y0[56])$/),wage:s(/^Z00/),debt:s(/^(44T|49U|64V)$/),int:s(/^I\d\d/),igr:s(/^[BCD]\d\d/)}};
const o={};for(const k in T)o[k]=agg(T[k]);
const tp={};for(const l of rd(z,f(/statetype/i)).split(/\r?\n/)){const m=l.match(/^(\d\d)(\d) (\S{3})\s+(-?\d+)/);if(!m)continue;((tp[m[1]+m[2]]??={})[m[3]]=+m[4])}
const st={};for(const k in tp)st[k]=agg(tp[k]);
fs.writeFileSync(`us_${y}.json`,JSON.stringify({o,st}));
console.log(y,Object.keys(o).length,Object.keys(st).length,JSON.stringify(o.S05),JSON.stringify(o.Chicago),'US',JSON.stringify(st['001']));
