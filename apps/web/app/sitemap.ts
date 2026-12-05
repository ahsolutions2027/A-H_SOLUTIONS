import type { MetadataRoute } from 'next';
import {openRoles} from '../cms/jobs';
import {desks} from '../../../packages/content/desks';
export const dynamic='force-dynamic';
export default async function sitemap():Promise<MetadataRoute.Sitemap>{
 const base=process.env.PUBLIC_ORIGIN;
 if(!base)return [];
 const jobs=await openRoles();
 const routes=['','services','projects','about','careers','contact','quote','legal','privacy','terms','candidate-data',...desks.map(d=>'services/'+d.slug),...jobs.map(j=>'careers/'+j.slug)];
 return routes.map(path=>({url:new URL('/'+path,base).href}));
}
