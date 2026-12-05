import {authConfigured} from '../../../firebase-auth';

export const demo=process.env.NEXT_PUBLIC_ADMIN_DEMO==='1';
export const firebaseReady=demo||authConfigured;

/** One call into the staff API, signed with the current user's Firebase ID token. In demo mode an in-browser store answers instead, so the panel can be previewed without Firebase. */
export async function staff<T>(data:Record<string,unknown>):Promise<T>{
  if(demo){
    const {demoStaff}=await import('./demo');
    return demoStaff(data) as Promise<T>;
  }
  const {firebaseAuth}=await import('../../../firebase-auth');
  const token=await firebaseAuth().currentUser?.getIdToken();
  if(!token)throw new Error('Not signed in.');
  const response=await fetch('/api/staff',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(data)});
  if(!response.ok){
    const problem=await response.json().catch(()=>({error:''})) as {error?:string};
    throw new Error(problem.error||'Request failed ('+response.status+').');
  }
  return response.json() as Promise<T>;
}

export type Role={slug:string;title:string;location:string;summary:string;responsibilities:string;requirements:string;closesAt:string;published:boolean;category?:string;badge?:string;updatedAt?:string};
export type Stats={openRoles:number;draftRoles:number;publishedContent:number;draftContent:number;newInquiries?:number;newApplications?:number;recent?:{action:string;record:string;at:string}[]};
export type Notify=(message:string,tone?:'ok'|'error')=>void;
