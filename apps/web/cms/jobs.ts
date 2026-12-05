import {z} from 'zod';
const role=z.object({title:z.string(),slug:z.string(),summary:z.string(),location:z.string(),responsibilities:z.string(),requirements:z.string(),closesAt:z.string(),updatedAt:z.string()});
export async function openRoles(slug?:string){
  const url=process.env.FIREBASE_CATALOG_URL;
  if(!url)return [];
  const response=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(6000)});
  if(!response.ok)throw new Error('The careers directory is temporarily unavailable.');
  const catalog=z.object({roles:z.array(role)}).parse(await response.json());
  return catalog.roles.filter(item=>Date.parse(item.closesAt)>Date.now()&&(!slug||slug===item.slug));
}
