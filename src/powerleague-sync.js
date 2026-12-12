const HOST='https://www.powerleague.com';
const SOURCE=HOST+'/league?league_id=b76f3b91-e7e4-ba8f-f614-3a6588525b4d&division_id=b76f3b91-e7e4-ba8f-f614-3a65787c734d';
const AGENT='BeerBellyBallersLeagueSync',US='Beer Belly Ballers FC';
const key=m=>[m.date,m.home,m.away].join('|'),norm=s=>s.trim().replace(/\s+/g,' ').toLowerCase();
export function isTuesdayEvening(ms){
 const p=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',weekday:'short',hour:'2-digit',hourCycle:'h23'}).formatToParts(new Date(ms));
 return p.find(x=>x.type==='weekday')?.value==='Tue'&&p.find(x=>x.type==='hour')?.value==='19';
}
export function parseResults(html,teams,today){
 const start=html.search(/<div\b[^>]*class=["'][^"']*\bLeague__Results\b/i);
 if(start<0)throw Error('Results section missing');
 const a=html.indexOf('<table',start),b=html.indexOf('</table>',a);
 if(a<0||b<0||b-a>1500000)throw Error('Unexpected results table');
 const names=new Map(teams.map(n=>[norm(n),n])),results=[],seen=new Map();let day='';
 for(const m of html.slice(a,b).matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)){
  const row=m[1],h=row.match(/<strong>\s*(\d{2})\/(\d{2})\/(\d{4})\s*<\/strong>/i);
  if(h){day=h[3]+'-'+h[2]+'-'+h[1];continue;}
  if(!day||day<='2026-11-30'||day>today)continue;
  const links=[...row.matchAll(/<a\b[^>]*class=["'][^"']*\bteam-link\b[^"']*["'][\s\S]*?<\/a>/gi)].map(x=>x[0].match(/>([^<>]+)<\/a>$/i)?.[1]||'');
  const scores=[...row.matchAll(/<span\b[^>]*class=["'][^"']*\brounded-(?:l|r)-md\b[^"']*["'][^>]*>\s*(\d{1,2})\s*<\/span>/gi)];
  if(links.length!==2||scores.length!==2)throw Error('Unexpected score row on '+day);
  const home=names.get(norm(links[0])),away=names.get(norm(links[1]));
  if(!home||!away||home===away)throw Error('Unknown team');
  const item={date:day,home,away,score:scores.map(x=>Number(x[1]))},k=key(item),prev=seen.get(k);
  if(prev&&prev.join(',')!==item.score.join(','))throw Error('Conflicting results');
  if(!prev){seen.set(k,item.score);results.push(item);}
 }return results;
}
export function applyResults(data,rows,fixtures,checkedAt){
 const next=JSON.parse(JSON.stringify(data));next.league??={extraFixtures:[],scores:{}};
 const known=new Set([...fixtures,...next.league.extraFixtures].map(key));let changes=0,unmatched=0;
 for(const row of rows){
  if(row.home===US||row.away===US)continue;
  const k=key(row);if(!known.has(k)){unmatched++;continue;}
  const old=next.league.scores[k];
  if(!old||old[0]!==row.score[0]||old[1]!==row.score[1]){next.league.scores[k]=row.score;changes++;}
 }
 next.leagueSync={checkedAt,changes,unmatched};return {next,changes,unmatched};
}
export function robotsAllows(body,path){
 let agents=[],hasRules=false;
 for(const raw of body.split(/\r?\n/)){
  const m=raw.split('#')[0].trim().match(/^([^:]+):\s*(.*)$/);if(!m)continue;
  const field=m[1].toLowerCase(),value=m[2].trim();
  if(field==='user-agent'){if(hasRules){agents=[];hasRules=false;}agents.push(value.toLowerCase());}
  else if(['allow','disallow'].includes(field)){hasRules=true;if(field!=='disallow'||!value||!agents.some(a=>a==='*'||AGENT.toLowerCase().includes(a)))continue;
   const end=value.endsWith('$'),pattern=end?value.slice(0,-1):value;
   const regex='^'+pattern.split('*').map(s=>[...s].map(c=>'\\^$+.?()[]{}|'.includes(c)?'\\'+c:c).join('')).join('.*')+(end?'$':'');
   if(new RegExp(regex).test(path))return false;
  }
 }return true;
}
async function getText(url,maxBytes){
 const stage=url.endsWith('/robots.txt')?'robots.txt':'league page';
 let res;
 try{res=await fetch(url,{redirect:'error',headers:{'User-Agent':AGENT,'Accept':'text/html,text/plain'},signal:AbortSignal.timeout(15000)});}
 catch{throw Error('Unable to retrieve Powerleague '+stage+' (network error, timeout or redirect).');}
 if(!res.ok)throw Error('Powerleague '+stage+' returned HTTP '+res.status+'.');
 if(Number(res.headers.get('Content-Length'))>maxBytes||!res.body)throw Error('Unexpected source size: '+stage);
 const reader=res.body.getReader(),decoder=new TextDecoder();let n=0,body='';
 try{for(;;){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>maxBytes)throw Error('Source too large');body+=decoder.decode(value,{stream:true});}return body+decoder.decode();}
 finally{await reader.cancel().catch(()=>{});}
}
export async function syncLeague(env,fixtures,teams,validate,scheduledTime,manual=false){
 if(!manual&&!isTuesdayEvening(scheduledTime))return;
 if(env.POWERLEAGUE_SYNC_ALLOWED!=='true'){console.log('Powerleague sync inactive: permission not enabled');return;}
 const robots=await getText(HOST+'/robots.txt',128000),url=new URL(SOURCE);
 if(!robotsAllows(robots,url.pathname+url.search))throw Error('Powerleague robots rules disallow league page');
 const html=await getText(SOURCE,3000000),now=new Date(scheduledTime).toISOString();
 const rows=parseResults(html,teams,now.slice(0,10));if(!rows.length)throw Error('No recent scores found; previous data retained');
 for(let attempt=0;attempt<3;attempt++){
  const row=await env.DB.prepare('SELECT version,data FROM club_data WHERE id=1').first();if(!row)throw Error('Club database missing');
  const {next,changes,unmatched}=applyResults(JSON.parse(row.data),rows,fixtures,now);
  if(!validate(next))throw Error('Imported scores failed validation');
  const result=await env.DB.prepare('UPDATE club_data SET data=?,version=version+1 WHERE id=1 AND version=?').bind(JSON.stringify(next),row.version).run();
  if(result.meta.changes===1){console.log('Powerleague sync complete',{changes,unmatched});return {changes,unmatched,checkedAt:now};}
 }throw Error('Concurrent club edits; previous data retained');
}
