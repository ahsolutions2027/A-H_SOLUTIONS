import type {MetadataRoute} from 'next';
import {sitePages} from '../cms/site';
import {siteCatalog,siteRoles} from '../cms/siteData';

export const dynamic='force-dynamic';

export default async function sitemap():Promise<MetadataRoute.Sitemap>{
  const base=(process.env.PUBLIC_ORIGIN??'').replace(/\/+$/,'');
  if(!base)return [];
  const [roles,catalog]=await Promise.all([siteRoles().then(r=>r??[]),siteCatalog()]);
  return [...Object.keys(sitePages),...catalog.services.map(s=>'/services/'+s.slug),...catalog.projects.map(p=>'/projects/'+p.slug),...roles.map(role=>'/careers/'+role.slug)].map(path=>({url:base+path}));
}
