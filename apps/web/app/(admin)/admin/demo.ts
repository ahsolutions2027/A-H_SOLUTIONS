// Preview-only backend (NEXT_PUBLIC_ADMIN_DEMO=1). Lets the dashboard be tried without a Firebase project; data lives in this browser.
type Json=Record<string,unknown>;
const KEY='ah-admin-demo-v1';
const day=86400000;
function load():{values:Record<string,string>;roles:Json[];audit:Json[]}{
  try{const raw=localStorage.getItem(KEY);if(raw)return JSON.parse(raw)}catch{}
  const roles=[
    {slug:'fintech-kyc-verification-specialist',title:'Fintech KYC Verification Specialist',location:'Karan Nagar, Srinagar',summary:'Verify merchant onboarding documents against KYC rules.',responsibilities:'Review KYC documents\nFlag exceptions\nUpdate the daily log',requirements:'Graduate\nAttention to detail\nEnglish and Hindi',closesAt:new Date(Date.now()+30*day).toISOString(),published:true,category:'ops',badge:'OPERATIONS · FULL-TIME',updatedAt:new Date().toISOString()},
    {slug:'floor-qa-lead',title:'Floor QA Lead',location:'Karan Nagar, Srinagar',summary:'Calibrate call quality and coach agents.',responsibilities:'Score calls\nRun calibration',requirements:'3+ years QA',closesAt:new Date(Date.now()+12*day).toISOString(),published:false,category:'qa',badge:'QUALITY · LEADERSHIP',updatedAt:new Date().toISOString()}
  ];
  return {values:{},roles,audit:[]};
}
function persist(state:ReturnType<typeof load>){try{localStorage.setItem(KEY,JSON.stringify(state))}catch{}}
const inquiries=[{key:'1',name:'Priya Sharma',company:'Northwind Finance',email:'priya@example.com',phone:'+91 98100 00000',service:'BFSI',size:'25 seats',timeline:'Next month',brief:'We need a loan pre-screening desk for two shifts.',kind:'quote',status:'new',createdAt:new Date().toISOString()}];
const applications=[{key:'2',name:'Imran Wani',email:'imran@example.com',role:'fintech-kyc-verification-specialist',status:'in-review',scanStatus:'clean',createdAt:new Date().toISOString()}];

export async function demoStaff(input:Json):Promise<unknown>{
  const state=load();
  const log=(action:string,record:string)=>{state.audit.unshift({action,record,at:new Date().toISOString()});state.audit=state.audit.slice(0,20);persist(state)};
  switch(input.action){
    case 'siteText':return {values:state.values,updatedAt:null};
    case 'saveSiteText':{
      const values=input.values as Record<string,string|null>;
      for(const [key,value] of Object.entries(values)){if(value&&value.trim())state.values[key]=value.trim();else delete state.values[key]}
      log('saveSiteText','site/text');persist(state);return {saved:Object.keys(values).length};
    }
    case 'roles':return {rows:state.roles};
    case 'saveRole':{
      const role={...(input.role as Json&{slug:string}),updatedAt:new Date().toISOString()};
      state.roles=[role,...state.roles.filter(r=>r.slug!==role.slug)];
      log('saveRole','roles/'+String(role.slug));persist(state);return {saved:true};
    }
    case 'stats':return {openRoles:state.roles.filter(r=>r.published&&Date.parse(String(r.closesAt))>Date.now()).length,draftRoles:state.roles.filter(r=>!r.published).length,publishedContent:0,draftContent:0,newInquiries:inquiries.filter(r=>r.status==='new').length,newApplications:applications.filter(r=>r.status==='new').length,recent:state.audit};
    case 'list':return {rows:input.collection==='applications'?applications:inquiries};
    case 'review':return {saved:true};
    default:return {};
  }
}
