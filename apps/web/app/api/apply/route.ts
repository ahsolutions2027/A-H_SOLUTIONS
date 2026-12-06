import {z} from 'zod';
import {commit,getDoc} from '../../../server/firestore';
import {RETENTION_DAYS} from '../../../server/retention';

const MAX_FILE=600*1024;
const headers={'Content-Type':'application/json','Cache-Control':'no-store'};
const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers});
const text=(max:number)=>z.string().trim().max(max);
const form=z.object({
  role:z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(100),
  name:text(120).min(2),
  email:z.string().trim().email().max(200),
  phone:z.string().trim().regex(/^[+0-9()\s-]{7,25}$/),
  experience:text(40).optional(),
  message:text(1200).optional(),
  consent:z.literal('on')
});

async function sha(value:string){
  const bytes=new TextEncoder().encode(value);
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(b=>b.toString(16).padStart(2,'0')).join('');
}
/** Five applications per address per hour. Counters live in Firestore so every server instance agrees. */
async function limited(request:Request){
  const ip=request.headers.get('cf-connecting-ip')??request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()??'unknown';
  const hour=Math.floor(Date.now()/3_600_000);
  const key=(await sha(ip+':'+hour)).slice(0,40);
  const doc=await getDoc('rate/'+key);
  const count=typeof doc?.count==='number'?doc.count:0;
  if(count>=5)return {blocked:true,ipHash:key};
  await commit([{kind:'set',path:'rate/'+key,data:{count:count+1,expiresAt:new Date((hour+2)*3_600_000).toISOString()}}]);
  return {blocked:false,ipHash:key};
}
async function humanVerified(request:Request,token:string){
  const secret=process.env.TURNSTILE_SECRET_KEY;
  if(!secret)return true;
  if(!token)return false;
  try{
    const response=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',body:new URLSearchParams({secret,response:token,remoteip:request.headers.get('cf-connecting-ip')??''}),signal:AbortSignal.timeout(6000)});
    return response.ok&&(await response.json() as {success?:boolean}).success===true;
  }catch{return false}
}
async function notifyStaff(reference:string,role:string,name:string){
  const {RESEND_API_KEY:key,STAFF_MAILBOX:to,MAIL_FROM:from}=process.env;
  if(!key||!to||!from)return;
  try{
    await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json','Idempotency-Key':'application-'+reference},
      body:JSON.stringify({from,to:[to],subject:'New application: '+role,text:name+' applied for '+role+'. Reference '+reference+'. Open the staff dashboard to review it.'}),signal:AbortSignal.timeout(5000)});
  }catch{/* The application is already saved; a failed notification must not fail the visitor's submission. */}
}

export async function POST(request:Request){
  if(process.env.APPLICATIONS_ENABLED!=='1')return reply({error:'Online applications are closed. Please email careers@aandhsolutions.in.'},403);
  let data:FormData;
  try{data=await request.formData()}catch{return reply({error:'Invalid request.'},400)}
  // Bots fill hidden fields and submit instantly; people do neither.
  if(String(data.get('company_website')??'').length>0)return reply({reference:'AH-'+crypto.randomUUID().slice(0,8).toUpperCase()});
  if(Number(data.get('elapsed')??0)<2500)return reply({error:'Please take a moment to review your details, then submit again.'},400);
  const parsed=form.safeParse(Object.fromEntries([...data.entries()].filter(([,v])=>typeof v==='string')));
  if(!parsed.success)return reply({error:'Please check your details and try again.',fields:parsed.error.issues.map(i=>String(i.path[0]))},400);
  if(!await humanVerified(request,String(data.get('cf-turnstile-response')??'')))return reply({error:'Verification failed. Please reload and try again.'},400);

  const file=data.get('resume');
  let resume:{name:string;base64:string;size:number}|null=null;
  if(file instanceof File&&file.size>0){
    if(file.size>MAX_FILE)return reply({error:'Your résumé is larger than 600 KB. Please upload a smaller PDF.'},400);
    const bytes=new Uint8Array(await file.arrayBuffer());
    if(String.fromCharCode(...bytes.slice(0,5))!=='%PDF-')return reply({error:'The résumé must be a PDF file.'},400);
    let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
    resume={name:file.name.replace(/[^\w.\- ]+/g,'_').slice(0,80)||'resume.pdf',base64:btoa(binary),size:bytes.length};
  }
  try{
    const role=await getDoc('roles/'+parsed.data.role);
    if(!role||role.published!==true||Date.parse(String(role.closesAt))<=Date.now())return reply({error:'This role is no longer accepting applications.'},410);
    const gate=await limited(request);
    if(gate.blocked)return reply({error:'Too many applications from this connection. Please try again later.'},429);
    const id=crypto.randomUUID();
    const reference='AH-'+id.slice(0,8).toUpperCase();
    const now=new Date();
    const record={key:id,reference,role:parsed.data.role,roleTitle:String(role.title),name:parsed.data.name,email:parsed.data.email,phone:parsed.data.phone,
      experience:parsed.data.experience??'',message:parsed.data.message??'',hasResume:Boolean(resume),resumeName:resume?.name??'',resumeSize:resume?.size??0,
      status:'new',consent:true,noticeVersion:'2026-12',ipHash:gate.ipHash,createdAt:now.toISOString(),callStatus:'pending',expiresAt:new Date(+now+RETENTION_DAYS*86400000).toISOString()};
    await commit([{kind:'create',path:'applications/'+id,data:record},
      ...(resume?[{kind:'create' as const,path:'applicationFiles/'+id,data:{name:resume.name,size:resume.size,data:resume.base64,createdAt:record.createdAt}}]:[])]);
    await notifyStaff(reference,String(role.title),parsed.data.name);
    return reply({reference});
  }catch(error){
    console.error('apply',error instanceof Error?error.message:error);
    return reply({error:'We could not save your application. Please try again, or email careers@aandhsolutions.in.'},500);
  }
}
