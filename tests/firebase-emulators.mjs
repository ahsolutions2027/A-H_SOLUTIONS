// Run only against the named local demo project. All records are synthetic.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {initializeApp} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
const project='demo-ah-solutions';
process.env.FIREBASE_AUTH_EMULATOR_HOST='127.0.0.1:9099';
initializeApp({projectId:project});
const base='http://127.0.0.1:5001/'+project+'/us-central1/';
async function post(name,data,token){
  const res=await fetch(base+name,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify({data})});
  return {status:res.status,...await res.json()};
}
const account={email:'qa-'+randomUUID()+'@example.invalid',password:randomUUID()};
const auth=getAuth(), user=await auth.createUser(account);
async function login(){
  const res=await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...account,returnSecureToken:true})});
  return (await res.json()).idToken;
}
assert.equal((await post('staffDesk',{action:'roles'})).status,401);
assert.equal((await post('staffDesk',{action:'list',collection:'inquiries'},await login())).status,403);
await auth.setCustomUserClaims(user.uid,{admin:true});
const token=await login();
const slug='qa-'+randomUUID();
const job={slug,title:'Test coordinator',location:'Test site',summary:'Synthetic role',requirements:'Test requirement',responsibilities:'Test duty',published:false,closesAt:new Date(Date.now()+86400000).toISOString()};
assert.equal((await post('staffDesk',{action:'saveRole',role:job},token)).status,200);
const catalog=async()=>await (await fetch(base+'catalog')).json();
assert.equal((await catalog()).roles.some(r=>r.slug===slug),false);
assert.equal((await post('staffDesk',{action:'saveRole',role:{...job,published:true}},token)).status,200);
assert((await catalog()).roles.some(r=>r.slug===slug));
const siteKey='home-qa'+randomUUID().slice(0,6);
assert.equal((await post('staffDesk',{action:'saveSiteText',values:{'../bad':'x'}},token)).status,400);
assert.equal((await post('staffDesk',{action:'saveSiteText',values:{[siteKey]:'Edited wording'}},token)).status,200);
const siteValues=async()=>(await (await fetch(base+'catalog?kind=site')).json()).values;
assert.equal((await siteValues())[siteKey],'Edited wording');
assert.equal((await post('staffDesk',{action:'siteText'},token)).result.values[siteKey],'Edited wording');
assert.equal((await post('staffDesk',{action:'saveSiteText',values:{[siteKey]:null}},token)).status,200);
assert.equal(siteKey in await siteValues(),false);
assert.equal((await post('staffDesk',{action:'stats'},token)).status,200);
const lead={key:randomUUID(),name:'Test',email:'test@example.invalid',company:'Synthetic',phone:'0000000000',service:'Banking',size:'Small',timeline:'Flexible',brief:'Test brief',kind:'quote',consent:'yes'};
assert.equal((await post('submitInquiry',{...lead,email:'bad'})).status,400);
for(let i=0;i<2;i++){const response=await post('submitInquiry',lead);assert.equal(response.status,200,JSON.stringify(response));assert.equal(response.result.reference,lead.key)}
assert.equal((await post('submitInquiry',{...lead,name:'Different'})).status,409);
const applicant={key:randomUUID(),role:slug,name:'Example',email:'example@example.invalid',consent:true,pdf:Buffer.from('%PDF-1.4\n%%EOF').toString('base64')};
assert.equal((await post('submitApplication',{...applicant,pdf:Buffer.from('invalid file').toString('base64')})).status,400);
const receipt=await post('submitApplication',applicant);assert.equal(receipt.status,200,JSON.stringify(receipt));
assert.equal((await post('submitApplication',applicant)).result.reference,applicant.key);
assert.equal((await post('staffDesk',{action:'resume',id:applicant.key},token)).status,400);
assert.equal((await post('staffDesk',{action:'review',collection:'applications',id:applicant.key,status:'in-review'},token)).status,200);
const entries=(await post('staffDesk',{action:'list',collection:'applications'},token)).result.rows;
assert.equal(entries.find(e=>e.key===applicant.key).status,'in-review');
for(const collection of ['inquiries','applications','audit']){
 const res=await fetch('http://127.0.0.1:8080/v1/projects/'+project+'/databases/(default)/documents/'+collection);
 assert.equal(res.status,403);
}
const storage=await fetch('http://127.0.0.1:9199/v0/b/'+project+'.appspot.com/o?prefix=quarantine%2F');
assert([401,403].includes(storage.status));
const page={section:'projects',slug,title:'Synthetic project',summary:'Example summary',body:'Example body',published:false,imageId:'',alt:''};
await post('staffDesk',{action:'saveContent',entry:page},token);
const content=async()=>(await (await fetch(base+'catalog?kind=content')).json()).entries;
assert(!(await content()).some(item=>item.slug===slug));
assert.equal((await post('staffDesk',{action:'saveContent',entry:{...page,published:true}},token)).status,200);
assert((await content()).some(item=>item.slug===slug));
await post('staffDesk',{action:'saveContent',entry:page},token);
await post('staffDesk',{action:'saveRole',role:job},token);
await auth.deleteUser(user.uid);
console.log('Passed: authentication, claims, draft visibility, job and project publishing, website text edits and reset, dashboard stats, intake validation, duplicate/conflict handling, quarantined PDF intake, private download gating, review updates and database/storage rules.');
