import {importPKCS8,SignJWT} from 'jose';
import {siteKv} from './kv';

type ServiceAccount={project_id:string;client_email:string;private_key:string};
let account:ServiceAccount|undefined;
let cached:{token:string;expires:number}|undefined;

/** The service-account key: a JSON secret in production, a file path for local development. Returns null when not configured. */
export async function serviceAccount():Promise<ServiceAccount|null>{
  if(account)return account;
  let raw=process.env.FIREBASE_SERVICE_ACCOUNT;
  if(!raw&&process.env.FIREBASE_SERVICE_ACCOUNT_FILE){
    try{const {readFile}=await import('node:fs/promises');raw=await readFile(process.env.FIREBASE_SERVICE_ACCOUNT_FILE,'utf8')}catch{return null}
  }
  if(!raw)return null;
  try{
    const parsed=JSON.parse(raw) as ServiceAccount;
    if(!parsed.client_email||!parsed.private_key||!parsed.project_id)return null;
    account=parsed;
    return account;
  }catch{return null}
}

/** OAuth access token for Google APIs (Firestore, Identity Toolkit), cached until shortly before it expires. */
export async function accessToken():Promise<string>{
  if(cached&&cached.expires>Date.now()+60_000)return cached.token;
  // A token minted by any recent instance is shared through KV, which saves a new instance a round trip to Google.
  const kv=await siteKv();
  if(kv){
    try{const shared=await kv.get('gtoken','json') as {token:string;expires:number}|null;
      if(shared&&shared.expires>Date.now()+120_000){cached=shared;return shared.token}}catch{/* mint a new one */}
  }
  const sa=await serviceAccount();
  if(!sa)throw new Error('Service account is not configured.');
  const key=await importPKCS8(sa.private_key,'RS256');
  const assertion=await new SignJWT({scope:'https://www.googleapis.com/auth/cloud-platform'})
    .setProtectedHeader({alg:'RS256',typ:'JWT'}).setIssuer(sa.client_email).setSubject(sa.client_email)
    .setAudience('https://oauth2.googleapis.com/token').setIssuedAt().setExpirationTime('1h').sign(key);
  const response=await fetch('https://oauth2.googleapis.com/token',{
    method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},
    body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion}),signal:AbortSignal.timeout(8000)
  });
  if(!response.ok)throw new Error('Google sign-in failed ('+response.status+').');
  const data=await response.json() as {access_token:string;expires_in:number};
  cached={token:data.access_token,expires:Date.now()+data.expires_in*1000};
  if(kv)try{await kv.put('gtoken',JSON.stringify(cached),{expirationTtl:3000})}catch{/* optional */}
  return cached.token;
}
