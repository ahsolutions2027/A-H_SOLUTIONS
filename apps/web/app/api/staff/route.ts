import {randomUUID} from 'node:crypto';
import {z} from 'zod';
import {commit,countDocs,getDoc,listDocs,NotFoundError,type Write} from '../../../server/firestore';
import {purgeExpired} from '../../../server/retention';
import {RETENTION_DAYS} from '../../../server/retention';
import {forgetChange,verifyStaff} from '../../../server/staffAuth';
import {publicId,queue,review,role,settingsSchema,siteEdit} from '../../../cms/staffSchemas';
import {defaultProjects,defaultServices,projectSchema,serviceSchema} from '../../../cms/catalog';
import {normalizeSettings} from '../../../cms/settings';
import {currentResultDates,homepageResultInput,publicHomepageResult,storedHomepageResult} from '../../../cms/homepageResult';
import {siteRoles} from '../../../cms/siteData';
import {cloudinaryConfig,destroyAsset,isFolder,listAssets,uploadGrant} from '../../../server/cloudinary';
import {invalidateSiteData} from '../../../cms/siteData';
import {savePublished} from '../../../server/published';
import {findByUid,invite,listStaff,revokeSessions,setRole} from '../../../server/identity';

const headers={'Content-Type':'application/json','Cache-Control':'no-store'};
const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers});
const now=()=>new Date().toISOString();
class Refusal extends Error{constructor(public status:number,message:string){super(message)}}
const refuse=(status:number,message:string):never=>{throw new Refusal(status,message)};
function parse<T>(schema:{safeParse(value:unknown):{success:true;data:T}|{success:false}},value:unknown):T{
  const result=schema.safeParse(value);
  return result.success?result.data:refuse(400,'Review the submitted fields.');
}
const open=(item:Record<string,unknown>)=>item.published===true&&Date.parse(String(item.closesAt))>Date.now();
const CALL_STATUSES=['pending','called','no-answer','callback','shortlisted','rejected'] as const;
const statusFor:Record<typeof CALL_STATUSES[number],string>={pending:'new',called:'in-review','no-answer':'in-review',callback:'in-review',shortlisted:'in-review',rejected:'closed'};
/** HR can work the applications and nothing else. */
const HR_ACTIONS=['list','resume','callUpdate','exportApplications','badge'];
let lastPurge=0;
/** Keeps a computed answer for a while so repeated screen changes do not repeat the same database reads. */
const kept=new Map<string,{at:number;value:unknown}>();
async function cheap<T>(key:string,ms:number,compute:()=>Promise<T>):Promise<T>{
  const hit=kept.get(key);
  if(hit&&Date.now()-hit.at<ms)return hit.value as T;
  const value=await compute();kept.set(key,{at:Date.now(),value});return value;
}
const SHARED=['siteText','saveSiteText','stats','roles','saveRole','deleteRole','settings','catalog','saveService','deleteService','saveProject','deleteProject','orderCatalog','mediaConfig','signUpload','mediaList'];
const ADMIN_ONLY=['saveSettings','mediaDelete'];

export async function POST(request:Request){
  const staff=await verifyStaff(request);
  if(!staff)return reply({error:'Sign in to continue.'},401);
  if(!staff.admin&&!staff.editor&&!staff.hr)return reply({error:'Staff access required.'},403);
  let input:Record<string,unknown>;
  try{input=await request.json() as Record<string,unknown>}catch{return reply({error:'Invalid request.'},400)}
  const action=String(input.action??'');
  const audit=(record:string,extra:Record<string,unknown>={}):Write=>({kind:'create',path:'audit/'+randomUUID(),data:{actor:staff.uid,action,record,at:now(),...extra}});
  try{
    if(!staff.admin){
      const allowed=staff.editor?SHARED.includes(action)&&!ADMIN_ONLY.includes(action):HR_ACTIONS.includes(action);
      if(!allowed)refuse(403,staff.editor?'Administrator access required.':'Your access is limited to applications.');
    }

    if(action==='siteText'){
      const doc=await getDoc('site/text');
      return reply({values:doc?.values??{},updatedAt:doc?.updatedAt??null});
    }
    if(action==='saveSiteText'){
      const {values}=parse(siteEdit,input);
      const entries=Object.fromEntries(Object.entries(values).map(([key,value])=>[key,value&&value.trim()?value.trim():null]));
      await commit([{kind:'patchMap',path:'site/text',map:'values',entries,data:{updatedAt:now(),updatedBy:staff.uid}},audit('site/text',{keys:Object.keys(values).length})]);
      invalidateSiteData(await savePublished());
      return reply({saved:Object.keys(values).length});
    }
    if(action==='badge'){
      // The number on the sidebar: one cheap count, so it can refresh in the background without costing reads.
      return reply({newApplications:await cheap('badge',60_000,()=>countDocs({collection:'applications',where:{field:'status',op:'EQUAL',value:'new'}}))});
    }
    if(action==='stats'){
      // Dashboard numbers. Open roles come from the cached published snapshot (no extra read); everything is kept for a minute.
      return reply(await cheap('stats'+(staff.admin?'-admin':''),60_000,async()=>{
        const [live,drafts]=await Promise.all([siteRoles(),countDocs({collection:'roles',where:{field:'published',op:'EQUAL',value:false}})]);
        const result:Record<string,unknown>={openRoles:live?.length??0,draftRoles:drafts,publishedContent:0,draftContent:0};
        if(staff.admin){
          const [applications,recent]=await Promise.all([
            countDocs({collection:'applications',where:{field:'status',op:'EQUAL',value:'new'}}),
            listDocs({collection:'audit',orderBy:{field:'at',direction:'DESCENDING'},limit:6})
          ]);
          Object.assign(result,{newApplications:applications,recent:recent.map(({action:a,record,at})=>({action:a,record,at}))});
        }
        return result;
      }));
    }
    if(action==='deleteRole'){
      const slug=z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(100).safeParse(input.slug);
      if(!slug.success)refuse(400,'Invalid job.');
      await commit([{kind:'delete',path:'roles/'+(slug.success?slug.data:'')},audit('roles/'+(slug.success?slug.data:''))]);
      invalidateSiteData(await savePublished());
      return reply({deleted:true});
    }
    if(action==='settings')return reply({settings:normalizeSettings(await getDoc('site/settings'))});
    if(action==='saveSettings'){
      const data=parse(settingsSchema,input.settings);
      await commit([{kind:'patch',path:'site/settings',data:{...data,socialLinksConfigured:true,updatedAt:now(),updatedBy:staff.uid}},audit('site/settings')]);
      invalidateSiteData(await savePublished());
      return reply({saved:true});
    }
    if(action==='homepageResult'){
      const settings=await getDoc('site/settings');
      const entry=storedHomepageResult.safeParse(settings?.homepageResult);
      return reply({entry:entry.success?entry.data:null,hidden:settings?.homepageResultHidden!==false,visible:Boolean(publicHomepageResult(settings))});
    }
    if(action==='publishHomepageResult'){
      const inputResult=homepageResultInput.safeParse(input.result);
      if(!inputResult.success)return reply({error:'Complete the result, dates, photo, and evidence confirmation.'},400);
      const {confirmed,...draft}=inputResult.data;
      if(!confirmed||!currentResultDates(draft))refuse(400,'Use a result date of today or earlier and a review date after today.');
      if(!process.env.CLOUDINARY_CLOUD_NAME)refuse(503,'Connect the media library before publishing a photo.');
      const entry={...draft,publishedBy:staff.uid,publishedAt:now()};
      await commit([{kind:'patch',path:'site/settings',data:{homepageResult:entry,homepageResultHidden:false}},audit('site/settings',{section:'homepageResult'})]);
      invalidateSiteData(await savePublished());
      return reply({entry,hidden:false,visible:true});
    }
    if(action==='hideHomepageResult'){
      await commit([{kind:'patch',path:'site/settings',data:{homepageResultHidden:true}},audit('site/settings',{section:'homepageResult'})]);
      invalidateSiteData(await savePublished());
      return reply({hidden:true,visible:false});
    }
    if(action==='mediaConfig'){const c=cloudinaryConfig();return reply({configured:Boolean(c),cloud:c?.cloud??null})}
    if(action==='signUpload'){const c=cloudinaryConfig();if(!c)refuse(503,'Cloudinary is not configured.');return reply(await uploadGrant(c!,isFolder(input.folder)?input.folder:'general'))}
    if(action==='mediaList'){
      const c=cloudinaryConfig();if(!c)refuse(503,'Cloudinary is not configured.');
      return reply(await listAssets(c!,typeof input.cursor==='string'?input.cursor:undefined,isFolder(input.folder)?input.folder:undefined));
    }
    if(action==='mediaDelete'){
      const c=cloudinaryConfig();if(!c)refuse(503,'Cloudinary is not configured.');
      const id=publicId.safeParse(input.publicId);if(!id.success)refuse(400,'Invalid image.');
      await destroyAsset(c!,id.success?id.data:'');
      return reply({deleted:true});
    }
    if(action==='catalog'){
      const flags=await getDoc('site/catalog');
      const [services,projects]=await Promise.all([
        flags?.servicesSaved===true?listDocs({collection:'services',limit:100}):Promise.resolve(defaultServices as unknown as Record<string,unknown>[]),
        flags?.projectsSaved===true?listDocs({collection:'projects',limit:100}):Promise.resolve(defaultProjects as unknown as Record<string,unknown>[])
      ]);
      const byOrder=(a:Record<string,unknown>,b:Record<string,unknown>)=>Number(a.order??0)-Number(b.order??0);
      return reply({services:services.sort(byOrder),projects:projects.sort(byOrder),saved:{services:flags?.servicesSaved===true,projects:flags?.projectsSaved===true}});
    }
    if(action==='saveService'||action==='saveProject'||action==='deleteService'||action==='deleteProject'||action==='orderCatalog'){
      const kind=action==='orderCatalog'?(input.kind==='projects'?'projects':'services'):action.endsWith('Service')?'services':'projects';
      const flag=kind==='services'?'servicesSaved':'projectsSaved';
      const defaults=(kind==='services'?defaultServices:defaultProjects) as unknown as {slug:string}[];
      const flags=await getDoc('site/catalog');
      const writes:Write[]=[];
      // First edit of a list: copy the designed content into Firestore so nothing disappears.
      if(flags?.[flag]!==true){
        for(const item of defaults)writes.push({kind:'set',path:kind+'/'+item.slug,data:item as unknown as Record<string,unknown>});
        writes.push({kind:'patchMap',path:'site/catalog',map:'_',entries:{},data:{[flag]:true}});
      }
      if(action==='saveService'||action==='saveProject'){
        const data=(action==='saveService'?parse(serviceSchema,input.item):parse(projectSchema,input.item)) as {slug:string};
        writes.push({kind:'set',path:kind+'/'+data.slug,data:{...data,updatedAt:now()} as unknown as Record<string,unknown>});
      }else if(action==='orderCatalog'){
        const parsedSlugs=z.array(z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)).max(100).safeParse(input.slugs);
        if(!parsedSlugs.success)refuse(400,'Review the submitted fields.');
        const slugs=parsedSlugs.success?parsedSlugs.data:[];
        slugs.forEach((slug,index)=>writes.push({kind:'patch',path:kind+'/'+slug,data:{order:index+1}}));
      }else{
        const slug=z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(80).safeParse(input.slug);
        if(!slug.success)refuse(400,'Invalid item.');
        writes.push({kind:'delete',path:kind+'/'+(slug.success?slug.data:'')});
      }
      writes.push(audit('catalog/'+kind));
      await commit(writes);
      invalidateSiteData(await savePublished());
      return reply({saved:true});
    }
    if(action==='roles'){
      return reply({rows:await listDocs({collection:'roles',orderBy:{field:'updatedAt',direction:'DESCENDING'},limit:100})});
    }
    if(action==='saveRole'){
      const data=parse(role,input.role);
      await commit([{kind:'set',path:'roles/'+data.slug,data:{...data,updatedAt:now()}},audit('roles/'+data.slug)]);
      invalidateSiteData(await savePublished());
      return reply({saved:true});
    }
    if(action==='list'||action==='exportApplications'){
      const name=action==='exportApplications'?'applications':parse(queue,input.collection);
      if(name!=='applications'&&!staff.admin)refuse(403,'Administrator access required.');
      // Safety net behind the daily schedule: clear out expired applications when the list is opened, at most once an hour per server.
      if(name==='applications'&&Date.now()-lastPurge>3_600_000){lastPurge=Date.now();try{await purgeExpired()}catch(e){console.error('purge',e instanceof Error?e.message:e)}}
      const rows=await listDocs({collection:name,orderBy:{field:'createdAt',direction:'DESCENDING'},limit:action==='exportApplications'?1000:500});
      return reply({retentionDays:RETENTION_DAYS,rows:rows.map(d=>({key:d.key,name:d.name,email:d.email,role:d.roleTitle??d.role??null,company:d.company??null,brief:d.brief??d.message??null,service:d.service??null,kind:d.kind??null,
        phone:d.phone??null,size:d.size??null,timeline:d.timeline??null,scanStatus:d.scanStatus??null,status:d.status,createdAt:d.createdAt,
        reference:d.reference??null,experience:d.experience??null,hasResume:d.hasResume===true,resumeName:d.resumeName??null,
        callStatus:typeof d.callStatus==='string'?d.callStatus:'pending',calledAt:d.calledAt||null,calledBy:d.calledBy||null,note:d.note||''}))});
    }
    if(action==='callUpdate'){
      const data=z.object({id:z.string().uuid(),callStatus:z.enum(CALL_STATUSES),note:z.string().trim().max(500).optional()}).safeParse(input);
      if(!data.success)refuse(400,'Review the submitted fields.');
      const item=data.success?data.data:{id:'',callStatus:'pending' as const};
      const patch:Record<string,unknown>={callStatus:item.callStatus,status:statusFor[item.callStatus],updatedAt:now(),
        calledAt:item.callStatus==='pending'?'':now(),calledBy:item.callStatus==='pending'?'':(staff.email||staff.uid)};
      if(item.note!==undefined)patch.note=item.note;
      await commit([{kind:'patch',path:'applications/'+item.id,mustExist:true,data:patch}]);
      return reply({saved:true,calledAt:patch.calledAt,calledBy:patch.calledBy,status:patch.status});
    }
    if(action==='purgeNow'){
      return reply(await purgeExpired());
    }
    if(action==='resume'){
      const id=z.string().uuid().safeParse(input.id);
      if(!id.success)refuse(400,'Invalid reference.');
      const file=await getDoc('applicationFiles/'+(id.success?id.data:''));
      if(!file)refuse(404,'No résumé was uploaded with this application.');
      return reply({name:file?.name,data:file?.data});
    }
    if(action==='review'){
      const item=parse(review,input);
      await commit([{kind:'patch',path:item.collection+'/'+item.id,mustExist:true,data:{status:item.status,reviewedBy:staff.uid,updatedAt:now()}}]);
      return reply({saved:true});
    }
    if(action==='deleteRecord'){
      const name=parse(queue,input.collection);
      const id=z.string().uuid().safeParse(input.id);
      if(!id.success)refuse(400,'Invalid reference.');
      const key=id.success?id.data:'';
      const writes:Write[]=[{kind:'delete',path:name+'/'+key}];
      if(name==='applications')writes.push({kind:'delete',path:'applicationFiles/'+key});
      writes.push(audit(name+'/'+key,{removed:true}));
      await commit(writes);
      return reply({deleted:true});
    }
    if(action==='staffList'){
      return reply({staff:await listStaff(),you:staff.uid});
    }
    if(action==='staffInvite'){
      const data=z.object({email:z.string().trim().toLowerCase().email().max(200),role:z.enum(['admin','editor','hr'])}).safeParse(input);
      if(!data.success)refuse(400,'Enter a valid email and choose a role.');
      const {email,role:level}=data.success?data.data:{email:'',role:'editor' as const};
      const result=await invite(email,level,process.env.NEXT_PUBLIC_FIREBASE_API_KEY);
      await commit([{kind:'set',path:'staffAccess/'+result.uid,data:{changedAt:now()}},audit('staff/'+result.uid,{email,role:level,created:result.created})]);
      forgetChange(result.uid);
      return reply(result);
    }
    if(action==='staffSetRole'){
      const data=z.object({uid:z.string().min(1).max(128),role:z.enum(['admin','editor','hr','none'])}).safeParse(input);
      if(!data.success)refuse(400,'Choose a valid role.');
      const target=data.success?data.data:{uid:'',role:'none' as const};
      if(target.uid===staff.uid)refuse(400,'You cannot change your own access. Ask another administrator.');
      const [current,members]=await Promise.all([findByUid(target.uid),listStaff()]);
      if(!current)refuse(404,'That account no longer exists.');
      if(current?.role==='admin'&&target.role!=='admin'&&members.filter(m=>m.role==='admin').length<=1)refuse(400,'There must always be at least one administrator.');
      await setRole(target.uid,target.role==='none'?null:target.role);
      if(target.role==='none')await revokeSessions(target.uid);
      await commit([{kind:'set',path:'staffAccess/'+target.uid,data:{changedAt:now()}},audit('staff/'+target.uid,{role:target.role})]);
      forgetChange(target.uid);
      return reply({saved:true});
    }
    if(action==='backup'){
      const flags=await getDoc('site/catalog');
      const [text,settings,roles,services,projects]=await Promise.all([getDoc('site/text'),getDoc('site/settings'),listDocs({collection:'roles',limit:200}),
        listDocs({collection:'services',limit:100}),listDocs({collection:'projects',limit:100})]);
      return reply({app:'ah-solutions',kind:'website-content-backup',exportedAt:now(),note:'Content only. Applications and inquiries are personal data and are not included.',
        catalogSaved:{services:flags?.servicesSaved===true,projects:flags?.projectsSaved===true},siteText:text?.values??{},settings:settings??{},roles,services,projects});
    }
    return reply({error:'Unknown action.'},400);
  }catch(error){
    if(error instanceof Refusal)return reply({error:error.message},error.status);
    if(error instanceof NotFoundError)return reply({error:'This record no longer exists. It may have been removed automatically. Reload the list.'},404);
    console.error('staff api',error instanceof Error?error.message:error);
    return reply({error:'Something went wrong. Try again.'},500);
  }
}
