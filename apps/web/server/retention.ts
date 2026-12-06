import {randomUUID} from 'node:crypto';
import {commit,listDocs,type Write} from './firestore';

/** Applications are personal data and the database has a free-plan size limit: anything older than this is deleted. */
export const RETENTION_DAYS=30;
/** The activity log keeps six months; older entries only add storage. */
export const AUDIT_DAYS=180;
const del=(collection:string,id:string):Write=>({kind:'delete',path:collection+'/'+id});

/** Deletes applications (and their résumés) older than RETENTION_DAYS, plus expired rate-limit counters. Safe to run any time. */
export async function purgeExpired(){
  const cutoff=new Date(Date.now()-RETENTION_DAYS*86_400_000).toISOString();
  let applications=0,counters=0;
  for(let round=0;round<10;round++){
    const old=await listDocs({collection:'applications',where:{field:'createdAt',op:'LESS_THAN',value:cutoff},limit:200});
    if(!old.length)break;
    await commit(old.flatMap(doc=>{const id=String(doc._id);return [del('applications',id),del('applicationFiles',id)]}));
    applications+=old.length;
    if(old.length<200)break;
  }
  const stale=await listDocs({collection:'rate',where:{field:'expiresAt',op:'LESS_THAN',value:new Date().toISOString()},limit:400});
  if(stale.length){await commit(stale.map(doc=>del('rate',String(doc._id))));counters=stale.length}
  let history=0;
  const oldLog=await listDocs({collection:'audit',where:{field:'at',op:'LESS_THAN',value:new Date(Date.now()-AUDIT_DAYS*86_400_000).toISOString()},limit:400});
  if(oldLog.length){await commit(oldLog.map(doc=>del('audit',String(doc._id))));history=oldLog.length}
  if(applications||counters)await commit([{kind:'create',path:'audit/'+randomUUID(),data:{actor:'system',action:'purge',record:'applications',at:new Date().toISOString(),applications,counters,days:RETENTION_DAYS}}]);
  return {applications,counters,history,days:RETENTION_DAYS};
}
