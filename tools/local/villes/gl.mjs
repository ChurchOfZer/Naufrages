const B='https://bank.stat.gl/api/v1/en/Greenland/OF/OF40/';const q=async(t,s)=>(await(await fetch(B+t+'.px',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({query:Object.entries(s).map(([code,values])=>({code,selection:{filter:values=='*'?'all':'item',values:values=='*'?['*']:values}})),response:{format:'csv'}})})).text());
const p=async(t,s,re)=>console.log((await q(t,s)).split('\n').filter((l,i)=>!i||re.test(l)).join('\n'));
await p('OFXKOMR',{municipality:['2'],'standard account':['00'],'main account':'*',year:'*'},/8[0-8]-|Total","Total/);
await p('OFXKOMRN',{municipality:['956'],'transaction account':['64','65','66','72','73','77','78','79','80','81','82','58','59','60','61','62'],'purpose account':['0'],'type of grant':['0'],time:'*'},/./);
await p('OFXKOMRN',{municipality:['956'],'transaction account':['0'],'purpose account':['0'],'type of grant':['0','1','2'],time:'*'},/./);
await p('OFXBAL',{account:'*',municipality:['2'],year:'*'},/./);
