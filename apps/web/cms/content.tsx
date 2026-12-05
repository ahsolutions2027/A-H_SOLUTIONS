import {z} from 'zod';
const entry=z.object({section:z.enum(['services','projects','pages','team']),slug:z.string(),title:z.string(),summary:z.string(),body:z.string(),imageId:z.string(),alt:z.string()});
export async function publicContent(){
  if(!process.env.FIREBASE_CATALOG_URL)return [];
  const url=new URL(process.env.FIREBASE_CATALOG_URL);
  url.searchParams.set('kind','content');
  const res=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(6000)});
  if(!res.ok)throw Error('Content is temporarily unavailable.');
  return z.object({entries:z.array(entry)}).parse(await res.json()).entries;
}
export function Article({item}:{item:z.infer<typeof entry>}){
  const cloud=process.env.CLOUDINARY_CLOUD_NAME;
  const image=(w:number)=>'https://res.cloudinary.com/'+encodeURIComponent(cloud??'')+'/image/upload/f_auto,q_auto,c_limit,w_'+w+'/'+item.imageId;
  return <section className="editorial-entry"><h2>{item.title}</h2><p>{item.summary}</p>{item.imageId&&cloud&&
    <img src={image(920)} srcSet={[480,920,1400].map(w=>image(w)+' '+w+'w').join(', ')} sizes="(max-width: 800px) 100vw, 68vw" loading="lazy" width="920" height="580" alt={item.alt}/>}
  {item.body.split(/\n\s*\n/).filter(Boolean).map((p,i)=><p key={i}>{p}</p>)}</section>;
}
