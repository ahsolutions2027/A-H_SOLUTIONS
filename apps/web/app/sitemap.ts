import type {MetadataRoute} from 'next';
import {sitePages} from '../cms/site';
import {siteRoles} from '../cms/siteData';

export const dynamic='force-dynamic';

export default async function sitemap():Promise<MetadataRoute.Sitemap>{
  const base=(process.env.PUBLIC_ORIGIN??'').replace(/\/+$/,'');
  if(!base)return [];
  const roles=await siteRoles()??[];
  return [...Object.keys(sitePages),...roles.map(role=>'/careers/'+role.slug)].map(path=>({url:base+path}));
}
