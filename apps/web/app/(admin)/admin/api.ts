import {authConfigured} from '../../../firebase-auth';
import type {ProjectDoc,ServiceDoc} from '../../../cms/catalog';
import type {Settings} from '../../../cms/settings';

/** Local development only: lets the panel be driven without a password. The server ignores this header in production. */
export const devMode=process.env.NEXT_PUBLIC_ADMIN_DEV==='1';
export const firebaseReady=devMode||authConfigured;

/** One call into the staff API, signed with the current user's Firebase ID token. */
export async function staff<T>(data:Record<string,unknown>):Promise<T>{
  const send=async(fresh:boolean)=>{
    const headers:Record<string,string>={'Content-Type':'application/json'};
    if(devMode)headers['x-dev-admin']=process.env.NEXT_PUBLIC_ADMIN_DEV_TOKEN??'';
    else{
      const {firebaseAuth}=await import('../../../firebase-auth');
      const token=await firebaseAuth().currentUser?.getIdToken(fresh);
      if(!token)throw new Error('Not signed in.');
      headers.Authorization='Bearer '+token;
    }
    return fetch('/api/staff',{method:'POST',headers,body:JSON.stringify(data)});
  };
  let response=await send(false);
  // Access changed since this sign-in began: fetch a fresh token once, then sign out if the person no longer has access.
  if(response.status===401&&!devMode)response=await send(true);
  if(response.status===403&&!devMode){
    const body=await response.clone().json().catch(()=>({error:''})) as {error?:string};
    if(body.error==='Staff access required.'){const {firebaseAuth}=await import('../../../firebase-auth');const {signOut}=await import('firebase/auth');void signOut(firebaseAuth())}
  }
  if(!response.ok){
    const problem=await response.json().catch(()=>({error:''})) as {error?:string};
    throw new Error(problem.error||'Request failed ('+response.status+').');
  }
  return response.json() as Promise<T>;
}

export type Role={slug:string;title:string;location:string;summary:string;responsibilities:string;requirements:string;closesAt:string;published:boolean;category?:string;badge?:string;updatedAt?:string};
export type Stats={openRoles:number;draftRoles:number;newInquiries?:number;newApplications?:number;recent?:{action:string;record:string;at:string}[]};
export type Notify=(message:string,tone?:'ok'|'error')=>void;
export type {ProjectDoc,ServiceDoc,Settings};
export type CatalogResponse={services:ServiceDoc[];projects:ProjectDoc[];saved:{services:boolean;projects:boolean}};

export type UploadResult={publicId:string;url:string;width:number;height:number};
/** Signed upload straight from the browser to Cloudinary. */
export type MediaFolder='site'|'services'|'projects'|'general';
export const mediaFolders:{id:MediaFolder;label:string}[]=[{id:'site',label:'Website'},{id:'services',label:'Services'},{id:'projects',label:'Projects'},{id:'general',label:'General'}];
export async function uploadImage(file:File,folder:MediaFolder='general'):Promise<UploadResult>{
  if(!/^image\/(jpeg|png|webp|avif|gif)$/.test(file.type))throw new Error('Choose a JPG, PNG, WebP, AVIF or GIF image.');
  if(file.size>10*1024*1024)throw new Error('Images must be 10 MB or smaller.');
  const grant=await staff<{url:string;fields:Record<string,string|number>}>({action:'signUpload',folder});
  const form=new FormData();
  for(const [key,value] of Object.entries(grant.fields))form.set(key,String(value));
  form.set('file',file);
  const response=await fetch(grant.url,{method:'POST',body:form});
  if(!response.ok)throw new Error('The upload was refused. Check the Cloudinary settings.');
  const data=await response.json() as {public_id:string;secure_url:string;width:number;height:number};
  return {publicId:data.public_id,url:data.secure_url,width:data.width,height:data.height};
}
