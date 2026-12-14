import {validSub,deliver} from './push.js';
import {syncLeague} from './powerleague-sync.js';
const enc = new TextEncoder();
const MAX_BYTES = 750000;
const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: {'Content-Type':'application/json; charset=utf-8', 'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff'}
});
const err = (message, status = 400) => json({error: message}, status);
const hex = b => Array.from(new Uint8Array(b), x => x.toString(16).padStart(2,'0')).join('');
async function sign(secret, message) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), {name:'HMAC',hash:'SHA-256'}, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC',key,enc.encode(message)));
}
function equal(a,b) {
  if(a.length!==b.length) return false;
  let diff=0; for(let i=0;i<a.length;i++) diff|=a.charCodeAt(i)^b.charCodeAt(i); return diff===0;
}
async function issue(secret) {
  const value = `${Math.floor(Date.now()/1000)+8*3600}.${crypto.randomUUID()}`;
  return `${value}.${await sign(secret, 'session:'+value)}`;
}
async function authorised(secret, token) {
  if(!secret || !token || token.length>200) return false;
  const parts=token.split('.'); if(parts.length!==3 || !/^\d+$/.test(parts[0]) || !/^[a-f0-9-]{36}$/.test(parts[1]) || !/^[a-f0-9]{64}$/.test(parts[2]) || Number(parts[0])<=Date.now()/1000) return false;
  return equal(parts[2],await sign(secret,'session:'+parts.slice(0,2).join('.')));
}
const str=(v,n,required=false)=>typeof v==='string'&&v.length<=n&&(!required||v.trim().length>0);
const id=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,80}$/.test(v);
const num=(v,max=99)=>Number.isInteger(v)&&v>=0&&v<=max;
const pintNum=(v,max=99)=>typeof v==='number'&&Number.isInteger(v*2)&&v>=0&&v<=max;
const date=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
const time=v=>typeof v==='string'&&(v===''||/^([01]\d|2[0-3]):[0-5]\d$/.test(v));
const positions=['Goalkeeper','Defender','Midfielder','Winger','Forward','Utility'];
const LEAGUE_TEAMS=["Steau Needarest", "Beer Belly Ballers FC", "Dads United", "Six on the beach", "Fat Back Four", "LMA AFC", "Pigs and Falcons", "Naughty Nine", "Sharmans injuries", "Six offenders"];
const LEAGUE_FIXTURES=[{"date":"2026-12-07","home":"Beer Belly Ballers FC","away":"Six offenders","time":"19:45","pitch":"1"},{"date":"2026-12-07","home":"Steau Needarest","away":"Naughty Nine","time":"19:45","pitch":"3"},{"date":"2026-12-07","home":"LMA AFC","away":"Dads United","time":"19:45","pitch":"2"},{"date":"2026-12-07","home":"Pigs and Falcons","away":"Six on the beach","time":"20:30","pitch":"2"},{"date":"2026-12-07","home":"Fat Back Four","away":"Sharmans injuries","time":"20:30","pitch":"3"},{"date":"2026-12-14","home":"Six on the beach","away":"Beer Belly Ballers FC","time":"19:00","pitch":"2"},{"date":"2026-12-14","home":"Sharmans injuries","away":"LMA AFC","time":"19:00","pitch":"3"},{"date":"2026-12-14","home":"Pigs and Falcons","away":"Fat Back Four","time":"19:00","pitch":"1"},{"date":"2026-12-14","home":"Dads United","away":"Steau Needarest","time":"20:30","pitch":"1"},{"date":"2026-12-14","home":"Six offenders","away":"Naughty Nine","time":"21:15","pitch":"1"},{"date":"2026-12-21","home":"Naughty Nine","away":"Six on the beach","time":"19:45","pitch":"1"},{"date":"2026-12-21","home":"Dads United","away":"Sharmans injuries","time":"19:45","pitch":"2"},{"date":"2026-12-21","home":"Steau Needarest","away":"Six offenders","time":"19:45","pitch":"3"},{"date":"2026-12-21","home":"LMA AFC","away":"Pigs and Falcons","time":"20:30","pitch":"3"},{"date":"2026-12-21","home":"Beer Belly Ballers FC","away":"Fat Back Four","time":"20:30","pitch":"2"},{"date":"2027-01-04","home":"Beer Belly Ballers FC","away":"LMA AFC","time":"19:00","pitch":"1"},{"date":"2027-01-04","home":"Fat Back Four","away":"Naughty Nine","time":"19:00","pitch":"2"},{"date":"2027-01-04","home":"Pigs and Falcons","away":"Dads United","time":"19:00","pitch":"3"},{"date":"2027-01-04","home":"Sharmans injuries","away":"Steau Needarest","time":"19:45","pitch":"3"},{"date":"2027-01-04","home":"Six on the beach","away":"Six offenders","time":"21:15","pitch":"1"}];
function validLeague(l){if(l===undefined)return true;if(!l||typeof l!=='object'||Array.isArray(l)||!Array.isArray(l.extraFixtures)||l.extraFixtures.length>500||!l.scores||typeof l.scores!=='object'||Array.isArray(l.scores))return false;const keys=new Map(),busy=new Set();for(const m of [...LEAGUE_FIXTURES,...l.extraFixtures]){if(!m||!date(m.date)||m.date<='2026-11-30'||!LEAGUE_TEAMS.includes(m.home)||!LEAGUE_TEAMS.includes(m.away)||m.home===m.away||!time(m.time)||!str(m.pitch,10))return false;const key=[m.date,m.home,m.away].join('|');for(const team of [m.home,m.away]){const k=m.date+'|'+team;if(busy.has(k))return false;busy.add(k)}keys.set(key,m)}for(const [k,s] of Object.entries(l.scores)){const m=keys.get(k);if(!m||m.home==='Beer Belly Ballers FC'||m.away==='Beer Belly Ballers FC'||!Array.isArray(s)||s.length!==2||!s.every(x=>num(x)))return false}return true}

const HISTORICAL_CLUB_KEYS=new Set(["2026-11-30|Naughty Nine|Beer Belly Ballers FC","2026-11-23|Steau Needarest|Beer Belly Ballers FC","2026-11-16|Beer Belly Ballers FC|Pigs and Falcons","2026-11-09|Sharmans injuries|Beer Belly Ballers FC","2026-11-02|Beer Belly Ballers FC|Dads United","2026-10-26|LMA AFC|Beer Belly Ballers FC","2026-10-19|Fat Back Four|Beer Belly Ballers FC","2026-10-12|Beer Belly Ballers FC|Six on the beach","2026-10-05|Expected Toulouse 1|Beer Belly Ballers FC","2026-09-28|Beer Belly Ballers FC|Naughty Nine","2026-09-21|Beer Belly Ballers FC|Steau Needarest","2026-09-14|Pigs and Falcons|Beer Belly Ballers FC","2026-09-07|Beer Belly Ballers FC|Short Back and Bosh","2026-08-31|Dads United|Beer Belly Ballers FC"]);
export function validate(d) {
  if(!d||!Array.isArray(d.players)||!Array.isArray(d.matches)||d.players.length>200||d.matches.length>3000) return false;
  const ps=new Set(),ms=new Set(),linkedFixtures=new Set();
  const fixtureKeys=new Set([...LEAGUE_FIXTURES,...(Array.isArray(d.league?.extraFixtures)?d.league.extraFixtures:[])].filter(m=>m&&(m.home==='Beer Belly Ballers FC'||m.away==='Beer Belly Ballers FC')).map(m=>[m.date,m.home,m.away].join('|')));
  for(const p of d.players) {
    if(!p||!id(p.id)||ps.has(p.id)||!str(p.name,60,true)||!(p.number===null||num(p.number))||!positions.includes(p.position))return false;
    if(p.startingStats!==undefined){const t=p.startingStats;if(!t||typeof t!=='object'||Array.isArray(t)||!['apps','goals','assists','potm'].every(k=>num(t[k],1000000))||t.potm>t.apps||!num(t.mpotm===undefined?0:t.mpotm,1000000)||(t.mpotm??0)>t.apps||!num(t.cleanSheets??0,1000000)||(t.cleanSheets??0)>t.apps||!pintNum(t.pints===undefined?0:t.pints,1000000))return false;}
    ps.add(p.id);
  }
  for(const m of d.matches) {
    if(!m||!id(m.id)||ms.has(m.id)||!str(m.opponent,100,true)||!date(m.date)||!time(m.time)||!str(m.venue,100)||!['fixture','played'].includes(m.status)||!num(m.gf)||!num(m.ga)||!Array.isArray(m.stats)||m.stats.length>ps.size||!(m.notes===undefined||str(m.notes,1000)))return false;
    if(m.leagueFixtureKey!==undefined){if((!fixtureKeys.has(m.leagueFixtureKey)&&!HISTORICAL_CLUB_KEYS.has(m.leagueFixtureKey))||linkedFixtures.has(m.leagueFixtureKey))return false;linkedFixtures.add(m.leagueFixtureKey);}
    if(m.historicalScoreOverride!==undefined&&(m.historicalScoreOverride!==true||m.status!=='played'||!HISTORICAL_CLUB_KEYS.has(m.leagueFixtureKey)))return false;
    if(m.teamSheet!==undefined){
      const t=m.teamSheet, formations=['2-2-1','2-1-2','1-3-1','3-1-1','1-2-2','2-3','3-2'];
      if(!t||typeof t!=='object'||!formations.includes(t.formation)||!Array.isArray(t.starters)||t.starters.length!==6||!Array.isArray(t.bench)||t.bench.length>ps.size)return false;
      const selected=[...t.starters.filter(x=>x!==null),...t.bench];
      if(selected.some(x=>!ps.has(x))||new Set(selected).size!==selected.length)return false;
      if(t.captain!=null&&(typeof t.captain!=='string'||!t.starters.includes(t.captain)))return false;
    }
    ms.add(m.id); const seen=new Set(); let goals=0,assists=0,potm=0,mpotm=0;
    for(const s of m.stats) {
      if(!s||!ps.has(s.id)||seen.has(s.id)||!num(s.goals)||!num(s.assists)||typeof s.potm!=='boolean'||(s.mpotm!==undefined&&typeof s.mpotm!=='boolean')||(s.cleanSheet!==undefined&&typeof s.cleanSheet!=='boolean')||(s.cleanSheet===true&&m.ga!==0)||!pintNum(s.pints===undefined?0:s.pints))return false;
      seen.add(s.id);goals+=s.goals;assists+=s.assists;potm+=Number(s.potm);mpotm+=Number(s.mpotm??false);
    }
    if(goals>m.gf||assists>m.gf||potm>1||mpotm>1||(m.status==='fixture'&&(m.gf!==0||m.ga!==0||m.stats.length)))return false;
  }
  return validLeague(d.league);
}

async function kickoffReminders(env, now) {
  if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY) return;
  if (now >= Date.parse('2026-12-14T18:05:00Z') && now < Date.parse('2026-12-14T18:15:00Z')) {
    await env.DB.prepare('CREATE TABLE IF NOT EXISTS push_history (id TEXT PRIMARY KEY, title TEXT NOT NULL, body TEXT NOT NULL, created_at TEXT NOT NULL)').run();
    await env.DB.prepare('CREATE TABLE IF NOT EXISTS push_subscriptions (endpoint TEXT PRIMARY KEY, subscription TEXT NOT NULL)').run();
    const title='Automated notification test';
    const body='Beer Belly Ballers: testing the automatic match reminder system. No action needed.';
    const claim=await env.DB.prepare('INSERT OR IGNORE INTO push_history(id,title,body,created_at) VALUES(?,?,?,?)').bind('test:2026-12-14T18:05Z',title,body,new Date(now).toISOString()).run();
    if(claim.meta.changes){
      const {results}=await env.DB.prepare('SELECT endpoint,subscription FROM push_subscriptions LIMIT 40').all();
      for(const sub of results) try {await deliver(JSON.parse(sub.subscription),env,{title,body});} catch(e){console.warn('Test push failed',e.name);}
    }
  }

  const row = await env.DB.prepare('SELECT data FROM club_data WHERE id=1').first();
  if (!row) return;
  const data = JSON.parse(row.data);
  const fmt = new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  const parts = t => Object.fromEntries(fmt.formatToParts(t).map(p=>[p.type,p.value]));
  const local = parts(now + 30*60000);
  const date = local.year+'-'+local.month+'-'+local.day;
  const time = local.hour+':'+local.minute;
  const team = 'Beer Belly Ballers FC';
  const matches = data.matches || [];
  const fixtures = [...LEAGUE_FIXTURES,...(data.league?.extraFixtures||[])].filter(f=>f.home===team||f.away===team).map(f=>{
    const key=[f.date,f.home,f.away].join('|');
    const m=matches.find(m=>m.leagueFixtureKey===key);
    return m ? {...m, key} : {date:f.date,time:f.time,opponent:f.home===team?f.away:f.home,status:'fixture',key};
  });
  for(const m of matches) if(!m.leagueFixtureKey && !fixtures.some(f=>f.date===m.date && f.opponent.toLowerCase()===m.opponent.toLowerCase())) fixtures.push({...m,key:m.id});
  for(const f of fixtures){
    if(f.status!=='fixture'||f.date!==date||f.time!==time) continue;
    if(matches.some(m=>m.status==='played'&&m.date===f.date&&m.opponent.toLowerCase()===f.opponent.toLowerCase())) continue;
    await env.DB.prepare('CREATE TABLE IF NOT EXISTS push_history (id TEXT PRIMARY KEY, title TEXT NOT NULL, body TEXT NOT NULL, created_at TEXT NOT NULL)').run();
    await env.DB.prepare('CREATE TABLE IF NOT EXISTS push_subscriptions (endpoint TEXT PRIMARY KEY, subscription TEXT NOT NULL)').run();
    const title='Kick-off in 30 minutes ⚽';
    const body='Beer Belly Ballers vs '+f.opponent+' at '+f.time+'. Get your boots on!';
    const claim=await env.DB.prepare('INSERT OR IGNORE INTO push_history(id,title,body,created_at) VALUES(?,?,?,?)').bind('kickoff:'+f.date+':'+f.time+':'+f.opponent.toLowerCase(),title,body,new Date(now).toISOString()).run();
    if(!claim.meta.changes) continue;
    const {results}=await env.DB.prepare('SELECT endpoint,subscription FROM push_subscriptions LIMIT 40').all();
    for(const sub of results) try {
      const response=await deliver(JSON.parse(sub.subscription),env,{title,body});
      if([404,410].includes(response.status)) await env.DB.prepare('DELETE FROM push_subscriptions WHERE endpoint=?').bind(sub.endpoint).run();
      else if(!response.ok) console.warn('Kickoff push failed',response.status);
    } catch(e){console.warn('Kickoff push failed',e.name);}
  }
}

export default {async scheduled(controller,env) { if(controller.cron==='* * * * *') await kickoffReminders(env,controller.scheduledTime); else await syncLeague(env,LEAGUE_FIXTURES,LEAGUE_TEAMS,validate,controller.scheduledTime); },async fetch(request,env) {
  const url=new URL(request.url);
  if(!url.pathname.startsWith('/api/')) {
    const response=await env.ASSETS.fetch(request);
    const headers=new Headers(response.headers);
    if (['/','/index.html','/sw.js','/pwa.js','/manifest.webmanifest'].includes(url.pathname)) headers.set('Cache-Control','no-store, max-age=0, must-revalidate');
    headers.set('X-Content-Type-Options','nosniff');headers.set('Referrer-Policy','no-referrer');headers.set('X-Frame-Options','DENY');
    return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
  }
  try {
    const token=request.headers.get('Authorization')?.replace(/^Bearer /,'')||'';

    if(url.pathname.startsWith('/api/push/')){
      if(url.pathname==='/api/push/history'&&request.method==='GET'){
        await env.DB.prepare('CREATE TABLE IF NOT EXISTS push_history (id TEXT PRIMARY KEY, title TEXT NOT NULL, body TEXT NOT NULL, created_at TEXT NOT NULL)').run();
        const {results}=await env.DB.prepare('SELECT id,title,body,created_at FROM push_history ORDER BY created_at DESC LIMIT 100').all();return json({items:results});
      }
      if(!env.VAPID_PUBLIC_KEY||!env.VAPID_PRIVATE_KEY)return err('Push keys not configured.',503);
      const action=url.pathname.slice(10);
      if(action==='key'&&request.method==='GET')return json({key:env.VAPID_PUBLIC_KEY});
      if(request.method!=='POST')return err('Method not allowed.',405);
      const raw=await request.text();if(raw.length>8192)return err('Request too large.',413);
      let body;try{body=JSON.parse(raw)}catch{return err('Invalid request.')}
      if(action==='send'&&!await authorised(env.ADMIN_PASSWORD,token))return err('Sign in first.',401);
      await env.DB.prepare('CREATE TABLE IF NOT EXISTS push_subscriptions (endpoint TEXT PRIMARY KEY, subscription TEXT NOT NULL)').run();
      if(action==='subscribe'||action==='unsubscribe'){
        if(!validSub(body))return err('Invalid or unsupported subscription.');
        if(action==='subscribe')await env.DB.prepare('INSERT INTO push_subscriptions(endpoint,subscription) VALUES(?,?) ON CONFLICT(endpoint) DO UPDATE SET subscription=excluded.subscription').bind(body.endpoint,JSON.stringify(body)).run();
        else await env.DB.prepare('DELETE FROM push_subscriptions WHERE endpoint=? AND subscription=?').bind(body.endpoint,JSON.stringify(body)).run();
        return json({ok:true});
      }
      if(action==='send'){
        if(!str(body.title,80,true)||!str(body.body,240,true))return err('Enter a title and message.');
        await env.DB.prepare('CREATE TABLE IF NOT EXISTS push_history (id TEXT PRIMARY KEY, title TEXT NOT NULL, body TEXT NOT NULL, created_at TEXT NOT NULL)').run();
        await env.DB.prepare('INSERT INTO push_history(id,title,body,created_at) VALUES(?,?,?,?)').bind(crypto.randomUUID(),body.title,body.body,new Date().toISOString()).run();
        const {results}=await env.DB.prepare('SELECT endpoint,subscription FROM push_subscriptions LIMIT 40').all();
        let sent=0,failed=0;const errors=[];
        for(const row of results){try{const response=await deliver(JSON.parse(row.subscription),env,{title:body.title,body:body.body});if(response.ok)sent++;else{failed++;const detail=await response.text();let reason="";try{reason=JSON.parse(detail).reason||""}catch{}errors.push("HTTP "+response.status+( /^[A-Za-z0-9_ -]{1,80}$/.test(reason)?" "+reason:""));if([404,410].includes(response.status))await env.DB.prepare('DELETE FROM push_subscriptions WHERE endpoint=?').bind(row.endpoint).run()}}catch(e){failed++;errors.push("Delivery exception: "+(e.name||"Error"));}}
        return json({sent,failed,errors});
      }
      return err('Not found.',404);
    }
    const awardMatch=url.pathname.match(/^\/api\/award-photo\/([A-Za-z0-9_-]{1,80})\/(potm|mpotm)$/);
    if(awardMatch){
      const [,matchId,kind]=awardMatch;
      if(request.method==='GET'){
        const row=await env.DB.prepare('SELECT image FROM award_photos WHERE match_id=? AND kind=?').bind(matchId,kind).first();
        if(!row)return err('Photo not found.',404);
        return new Response(Uint8Array.from(atob(row.image),c=>c.charCodeAt(0)),{headers:{'Content-Type':'image/jpeg','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
      }
      if(!['PUT','DELETE'].includes(request.method))return err('Method not allowed.',405);
      if(!await authorised(env.ADMIN_PASSWORD,token))return err('Session expired or invalid. Sign in again.',401);
      if(request.method==='DELETE'){
        await env.DB.prepare('DELETE FROM award_photos WHERE match_id=? AND kind=?').bind(matchId,kind).run();
        return json({ok:true});
      }
      if(Number(request.headers.get('Content-Length'))>161000||!request.body)return err('Missing photo or photo too large.',413);
      const reader=request.body.getReader();let n=0,chunks=[];
      for(;;){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>161000){await reader.cancel();return err('Photo too large.',413)}chunks.push(value)}
      const raw=new Uint8Array(n);let offset=0;for(const c of chunks){raw.set(c,offset);offset+=c.length}
      let body;try{body=JSON.parse(new TextDecoder().decode(raw))}catch{return err('Invalid photo.');}
      if(!id(body?.playerId)||typeof body.image!=='string'||body.image.length>160000||!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(body.image))return err('Invalid JPEG photo or player.');
      const image=body.image.slice(23);let bytes;try{bytes=atob(image)}catch{return err('Invalid image encoding.');}
      if(bytes.length<4||bytes.charCodeAt(0)!==255||bytes.charCodeAt(1)!==216||bytes.charCodeAt(2)!==255||bytes.charCodeAt(bytes.length-2)!==255||bytes.charCodeAt(bytes.length-1)!==217)return err('Invalid JPEG photo.');
      const revision=crypto.randomUUID();
      const result=await env.DB.prepare(`INSERT INTO award_photos(match_id,kind,player_id,image,revision)
        SELECT ?,?,?,?,? WHERE EXISTS(SELECT 1 FROM club_data c,json_each(c.data,'$.matches') m,json_each(m.value,'$.stats') s WHERE c.id=1 AND json_extract(m.value,'$.id')=? AND json_extract(m.value,'$.status')='played' AND json_extract(s.value,'$.id')=? AND json_extract(s.value,?)=1)
        ON CONFLICT(match_id,kind) DO UPDATE SET player_id=excluded.player_id,image=excluded.image,revision=excluded.revision`).bind(matchId,kind,body.playerId,image,revision,matchId,body.playerId,'$.'+kind).run();
      if(result.meta.changes!==1)return err('This award winner has changed or has not been saved. Reload and try again.',409);
      return json({revision});
    }
    const photoMatch=url.pathname.match(/^\/api\/player-photo\/([A-Za-z0-9_-]{1,80})$/);
    if(photoMatch){
      const playerId=photoMatch[1];
      if(request.method==='GET'){
        const row=await env.DB.prepare('SELECT image FROM player_photos WHERE player_id=?').bind(playerId).first();
        if(!row)return err('Photo not found.',404);
        const bytes=Uint8Array.from(atob(row.image),c=>c.charCodeAt(0));
        return new Response(bytes,{headers:{'Content-Type':'image/jpeg','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'}});
      }
      if(!['PUT','DELETE'].includes(request.method))return err('Method not allowed.',405);
      if(!await authorised(env.ADMIN_PASSWORD,token))return err('Session expired or invalid. Sign in again.',401);
      if(request.method==='DELETE'){
        await env.DB.prepare('DELETE FROM player_photos WHERE player_id=?').bind(playerId).run();
        return json({ok:true});
      }
      if(Number(request.headers.get('Content-Length'))>161000)return err('Photo too large.',413);
      // Bound the body even if Content-Length is missing or incorrect.
      if(!request.body)return err('Missing photo.');
      const reader=request.body.getReader();let n=0,chunks=[];
      for(;;){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>161000){await reader.cancel();return err('Photo too large.',413)}chunks.push(value)}
      const raw=new Uint8Array(n);let offset=0;for(const c of chunks){raw.set(c,offset);offset+=c.length}
      let body;try{body=JSON.parse(new TextDecoder().decode(raw))}catch{return err('Invalid photo.');}
      if(typeof body?.image!=='string'||body.image.length>160000||!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(body.image))return err('Invalid JPEG photo.');
      const image=body.image.slice(23);let bytes;try{bytes=atob(image)}catch{return err('Invalid image encoding.');}
      if(bytes.length<4||bytes.charCodeAt(0)!==255||bytes.charCodeAt(1)!==216||bytes.charCodeAt(2)!==255||bytes.charCodeAt(bytes.length-2)!==255||bytes.charCodeAt(bytes.length-1)!==217)return err('Invalid JPEG photo.');
      const revision=crypto.randomUUID();
      const result=await env.DB.prepare(`INSERT INTO player_photos(player_id,image,revision)
        SELECT ?,?,? WHERE EXISTS(SELECT 1 FROM club_data c,json_each(c.data,'$.players') p WHERE c.id=1 AND json_extract(p.value,'$.id')=?)
        ON CONFLICT(player_id) DO UPDATE SET image=excluded.image,revision=excluded.revision`).bind(playerId,image,revision,playerId).run();
      if(result.meta.changes!==1)return err('Player not found. Reload the squad.',404);
      return json({revision});
    }
    if(url.pathname==='/api/login'&&request.method==='POST') {
      if(!env.ADMIN_PASSWORD) return err('Administrator password is not configured.',503);
      if(token.length>512||!equal(await sign(env.ADMIN_PASSWORD,'login:'+token),await sign(env.ADMIN_PASSWORD,'login:'+env.ADMIN_PASSWORD)))return err('Incorrect password.',401);
      return json({token:await issue(env.ADMIN_PASSWORD)});
    }
    if(url.pathname==='/api/league-sync'&&request.method==='POST') {
      if(!await authorised(env.ADMIN_PASSWORD,token))return err('Session expired or invalid. Sign in again.',401);
      if(env.POWERLEAGUE_SYNC_ALLOWED!=='true')return err('Powerleague synchronisation is not enabled. Manual league result editing is still available.',403);
      try {
        const result=await syncLeague(env,LEAGUE_FIXTURES,LEAGUE_TEAMS,validate,Date.now(),true);
        return json(result);
      }catch(e){console.error('Manual league sync failed',e);const message=String(e?.message||'');
        const safe=/^(?:Unable to retrieve Powerleague (?:robots\.txt|league page) \(network error, timeout or redirect\)\.|Powerleague (?:robots\.txt|league page) returned HTTP \d{3}\.|Powerleague robots rules disallow league page|Results section missing|Unexpected results table|Unexpected score row on \d{4}-\d{2}-\d{2}|Unknown team|Conflicting results|Unexpected source size: (?:robots\.txt|league page)|Source too large|No recent scores found; previous data retained|Club database missing|Imported scores failed validation|Concurrent club edits; previous data retained)$/;
        return err((safe.test(message)?message:'Unexpected server or database error.')+' Existing scores retained.',502);}
    }
    if(url.pathname==='/api/data'&&request.method==='GET') {
      const row=await env.DB.prepare('SELECT version,data FROM club_data WHERE id=1').first();
      if(!row)return err('Database not initialised. Run the SQL setup.',503);
      const {results:photos}=await env.DB.prepare('SELECT player_id,revision FROM player_photos').all();
      const {results:awardPhotos}=await env.DB.prepare('SELECT match_id,kind,player_id,revision FROM award_photos').all();
      return json({version:row.version,data:JSON.parse(row.data),photos,awardPhotos});
    }
    if(url.pathname==='/api/data'&&request.method==='PUT') {
      if(!await authorised(env.ADMIN_PASSWORD,token))return err('Session expired or invalid. Sign out and sign in again.',401);
      if(Number(request.headers.get('Content-Length'))>MAX_BYTES)return err('Backup is too large.',413);
      const raw=await request.text(); if(enc.encode(raw).length>MAX_BYTES)return err('Backup is too large.',413);
      let body;try{body=JSON.parse(raw)}catch{return err('Invalid JSON.');}
      if(!body||!Number.isSafeInteger(body.version)||body.version<0||!validate(body.data))return err('Invalid club data. Check the statistics and match details.');
      const result=await env.DB.prepare('UPDATE club_data SET data=?,version=version+1 WHERE id=1 AND version=?').bind(JSON.stringify(body.data),body.version).run();
      if(result.meta.changes!==1)return err('Someone changed the data. Reload the page and try again.',409);
      return json({version:body.version+1});
    }
    return err('Not found.',404);
  }catch(e){console.error('Club API error',e);return err('Server error. Check the database setup and try again.',500);}
}};
