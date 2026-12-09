// Firebase ID-token exchange foundation. No service-account keys or role claims.
const jwksUrl='https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
const assert=(ok,msg)=>{if(!ok)throw new Error(msg)};
export function firebaseReady(env){return env.FIREBASE_AUTH_ENABLED==='true'&&typeof env.FIREBASE_PROJECT_ID==='string'&&/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(env.FIREBASE_PROJECT_ID)&&env.FIREBASE_PROJECT_ID!=='cinesasta-bf447'&&typeof env.FIREBASE_WEB_API_KEY==='string'&&/^[A-Za-z0-9_-]{20,100}$/.test(env.FIREBASE_WEB_API_KEY)}
const decode=s=>{assert(/^[A-Za-z0-9_-]+$/.test(s),'Invalid token encoding');return Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')+'='.repeat((4-s.length%4)%4)),c=>c.charCodeAt(0))};
const json=s=>JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(decode(s)));
export async function verifyFirebaseIdentity(token,env,fetcher=fetch,at=Math.floor(Date.now()/1000)){
 assert(firebaseReady(env),'Firebase disabled');assert(typeof token==='string'&&token.length<=7000,'Invalid token');const parts=token.split('.');assert(parts.length===3,'Invalid token');const h=json(parts[0]),p=json(parts[1]);
 assert(h.alg==='RS256'&&typeof h.kid==='string'&&h.kid.length<=128&&!h.crit,'Invalid token header');
 const project=env.FIREBASE_PROJECT_ID;assert(p.aud===project&&p.iss==='https://securetoken.google.com/'+project,'Wrong Firebase project');
 assert(typeof p.sub==='string'&&p.sub.length>0&&p.sub.length<=128&&!/[\x00-\x1f\x7f]/.test(p.sub),'Invalid UID');
 assert([p.exp,p.iat,p.auth_time].every(Number.isSafeInteger)&&p.exp>at&&p.iat<=at&&p.auth_time<=p.iat&&p.auth_time>0&&at-p.auth_time<=300,'Fresh Firebase login required');
 assert(p.email_verified===true&&typeof p.email==='string'&&p.email.length<=254&&p.email.includes('@')&&p.firebase&&['password','google.com'].includes(p.firebase.sign_in_provider)&&!p.firebase.tenant,'Verified email login required');
 const r=await fetcher(jwksUrl,{redirect:'error',signal:AbortSignal.timeout(5000)});assert(r.ok,'Signing keys unavailable');const keys=(await r.json()).keys;assert(Array.isArray(keys),'Invalid key response');const candidates=keys.filter(k=>k.kid===h.kid&&k.kty==='RSA'&&(!k.alg||k.alg==='RS256')&&(!k.use||k.use==='sig'));assert(candidates.length===1,'Unknown signing key');
 const key=await crypto.subtle.importKey('jwk',candidates[0],{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);assert(await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,decode(parts[2]),new TextEncoder().encode(parts[0]+'.'+parts[1])),'Invalid signature');
 const lookup=await fetcher('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key='+encodeURIComponent(env.FIREBASE_WEB_API_KEY),{method:'POST',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:token}),signal:AbortSignal.timeout(5000)});assert(lookup.ok,'Firebase account unavailable');const users=(await lookup.json()).users;assert(Array.isArray(users)&&users.length===1,'Invalid account response');const u=users[0];assert(u.localId===p.sub&&u.email===p.email&&u.emailVerified===true&&u.disabled!==true,'Account unavailable');assert(typeof u.validSince==='string'&&/^\d+$/.test(u.validSince)&&Number.isSafeInteger(Number(u.validSince))&&p.auth_time>=Number(u.validSince),'Token revoked or validity unavailable');
 return {project,uid:p.sub,expiresAt:p.exp};
}
// Mapping is deliberately independent of email and custom claims. A caller must
// already have authenticated the local owner and rechecked their current password.
export function linkFirebaseOwner(owners,username,identity){const u=owners.find(x=>x.username===username);assert(u,'Owner missing');assert(!owners.some(x=>x!==u&&x.firebase?.project===identity.project&&x.firebase?.uid===identity.uid),'Firebase identity already linked');assert(!u.firebase||(u.firebase.project===identity.project&&u.firebase.uid===identity.uid),'Unlink existing identity first');u.firebase={project:identity.project,uid:identity.uid};return u}
export function findFirebaseOwner(owners,identity){return owners.find(x=>x.firebase?.project===identity.project&&x.firebase?.uid===identity.uid)||null}
