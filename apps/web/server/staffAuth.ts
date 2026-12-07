import {createRemoteJWKSet,jwtVerify} from 'jose';
import {serviceAccount} from './google';
import {getDoc} from './firestore';

const keys=createRemoteJWKSet(new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'));
/** Cache successful role checks briefly. A failed check must not authorize a session. */
const changes=new Map<string,{at:number;checked:number}>();
async function changedAt(uid:string){
  const hit=changes.get(uid);
  if(hit&&Date.now()-hit.checked<5_000)return hit.at;
  const doc=await getDoc('staffAccess/'+uid);
  const at=doc===null?0:Date.parse(String(doc.changedAt))/1000;
  if(!Number.isFinite(at))throw new Error('Invalid staff access timestamp.');
  changes.set(uid,{at,checked:Date.now()});
  return at;
}
/** Called by this instance right after a role change so it never serves the old answer. */
export const forgetChange=(uid:string)=>{changes.delete(uid)};
export type Staff={uid:string;email:string;admin:boolean;editor:boolean;hr:boolean};

/** Verifies the signed-in user's Firebase ID token and reads the admin/editor role from its claims. */
export async function verifyStaff(request:Request):Promise<Staff|null>{
  // Local development only: a shared dev token stands in for a sign-in. Never honoured in production builds.
  if(process.env.NODE_ENV!=='production'&&process.env.ADMIN_DEV_TOKEN&&request.headers.get('x-dev-admin')===process.env.ADMIN_DEV_TOKEN)return {uid:'dev-admin',email:'dev@localhost',admin:true,editor:false,hr:false};
  const header=request.headers.get('authorization')??'';
  const token=header.startsWith('Bearer ')?header.slice(7):'';
  const sa=await serviceAccount();
  if(!token||!sa)return null;
  try{
    const {payload}=await jwtVerify(token,keys,{issuer:'https://securetoken.google.com/'+sa.project_id,audience:sa.project_id});
    if(!payload.sub||typeof payload.iat!=='number')return null;
    if(await changedAt(payload.sub)>payload.iat)return null;
    return {uid:payload.sub,email:typeof payload.email==='string'?payload.email:'',admin:payload.admin===true,editor:payload.editor===true,hr:payload.hr===true};
  }catch{return null}
}
