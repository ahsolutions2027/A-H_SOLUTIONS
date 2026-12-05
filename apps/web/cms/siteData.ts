import {getDoc,listDocs} from '../server/firestore';
import {serviceAccount} from '../server/google';
import type {SiteRole} from './site';

const TTL=30_000;
type Entry<T>={value:T;at:number};
let overridesCache:Entry<Record<string,string>>|undefined;
let rolesCache:Entry<SiteRole[]|null>|undefined;

/** Called after the admin panel saves, so this server instance shows the change immediately. */
export function invalidateSiteData(){overridesCache=undefined;rolesCache=undefined}

/** Text edits made in the admin panel. Any failure falls back to the designed wording, so the site never goes down with the database. */
export async function siteOverrides():Promise<Record<string,string>>{
  if(overridesCache&&Date.now()-overridesCache.at<TTL)return overridesCache.value;
  if(!await serviceAccount())return {};
  try{
    const doc=await getDoc('site/text');
    const values=Object.fromEntries(Object.entries((doc?.values??{}) as Record<string,unknown>).filter(([,v])=>typeof v==='string')) as Record<string,string>;
    overridesCache={value:values,at:Date.now()};
    return values;
  }catch{return overridesCache?.value??{}}
}

/** Published, not-yet-closed roles, or null when the database is not configured or unreachable (the page then keeps its designed defaults). */
export async function siteRoles():Promise<SiteRole[]|null>{
  if(rolesCache&&Date.now()-rolesCache.at<TTL)return rolesCache.value;
  if(!await serviceAccount())return null;
  try{
    const rows=await listDocs({collection:'roles',where:{field:'published',op:'EQUAL',value:true},limit:100});
    const roles=rows.filter(r=>Date.parse(String(r.closesAt))>Date.now()).map(r=>({
      slug:String(r.slug),title:String(r.title),location:String(r.location),summary:String(r.summary),
      responsibilities:String(r.responsibilities),requirements:String(r.requirements),closesAt:String(r.closesAt),
      category:typeof r.category==='string'?r.category:undefined,badge:typeof r.badge==='string'?r.badge:undefined
    })).sort((a,b)=>a.closesAt.localeCompare(b.closesAt));
    rolesCache={value:roles,at:Date.now()};
    return roles;
  }catch{return rolesCache?.value??null}
}
