import fs from 'node:fs';import {spawn} from 'node:child_process';import rl from 'node:readline';
const csv=l=>l.replace(/^\uFEFF/,'').slice(1).replace(/"\r?$/,'').split('","');
async function T(t,f){const p=spawn('unzip',['-p',`ca/${t}.zip`,`${t}.csv`]);let h;for await(const l of rl.createInterface({input:p.stdout})){const r=csv(l);if(!h){h=r;continue}const o={};h.forEach((k,i)=>o[k]=r[i]);f(o)}}
const R={};const put=(g,k,y,v)=>{if(v!=='')(((R[g]??={})[k]??={})[y]=+v)};
await Promise.all([
T('10100017',o=>{const k={'Taxes':'ptax','Memorandum items, total expenditures':'pexp','Expense':'pexpense','Liabilities':'pliab','Net financial worth':'pnfw','Debt securities, liabilities':'pbonds','Loans, liabilities':'ploans','Subsidies':'psub','Compensation of employees':'pwage','Interest expense':'pint','Revenue':'prev'}[o['Statement of operations and balance sheet'].replace(/ \[.*/,'')];if(k)put(o.GEO,k+(o['Display value']=='Stocks'?'_s':''),o.REF_DATE,o.VALUE)}),
T('10100147',o=>{if(!/provincial/.test(o['Public sector components']))return;const k={'Taxes':'ctax','Taxes on property':'cprop','Memorandum items, total expenditures':'cexp','Expense':'cexpense','Liabilities':'cliab','Net financial worth':'cnfw','Debt securities, liabilities':'cbonds','Loans, liabilities':'cloans','Subsidies':'csub'}[o['Statement of operations and balance sheet'].replace(/ \[.*/,'')];if(k)put(o.GEO,k+(o['Display value']=='Stocks'?'_s':''),o.REF_DATE,o.VALUE)}),
T('36100222',o=>{if(o.Estimates!='Gross domestic product at market prices')return;const k=/Current/.test(o.Prices)?'gdp':/2017\) dollars/.test(o.Prices)?'gdpr':0;if(k)put(o.GEO,k,o.REF_DATE,o.VALUE)}),
T('17100005',o=>{if(/^Total/.test(o.Gender||o.Sex)&&o['Age group']=='All ages')put(o.GEO,'pop',o.REF_DATE,o.VALUE)}),
T('18100005',o=>{if(o['Products and product groups']=='All-items'&&/2002=100/.test(o.UOM))put(o.GEO,'cpi',o.REF_DATE,o.VALUE)}),
]);
fs.writeFileSync('ca.json',JSON.stringify(R));for(const g of ['Ontario','Nunavut','Alberta'])console.log(g,Object.entries(R[g]).map(([k,v])=>{const y=Object.keys(v);return `${k} ${y[0]}-${y.at(-1)} ${v[y[0]]}→${v[y.at(-1)]}`}).join(' | '));
