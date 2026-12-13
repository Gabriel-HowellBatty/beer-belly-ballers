
const te=new TextEncoder(), b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const dec=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-s.length%4)%4)),c=>c.charCodeAt(0));
const cat=(...a)=>{const b=new Uint8Array(a.reduce((n,x)=>n+x.length,0));let i=0;for(const x of a){b.set(x,i);i+=x.length}return b};
async function hkdf(ikm,salt,info,n){return new Uint8Array(await crypto.subtle.deriveBits({name:'HKDF',hash:'SHA-256',salt,info},await crypto.subtle.importKey('raw',ikm,'HKDF',false,['deriveBits']),n*8))}
export function validSub(s){try{const u=new URL(s.endpoint);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&s.endpoint.length<2048&&(u.hostname==='fcm.googleapis.com'||u.hostname==='updates.push.services.mozilla.com'||u.hostname.endsWith('.push.apple.com')||u.hostname==='web.push.apple.com'||u.hostname.endsWith('.notify.windows.com'))&&dec(s.keys.p256dh).length===65&&dec(s.keys.auth).length===16}catch{return false}}
export async function deliver(s,env,payload){
 let stage="VAPID keys";try{
 const publicKey=String(env.VAPID_PUBLIC_KEY).trim(),pub=dec(publicKey),priv=String(env.VAPID_PRIVATE_KEY).trim();
 if(pub.length!==65||dec(priv).length!==32)throw Error("Invalid key length");
 stage="VAPID import";
 const key=await crypto.subtle.importKey('jwk',{kty:'EC',crv:'P-256',x:b64(pub.slice(1,33)),y:b64(pub.slice(33)),d:priv,ext:true},{name:'ECDSA',namedCurve:'P-256'},false,['sign']);
 stage="VAPID signing";
 const jwt=b64(te.encode(JSON.stringify({typ:'JWT',alg:'ES256'})))+'.'+b64(te.encode(JSON.stringify({aud:new URL(s.endpoint).origin,exp:Math.floor(Date.now()/1000)+3600,sub:'https://github.com/Gabriel-HowellBatty/beer-belly-ballers'})));
 const sig=b64(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},key,te.encode(jwt)));
 stage="ECDH generation";
 const client=dec(s.keys.p256dh),auth=dec(s.keys.auth),pair=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']),server=new Uint8Array(await crypto.subtle.exportKey('raw',pair.publicKey));
 stage="ECDH import";
 const peer=await crypto.subtle.importKey('raw',client,{name:'ECDH',namedCurve:'P-256'},false,[]);
 stage="ECDH derive";
 const shared=new Uint8Array(await crypto.subtle.deriveBits({name:'ECDH',public:peer},pair.privateKey,256));
 stage="HKDF";
 const ikm=await hkdf(shared,auth,cat(te.encode('WebPush: info\0'),client,server),32),salt=crypto.getRandomValues(new Uint8Array(16));
 const cek=await hkdf(ikm,salt,te.encode('Content-Encoding: aes128gcm\0'),16),nonce=await hkdf(ikm,salt,te.encode('Content-Encoding: nonce\0'),12);
 stage="AES encryption";
 const encrypted=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv:nonce},await crypto.subtle.importKey('raw',cek,'AES-GCM',false,['encrypt']),cat(te.encode(JSON.stringify(payload)),new Uint8Array([2]))));
 stage="Push request";
 return await fetch(s.endpoint,{method:'POST',redirect:'manual',headers:{Authorization:'vapid t='+jwt+'.'+sig+', k='+publicKey,'Content-Encoding':'aes128gcm','Content-Type':'application/octet-stream',TTL:'3600'},body:cat(salt,new Uint8Array([0,0,16,0,65]),server,encrypted).buffer});
 }catch(e){const error=new Error('Push failed');error.name=stage+' '+e.name+(stage==='Push request'?' ('+String(e.message||'').replace(/https?:\/\/\S+/g,'[redacted URL]').replace(/[^a-zA-Z0-9 .,:;()_-]/g,'').slice(0,180)+')':'');throw error}
}
