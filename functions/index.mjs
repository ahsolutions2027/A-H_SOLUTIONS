import {entry} from './editorial.mjs';
import {createHash,randomUUID} from 'node:crypto';
import {initializeApp} from 'firebase-admin/app';
import {getFirestore, Timestamp, FieldValue} from 'firebase-admin/firestore';
import {getStorage} from 'firebase-admin/storage';
import {onCall,HttpsError,onRequest} from 'firebase-functions/v2/https';
import {onDocumentCreated} from 'firebase-functions/v2/firestore';
import {scan} from './scan.mjs';
import {onSchedule} from 'firebase-functions/v2/scheduler';
import {defineSecret} from 'firebase-functions/params';
import {role,inquiry,candidate,pdfBytes,review,queue,siteEdit} from './validation.mjs';

initializeApp();
const db=getFirestore();
const region='us-central1';
const challengeSecret=defineSecret('TURNSTILE_SECRET');
const cloudinarySecret=defineSecret('CLOUDINARY_API_SECRET');
const mailSecret=defineSecret('RESEND_API_KEY');
const digest=value=>createHash('sha256').update(value).digest('hex');
const fail=(code,message)=>{throw new HttpsError(code,message)};
const emulator=process.env.FUNCTIONS_EMULATOR==='true';
const callable={region,enforceAppCheck:!emulator};
const publicIntake={...callable,secrets:[challengeSecret]};
const now=()=>new Date().toISOString();
function parse(schema,value){
  const result=schema.safeParse(value);
  if(!result.success)fail('invalid-argument','Review the submitted fields.');
  return result.data;
}
function staff(request){
  if(!request.auth)fail('unauthenticated','Sign in to continue.');
  if(request.auth.token.admin!==true&&request.auth.token.editor!==true)fail('permission-denied','Staff access required.');
}
function available(record){
  return record?.published===true && Date.parse(record.closesAt)>Date.now();
}
export const catalog=onRequest({region},async(req,res)=>{
  if(req.method!=='GET'){res.sendStatus(405);return}
  if(req.query.kind==='site'){
    const snapshot=await db.collection('site').doc('text').get();
    res.set('Cache-Control','public, max-age=0, s-maxage=30, stale-while-revalidate=120').json({values:snapshot.get('values')??{}});
    return;
  }
  if(req.query.kind==='content'){
    const snapshot=await db.collection('content').where('published','==',true).get();
    res.set('Cache-Control','no-store').json({entries:snapshot.docs.map(doc=>doc.data())});
    return;
  }
  const snapshot=await db.collection('roles').where('published','==',true).get();
  const roles=snapshot.docs.map(doc=>doc.data()).filter(available).sort((a,b)=>a.closesAt.localeCompare(b.closesAt));
  res.set('Cache-Control','no-store').json({roles});
});
async function protect(request,action) {
  const enabled=action==='apply'?'APPLICATIONS_ENABLED':'INTAKE_ENABLED';
  if(process.env[enabled]!=='1')fail('failed-precondition','Online intake is closed.');
  const ip=request.rawRequest.ip ?? request.rawRequest.socket?.remoteAddress ?? (emulator?'loopback':undefined);
  if(!ip)fail('unavailable','Unable to verify request.');
  const window=Math.floor(Date.now()/600000);
  const ref=db.collection('rateWindows').doc(digest([action,ip,window].join(':')));
  await db.runTransaction(async tx=>{
    const snap=await tx.get(ref), count=snap.get('count')??0;
    if(count>=12)fail('resource-exhausted','Please try again later.');
    tx.set(ref,{count:count+1,expiresAt:Timestamp.fromMillis((window+1)*600000)});
  });
  if(emulator && process.env.LOCAL_TEST_CHALLENGE==='1')return;
  const token=request.data?.challenge;
  if(typeof token!=='string'||!token||token.length>2048)fail('permission-denied','Verification required.');
  const response=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{
    method:'POST',body:new URLSearchParams({secret:challengeSecret.value(),response:token}),signal:AbortSignal.timeout(8000)
  });
  const result=response.ok?await response.json():{};
  if(!result.success||result.action!==action||result.hostname!==process.env.PUBLIC_HOSTNAME)
    fail('permission-denied','Verification failed.');
}
function retention(){
  const days=Number(process.env.RETENTION_DAYS);
  if(!Number.isInteger(days)||days<1||days>730||!process.env.NOTICE_VERSION)fail('failed-precondition','Intake policy is unavailable.');
  return Timestamp.fromMillis(Date.now()+days*86400000);
}
async function recordSubmission(collection,data,signature,attachment){
  const ref=db.collection(collection).doc(data.key);
  const expiresAt=retention();
  await db.runTransaction(async tx=>{
    const existing=await tx.get(ref);
    if(existing.exists){
      if(existing.get('digest')!==signature)fail('already-exists','Submission reference already used.');
      return;
    }
    if(data.role){
      const job=await tx.get(db.collection('roles').doc(data.role));
      if(!available(job.data()))fail('failed-precondition','The role is closed.');
      data.roleRevision=job.get('updatedAt');
    }
    tx.create(ref,{...data,...attachment,digest:signature,status:'new',createdAt:now(),noticeVersion:process.env.NOTICE_VERSION,expiresAt});
    tx.create(db.collection('notifications').doc(data.key),{collection,createdAt:now(),expiresAt});
  });
  return {reference:ref.id};
}
export const submitInquiry=onCall(publicIntake,async request=>{
  const data=parse(inquiry,request.data);
  await protect(request,'inquiry');
  return recordSubmission('inquiries',data,digest(JSON.stringify(data)),{});
});
export const submitApplication=onCall(publicIntake,async request=>{
  const {pdf,...data}=parse(candidate,request.data);
  const bytes=pdfBytes(pdf);
  if(!bytes)fail('invalid-argument','Choose a PDF up to 3 MB.');
  await protect(request,'apply');
  retention();
  const job=await db.collection('roles').doc(data.role).get();
  if(!available(job.data()))fail('failed-precondition','The role is closed.');
  const signature=digest(JSON.stringify([data,digest(bytes)]));
  const path='quarantine/'+data.key+'/'+signature+'.pdf';
  const file=getStorage().bucket().file(path);
  try{await file.save(bytes,{resumable:false,contentType:'application/pdf',preconditionOpts:{ifGenerationMatch:0}})}
  catch(error){if(Number(error.code)!==412)throw error}
  // Only identical retries share a path. Bucket lifecycle expires unreferenced uploads.
  return recordSubmission('applications',data,signature,{resumePath:path,scanStatus:'pending'});
});
export const staffDesk=onCall(callable,async request=>{
  staff(request);
  const input=request.data??{};
  if(!['content','saveContent','roles','saveRole','siteText','saveSiteText','stats'].includes(input.action)&&request.auth.token.admin!==true)fail('permission-denied','Administrator access required.');
  async function change(ref,value,merge=false){
    const batch=db.batch();
    batch.set(ref,value,{merge});
    batch.create(db.collection('audit').doc(),{actor:request.auth.uid,action:input.action,record:ref.path,at:now()});
    await batch.commit();
  }
  if(input.action==='content'){
    const docs=await db.collection('content').orderBy('updatedAt','desc').limit(100).get();
    return {rows:docs.docs.map(d=>d.data())};
  }
  if(input.action==='saveContent'){
    const value=parse(entry,input.entry);
    await change(db.collection('content').doc(value.section+'--'+value.slug),{...value,updatedAt:now()});
    return {saved:true};
  }
  if(input.action==='resume'){
    if(typeof input.id!=='string'||!/^[0-9a-f-]{36}$/i.test(input.id))fail('invalid-argument','Invalid reference.');
    const doc=await db.collection('applications').doc(input.id).get();
    if(!doc.exists||doc.get('scanStatus')!=='clean'||doc.get('expiresAt').toMillis()<=Date.now())
      fail('failed-precondition','This document is unavailable.');
    const [url]=await getStorage().bucket().file(doc.get('resumePath')).getSignedUrl({version:'v4',action:'read',expires:Date.now()+60000,responseDisposition:'attachment; filename="resume.pdf"'});
    return {url};
  }
  if(input.action==='siteText'){
    const snapshot=await db.collection('site').doc('text').get();
    return {values:snapshot.get('values')??{},updatedAt:snapshot.get('updatedAt')??null};
  }
  if(input.action==='saveSiteText'){
    const {values}=parse(siteEdit,input);
    const patch={};
    for(const [key,value] of Object.entries(values))patch[key]=value&&value.trim()?value.trim():FieldValue.delete();
    const ref=db.collection('site').doc('text'),batch=db.batch();
    batch.set(ref,{values:patch,updatedAt:now(),updatedBy:request.auth.uid},{merge:true});
    batch.create(db.collection('audit').doc(),{actor:request.auth.uid,action:'saveSiteText',record:ref.path,keys:Object.keys(values).length,at:now()});
    await batch.commit();
    return {saved:Object.keys(values).length};
  }
  if(input.action==='stats'){
    const total=async query=>(await query.count().get()).data().count;
    const roleDocs=(await db.collection('roles').limit(200).get()).docs.map(d=>d.data());
    const result={openRoles:roleDocs.filter(available).length,draftRoles:roleDocs.filter(r=>r.published!==true).length,
      publishedContent:await total(db.collection('content').where('published','==',true)),draftContent:await total(db.collection('content').where('published','==',false))};
    if(request.auth.token.admin===true){
      result.newInquiries=await total(db.collection('inquiries').where('status','==','new'));
      result.newApplications=await total(db.collection('applications').where('status','==','new'));
      const recent=await db.collection('audit').orderBy('at','desc').limit(8).get();
      result.recent=recent.docs.map(d=>{const {action,record,at}=d.data();return {action,record,at}});
    }
    return result;
  }
  if(input.action==='saveRole'){
    const data=parse(role,input.role);
    await change(db.collection('roles').doc(data.slug),{...data,updatedAt:now()});
    return {saved:true};
  }
  if(input.action==='roles'){
    return {rows:(await db.collection('roles').orderBy('updatedAt','desc').limit(100).get()).docs.map(d=>d.data())};
  }
  if(input.action==='review'){
    const item=parse(review,input);
    const batch=db.batch(),ref=db.collection(item.collection).doc(item.id);
    batch.update(ref,{status:item.status,reviewedBy:request.auth.uid,updatedAt:now()});
    batch.create(db.collection('audit').doc(),{actor:request.auth.uid,action:'review',record:ref.path,at:now()});
    await batch.commit();
    return {saved:true};
  }
  if(input.action==='list'){
    const name=parse(queue,input.collection);
    const snapshot=await db.collection(name).orderBy('createdAt','desc').limit(100).get();
    return {rows:snapshot.docs.map(d=>{
      const {key,name,email,role,company,brief,service,kind,status,createdAt,phone,size,timeline,scanStatus}=d.data();
      return {key,name,email,role:role??null,company:company??null,brief:brief??null,service:service??null,kind:kind??null,
        phone:phone??null,size:size??null,timeline:timeline??null,scanStatus:scanStatus??null,status,createdAt};
    })};
  }
  fail('invalid-argument','Unknown action.');
});
export const dispatchMail=onSchedule({region,schedule:'every 5 minutes',secrets:[mailSecret]},async()=>{
  if(!process.env.MAIL_FROM||!process.env.STAFF_MAILBOX)return;
  const batch=await db.collection('notifications').orderBy('createdAt').limit(40).get();
  for(const doc of batch.docs){
    if(Date.now()-Date.parse(doc.get('createdAt'))>=86400000){
      await db.collection('notificationFailures').doc(doc.id).set({reason:'Delivery window expired',createdAt:now()});
      await doc.ref.delete();continue;
    }
    const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{
      Authorization:'Bearer '+mailSecret.value(),'Content-Type':'application/json','Idempotency-Key':'intake-'+doc.id
    },body:JSON.stringify({from:process.env.MAIL_FROM,to:[process.env.STAFF_MAILBOX],subject:'New A&H submission',
      text:'Open the staff dashboard to review '+doc.get('collection')+' reference '+doc.id+'.'})});
    if(response.ok)await doc.ref.delete();
  }
});
export const purgeExpired=onSchedule({region,schedule:'every 24 hours'},async()=>{
  for(const name of ['inquiries','applications','rateWindows','notifications']){
    const batch=await db.collection(name).where('expiresAt','<=',Timestamp.now()).limit(400).get();
    for(const doc of batch.docs){
      const path=doc.get('resumePath');
      if(path)await getStorage().bucket().file(path).delete({ignoreNotFound:true});
      await doc.ref.delete();
    }
  }
});

export const scanResume=onDocumentCreated({document:'applications/{id}',region,retry:true},async event=>{
  const doc=await event.data?.ref.get();
  if(!doc?.exists||doc.get('scanStatus')!=='pending')return;
  const [bytes]=await getStorage().bucket().file(doc.get('resumePath')).download();
  const result=await scan(bytes);
  await doc.ref.update({scanStatus:result});
});

export const signPublicImage=onCall({...callable,secrets:[cloudinarySecret]},async request=>{
  staff(request);
  const cloud=process.env.CLOUDINARY_CLOUD_NAME,apiKey=process.env.CLOUDINARY_API_KEY;
  if(!cloud||!apiKey||!process.env.CLOUDINARY_UPLOAD_PRESET)fail('failed-precondition','Public media is unavailable.');
  const params={overwrite:'false',public_id:'ah-public/'+randomUUID(),timestamp:String(Math.floor(Date.now()/1000)),upload_preset:process.env.CLOUDINARY_UPLOAD_PRESET};
  const message=Object.entries(params).sort(([a],[b])=>a.localeCompare(b)).map(([key,value])=>key+'='+value).join('&');
  return {url:'https://api.cloudinary.com/v1_1/'+encodeURIComponent(cloud)+'/image/upload',
    params:{...params,api_key:apiKey,signature:createHash('sha256').update(message+cloudinarySecret.value()).digest('hex')}};
});
