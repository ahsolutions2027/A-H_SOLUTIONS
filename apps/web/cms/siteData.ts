import {serviceAccount} from '../server/google';
import {readPublished,savePublished,type Published} from '../server/published';
import type {SiteRole} from './site';
import {normalizeSettings,type Settings} from './settings';
import {defaultProjects,defaultServices,projectSchema,serviceSchema,type ProjectDoc,type ServiceDoc} from './catalog';

/**
 * The public site reads ONE document (site/published, see server/published.ts) and keeps it in memory for TTL.
 * That is 1 database read per instance per half minute, however many pages or visitors there are.
 */
const TTL=30_000,RETRY=5_000;
let cache:{value:Published|null;at:number}|undefined;
let pending:Promise<Published|null>|undefined;

/** Called after the admin panel saves: this server instance shows the change at once (others within TTL). */
export function invalidateSiteData(next?:Published){cache=next?{value:next,at:Date.now()}:undefined}

async function published():Promise<Published|null>{
  if(cache&&Date.now()-cache.at<TTL)return cache.value;
  if(pending)return pending;
  pending=(async()=>{
    if(!await serviceAccount())return null;
    try{
      // First visit after deploying, or the snapshot was deleted: build it once.
      const value=await readPublished()??await savePublished();
      cache={value,at:Date.now()};
      return value;
    }catch(error){
      console.error('published snapshot',error instanceof Error?error.message:error);
      // Keep serving the last good copy and try again shortly instead of hammering a failing database.
      cache={value:cache?.value??null,at:Date.now()-TTL+RETRY};
      return cache.value;
    }
  })().finally(()=>{pending=undefined});
  return pending;
}

/** Text edits made in the admin panel. With no database the designed wording is used, so the site never goes down with it. */
export async function siteOverrides():Promise<Record<string,string>>{return (await published())?.text??{}}

/** Published, not-yet-closed roles, or null when the database is not configured or unreachable (the page then keeps its designed defaults). */
export async function siteRoles():Promise<SiteRole[]|null>{
  const snapshot=await published();
  if(!snapshot)return null;
  return snapshot.roles.filter(r=>r.published===true&&Date.parse(String(r.closesAt))>Date.now()).map(r=>({
    slug:String(r.slug),title:String(r.title),location:String(r.location),summary:String(r.summary),
    responsibilities:String(r.responsibilities),requirements:String(r.requirements),closesAt:String(r.closesAt),
    category:typeof r.category==='string'?r.category:undefined,badge:typeof r.badge==='string'?r.badge:undefined,updatedAt:typeof r.updatedAt==='string'?r.updatedAt:undefined
  })).sort((a,b)=>a.closesAt.localeCompare(b.closesAt));
}

/** Company details (phones, emails, address, social links). Falls back to the designed values. */
export async function siteSettings():Promise<Settings>{return normalizeSettings((await published())?.settings??{})}

/** Published services and projects. Until the catalog is first saved from the admin panel, the designed content is served. */
export async function siteCatalog():Promise<{services:ServiceDoc[];projects:ProjectDoc[]}>{
  const snapshot=await published();
  const parse=<T,>(rows:Record<string,unknown>[]|null|undefined,schema:{safeParse(v:unknown):{success:true;data:T}|{success:false}},list:T[])=>
    rows?rows.flatMap(row=>{const r=schema.safeParse(row);return r.success?[r.data]:[]}):list;
  return {
    services:parse<ServiceDoc>(snapshot?.services,serviceSchema,defaultServices).filter(x=>x.published).sort((a,b)=>a.order-b.order),
    projects:parse<ProjectDoc>(snapshot?.projects,projectSchema,defaultProjects).filter(x=>x.published).sort((a,b)=>a.order-b.order)
  };
}

import type {Ctx} from './site';
/** One call that gathers everything a page render needs. */
export async function buildCtx(edit=false):Promise<Ctx>{
  const [overrides,settings,catalog]=await Promise.all([siteOverrides(),siteSettings(),siteCatalog()]);
  return {overrides,settings,edit,services:catalog.services,projects:catalog.projects};
}
