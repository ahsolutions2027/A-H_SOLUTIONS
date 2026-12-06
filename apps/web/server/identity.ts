/** Staff accounts through the Firebase Identity Toolkit admin API (service account). Free on the Spark plan. */
import {accessToken,serviceAccount} from './google';

export type StaffRole='admin'|'editor'|'hr';
export type StaffMember={uid:string;email:string;role:StaffRole|null;disabled:boolean;lastLoginAt:string|null;createdAt:string|null};
type RawUser={localId:string;email?:string;disabled?:boolean;customAttributes?:string;lastLoginAt?:string;createdAt?:string};

async function api<T>(path:string,body?:unknown):Promise<T>{
  const sa=await serviceAccount();
  if(!sa)throw new Error('Service account is not configured.');
  const response=await fetch('https://identitytoolkit.googleapis.com/v1/projects/'+sa.project_id+path,{
    method:body===undefined?'GET':'POST',headers:{Authorization:'Bearer '+await accessToken(),'Content-Type':'application/json'},
    ...(body===undefined?{}:{body:JSON.stringify(body)}),signal:AbortSignal.timeout(10000)});
  const data=await response.json().catch(()=>({})) as T&{error?:{message?:string}};
  if(!response.ok)throw new Error(data.error?.message??'Identity Toolkit '+response.status);
  return data;
}
const roleOf=(user:RawUser):StaffRole|null=>{
  try{const claims=JSON.parse(user.customAttributes??'{}') as {admin?:boolean;editor?:boolean;hr?:boolean};return claims.admin===true?'admin':claims.editor===true?'editor':claims.hr===true?'hr':null}catch{return null}
};
const iso=(ms?:string)=>ms&&Number(ms)>0?new Date(Number(ms)).toISOString():null;
const member=(user:RawUser):StaffMember=>({uid:user.localId,email:user.email??'',role:roleOf(user),disabled:user.disabled===true,lastLoginAt:iso(user.lastLoginAt),createdAt:iso(user.createdAt)});

/** Everyone who can sign in to the studio. Accounts without a role are not staff and are left out. */
export async function listStaff():Promise<StaffMember[]>{
  const out:StaffMember[]=[];let token='';
  do{
    const page=await api<{users?:RawUser[];nextPageToken?:string}>('/accounts:batchGet?maxResults=200'+(token?'&nextPageToken='+encodeURIComponent(token):''));
    for(const user of page.users??[]){const m=member(user);if(m.role)out.push(m)}
    token=page.nextPageToken??'';
  }while(token);
  return out.sort((a,b)=>(a.role===b.role?0:a.role==='admin'?-1:1)||a.email.localeCompare(b.email));
}
export async function findByEmail(email:string):Promise<StaffMember|null>{
  const {users=[]}=await api<{users?:RawUser[]}>('/accounts:lookup',{email:[email]});
  return users[0]?member(users[0]):null;
}
export async function findByUid(uid:string):Promise<StaffMember|null>{
  const {users=[]}=await api<{users?:RawUser[]}>('/accounts:lookup',{localId:[uid]});
  return users[0]?member(users[0]):null;
}
export async function setRole(uid:string,role:StaffRole|null){
  await api('/accounts:update',{localId:uid,customAttributes:JSON.stringify(role?{[role]:true}:{}),...(role?{}:{disableUser:false})});
}
export async function revokeSessions(uid:string){await api('/accounts:update',{localId:uid,validSince:String(Math.floor(Date.now()/1000))})}

/** Creates the account (random password nobody sees) when needed, sets the role, and emails a "choose your password" link. */
export async function invite(email:string,role:StaffRole,apiKey:string|undefined){
  let existing=await findByEmail(email);let created=false;
  if(!existing){
    const bytes=crypto.getRandomValues(new Uint8Array(24));
    const password=btoa(String.fromCharCode(...bytes));
    const made=await api<{localId:string}>('/accounts',{email,password,emailVerified:false});
    // The create call ignores custom claims, so the role is set in a second step.
    await setRole(made.localId,role);
    created=true;
    existing=await findByUid(made.localId);
  }else await setRole(existing.uid,role);
  let emailed=false;
  if(apiKey){
    try{
      const response=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key='+encodeURIComponent(apiKey),{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({requestType:'PASSWORD_RESET',email}),signal:AbortSignal.timeout(8000)});
      emailed=response.ok;
    }catch{emailed=false}
  }
  return {uid:existing?.uid??'',created,emailed};
}
