import {randomUUID} from 'node:crypto';
import {commit,countDocs,getDoc,listDocs,type Write} from '../../../server/firestore';
import {verifyStaff} from '../../../server/staffAuth';
import {queue,review,role,siteEdit} from '../../../cms/staffSchemas';
import {invalidateSiteData} from '../../../cms/siteData';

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
const SHARED=['siteText','saveSiteText','stats','roles','saveRole'];

export async function POST(request:Request){
  const staff=await verifyStaff(request);
  if(!staff)return reply({error:'Sign in to continue.'},401);
  if(!staff.admin&&!staff.editor)return reply({error:'Staff access required.'},403);
  let input:Record<string,unknown>;
  try{input=await request.json() as Record<string,unknown>}catch{return reply({error:'Invalid request.'},400)}
  const action=String(input.action??'');
  const audit=(record:string,extra:Record<string,unknown>={}):Write=>({kind:'create',path:'audit/'+randomUUID(),data:{actor:staff.uid,action,record,at:now(),...extra}});
  try{
    if(!SHARED.includes(action)&&!staff.admin)refuse(403,'Administrator access required.');

    if(action==='siteText'){
      const doc=await getDoc('site/text');
      return reply({values:doc?.values??{},updatedAt:doc?.updatedAt??null});
    }
    if(action==='saveSiteText'){
      const {values}=parse(siteEdit,input);
      const entries=Object.fromEntries(Object.entries(values).map(([key,value])=>[key,value&&value.trim()?value.trim():null]));
      await commit([{kind:'patchMap',path:'site/text',map:'values',entries,data:{updatedAt:now(),updatedBy:staff.uid}},audit('site/text',{keys:Object.keys(values).length})]);
      invalidateSiteData();
      return reply({saved:Object.keys(values).length});
    }
    if(action==='stats'){
      const roles=await listDocs({collection:'roles',limit:200});
      const result:Record<string,unknown>={openRoles:roles.filter(open).length,draftRoles:roles.filter(r=>r.published!==true).length,publishedContent:0,draftContent:0};
      if(staff.admin){
        const [inquiries,applications,recent]=await Promise.all([
          countDocs({collection:'inquiries',where:{field:'status',op:'EQUAL',value:'new'}}),
          countDocs({collection:'applications',where:{field:'status',op:'EQUAL',value:'new'}}),
          listDocs({collection:'audit',orderBy:{field:'at',direction:'DESCENDING'},limit:8})
        ]);
        Object.assign(result,{newInquiries:inquiries,newApplications:applications,recent:recent.map(({action:a,record,at})=>({action:a,record,at}))});
      }
      return reply(result);
    }
    if(action==='roles'){
      return reply({rows:await listDocs({collection:'roles',orderBy:{field:'updatedAt',direction:'DESCENDING'},limit:100})});
    }
    if(action==='saveRole'){
      const data=parse(role,input.role);
      await commit([{kind:'set',path:'roles/'+data.slug,data:{...data,updatedAt:now()}},audit('roles/'+data.slug)]);
      invalidateSiteData();
      return reply({saved:true});
    }
    if(action==='list'){
      const name=parse(queue,input.collection);
      const rows=await listDocs({collection:name,orderBy:{field:'createdAt',direction:'DESCENDING'},limit:100});
      return reply({rows:rows.map(d=>({key:d.key,name:d.name,email:d.email,role:d.role??null,company:d.company??null,brief:d.brief??null,service:d.service??null,kind:d.kind??null,
        phone:d.phone??null,size:d.size??null,timeline:d.timeline??null,scanStatus:d.scanStatus??null,status:d.status,createdAt:d.createdAt}))});
    }
    if(action==='review'){
      const item=parse(review,input);
      await commit([{kind:'patch',path:item.collection+'/'+item.id,mustExist:true,data:{status:item.status,reviewedBy:staff.uid,updatedAt:now()}},audit(item.collection+'/'+item.id)]);
      return reply({saved:true});
    }
    return reply({error:'Unknown action.'},400);
  }catch(error){
    if(error instanceof Refusal)return reply({error:error.message},error.status);
    console.error('staff api',error instanceof Error?error.message:error);
    return reply({error:'Something went wrong. Try again.'},500);
  }
}
