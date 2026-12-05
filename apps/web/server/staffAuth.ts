import {createRemoteJWKSet,jwtVerify} from 'jose';
import {serviceAccount} from './google';

const keys=createRemoteJWKSet(new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'));
export type Staff={uid:string;email:string;admin:boolean;editor:boolean};

/** Verifies the signed-in user's Firebase ID token and reads the admin/editor role from its claims. */
export async function verifyStaff(request:Request):Promise<Staff|null>{
  const header=request.headers.get('authorization')??'';
  const token=header.startsWith('Bearer ')?header.slice(7):'';
  const sa=await serviceAccount();
  if(!token||!sa)return null;
  try{
    const {payload}=await jwtVerify(token,keys,{issuer:'https://securetoken.google.com/'+sa.project_id,audience:sa.project_id});
    if(!payload.sub)return null;
    return {uid:payload.sub,email:typeof payload.email==='string'?payload.email:'',admin:payload.admin===true,editor:payload.editor===true};
  }catch{return null}
}
