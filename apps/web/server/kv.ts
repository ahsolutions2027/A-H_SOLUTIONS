/**
 * Cloudflare KV (binding SITE_KV): a fast, free copy of the published snapshot and of the Google access token.
 * A new server instance reads these in a few milliseconds instead of signing in to Google and reading Firestore first.
 * Everything here is optional: without the binding (local development) callers fall back to Firestore.
 */
export type Kv={
  get(key:string,type:'json'):Promise<unknown>;
  put(key:string,value:string,options?:{expirationTtl?:number}):Promise<void>;
};
let injected:Kv|undefined;
/** The scheduled job has the binding directly and hands it over here. */
export const useKv=(kv:Kv|undefined)=>{injected=kv};

export async function siteKv():Promise<Kv|null>{
  if(injected)return injected;
  try{
    const {getCloudflareContext}=await import('@opennextjs/cloudflare');
    return ((getCloudflareContext().env as unknown as {SITE_KV?:Kv}).SITE_KV)??null;
  }catch{return null}
}
