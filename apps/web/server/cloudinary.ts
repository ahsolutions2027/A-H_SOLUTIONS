/** Cloudinary: signed browser uploads, listing and deletion. The API secret never leaves the server. */
export type CloudinaryConfig={cloud:string;key:string;secret:string};
export function cloudinaryConfig():CloudinaryConfig|null{
  const cloud=process.env.CLOUDINARY_CLOUD_NAME,key=process.env.CLOUDINARY_API_KEY,secret=process.env.CLOUDINARY_API_SECRET;
  return cloud&&key&&secret?{cloud,key,secret}:null;
}
async function sha1(text:string){
  const digest=await crypto.subtle.digest('SHA-1',new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map(b=>b.toString(16).padStart(2,'0')).join('');
}
/** Cloudinary signature: SHA-1 of the sorted "key=value" pairs joined by & with the API secret appended. */
export async function signParams(params:Record<string,string|number>,secret:string){
  const base=Object.entries(params).filter(([,v])=>v!==''&&v!==undefined).sort(([a],[b])=>a<b?-1:a>b?1:0).map(([k,v])=>k+'='+v).join('&');
  return sha1(base+secret);
}
/** Everything lives under one root, split by what the image is for: ah-solutions/site, /services, /projects, /general. */
export const ROOT_FOLDER='ah-solutions';
export const FOLDERS=['site','services','projects','general'] as const;
export type Folder=typeof FOLDERS[number];
export const isFolder=(value:unknown):value is Folder=>typeof value==='string'&&(FOLDERS as readonly string[]).includes(value);
/** Signed upload parameters. The file keeps a readable name (kyc-team_ab12cd) inside its folder and is tagged for searching. */
export async function uploadGrant(config:CloudinaryConfig,folder:Folder='general'){
  const timestamp=Math.floor(Date.now()/1000);
  const fields={folder:ROOT_FOLDER+'/'+folder,tags:ROOT_FOLDER+','+folder,timestamp,unique_filename:'true',use_filename:'true'};
  return {url:`https://api.cloudinary.com/v1_1/${config.cloud}/image/upload`,fields:{...fields,api_key:config.key,signature:await signParams(fields,config.secret)}};
}
const basic=(config:CloudinaryConfig)=>'Basic '+btoa(config.key+':'+config.secret);
export type Asset={publicId:string;width:number;height:number;format:string;bytes:number;createdAt:string};
export async function listAssets(config:CloudinaryConfig,cursor?:string,folder?:Folder){
  const url=new URL(`https://api.cloudinary.com/v1_1/${config.cloud}/resources/image/upload`);
  url.searchParams.set('prefix',ROOT_FOLDER+'/'+(folder?folder+'/':''));url.searchParams.set('max_results','48');
  if(cursor)url.searchParams.set('next_cursor',cursor);
  const response=await fetch(url,{headers:{Authorization:basic(config)},signal:AbortSignal.timeout(10000)});
  if(!response.ok)throw new Error('Cloudinary '+response.status);
  const data=await response.json() as {resources:{public_id:string;width:number;height:number;format:string;bytes:number;created_at:string}[];next_cursor?:string};
  return {assets:data.resources.map(r=>({publicId:r.public_id,width:r.width,height:r.height,format:r.format,bytes:r.bytes,createdAt:r.created_at})) as Asset[],next:data.next_cursor??null};
}
export async function destroyAsset(config:CloudinaryConfig,publicId:string){
  const timestamp=Math.floor(Date.now()/1000);
  const fields={public_id:publicId,timestamp};
  const body=new URLSearchParams({public_id:publicId,timestamp:String(timestamp),api_key:config.key,signature:await signParams(fields,config.secret)});
  const response=await fetch(`https://api.cloudinary.com/v1_1/${config.cloud}/image/destroy`,{method:'POST',body,signal:AbortSignal.timeout(10000)});
  if(!response.ok)throw new Error('Cloudinary '+response.status);
}
