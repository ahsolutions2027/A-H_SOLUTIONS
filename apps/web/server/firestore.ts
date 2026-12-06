import {accessToken,serviceAccount} from './google';

type Json=Record<string,unknown>;
type FsValue=Record<string,unknown>;

export function toValue(value:unknown):FsValue{
  if(value===null||value===undefined)return {nullValue:null};
  if(typeof value==='boolean')return {booleanValue:value};
  if(typeof value==='number')return Number.isInteger(value)?{integerValue:String(value)}:{doubleValue:value};
  if(typeof value==='string')return {stringValue:value};
  if(Array.isArray(value))return {arrayValue:{values:value.map(toValue)}};
  return {mapValue:{fields:toFields(value as Json)}};
}
export function toFields(data:Json):Record<string,FsValue>{
  const fields:Record<string,FsValue>={};
  for(const [key,value] of Object.entries(data))if(value!==undefined)fields[key]=toValue(value);
  return fields;
}
export function fromValue(value:FsValue):unknown{
  if('stringValue' in value)return value.stringValue;
  if('integerValue' in value)return Number(value.integerValue);
  if('doubleValue' in value)return value.doubleValue;
  if('booleanValue' in value)return value.booleanValue;
  if('timestampValue' in value)return value.timestampValue;
  if('nullValue' in value)return null;
  if('arrayValue' in value)return ((value.arrayValue as {values?:FsValue[]}).values??[]).map(fromValue);
  if('mapValue' in value)return fromFields((value.mapValue as {fields?:Record<string,FsValue>}).fields??{});
  return null;
}
export function fromFields(fields:Record<string,FsValue>):Json{
  return Object.fromEntries(Object.entries(fields).map(([key,value])=>[key,fromValue(value)]));
}

/** Set FIRESTORE_LOG=1 to print the billed reads and writes of every call (an empty query still costs one read). */
function meter(kind:'read'|'write',count:number,what:string){
  if(process.env.FIRESTORE_LOG==='1')console.log('[fs]',kind,count,what);
}

/** Thrown when a write targets a record that does not exist (for example one the 30-day clean-up already removed). */
export class NotFoundError extends Error{constructor(){super('Record not found.')}}

async function base(){
  const sa=await serviceAccount();
  if(!sa)throw new Error('Service account is not configured.');
  const root='projects/'+sa.project_id+'/databases/(default)/documents';
  return {root,url:'https://firestore.googleapis.com/v1/'+root};
}
async function call(path:string,body?:unknown,method=body===undefined?'GET':'POST'){
  const {url}=await base();
  const response=await fetch(url+path,{method,headers:{Authorization:'Bearer '+await accessToken(),'Content-Type':'application/json'},
    ...(body===undefined?{}:{body:JSON.stringify(body)}),signal:AbortSignal.timeout(10000)});
  if(response.status===404)return null;
  if(!response.ok)throw new Error('Firestore '+response.status+': '+(await response.text()).slice(0,200));
  return response.json();
}

export async function getDoc(path:string):Promise<Json|null>{
  const doc=await call('/'+path) as {fields?:Record<string,FsValue>}|null;
  meter('read',1,'get '+path);
  return doc?fromFields(doc.fields??{}):null;
}

type Query={collection:string;where?:{field:string;op:'EQUAL'|'LESS_THAN';value:unknown};orderBy?:{field:string;direction:'ASCENDING'|'DESCENDING'};limit?:number};
function structured(query:Query){
  return {from:[{collectionId:query.collection}],
    ...(query.where?{where:{fieldFilter:{field:{fieldPath:query.where.field},op:query.where.op,value:toValue(query.where.value)}}}:{}),
    ...(query.orderBy?{orderBy:[{field:{fieldPath:query.orderBy.field},direction:query.orderBy.direction}]}:{}),
    ...(query.limit?{limit:query.limit}:{})};
}
export async function listDocs(query:Query):Promise<Json[]>{
  const rows=await call(':runQuery',{structuredQuery:structured(query)}) as {document?:{name?:string;fields?:Record<string,FsValue>}}[]|null;
  meter('read',Math.max(1,(rows??[]).filter(row=>row.document).length),'query '+query.collection);
  // _id is the document's id in the database, for records that do not store their own key.
  return (rows??[]).flatMap(row=>row.document?[{...fromFields(row.document.fields??{}),_id:String(row.document.name??'').split('/').pop()??''}]:[]);
}
export async function countDocs(query:Omit<Query,'orderBy'|'limit'>):Promise<number>{
  const rows=await call(':runAggregationQuery',{structuredAggregationQuery:{structuredQuery:structured(query),aggregations:[{alias:'n',count:{}}]}}) as {result?:{aggregateFields?:{n?:{integerValue?:string}}}}[]|null;
  const total=Number(rows?.[0]?.result?.aggregateFields?.n?.integerValue??0);
  meter('read',Math.max(1,Math.ceil(total/1000)),'count '+query.collection);
  return total;
}

export type Write=
  |{kind:'set';path:string;data:Json}
  |{kind:'create';path:string;data:Json}
  |{kind:'delete';path:string}
  |{kind:'patch';path:string;data:Json;mustExist?:boolean}
  |{kind:'patchMap';path:string;map:string;entries:Record<string,string|null>;data:Json};

const quote=(segment:string)=>/^[A-Za-z_][A-Za-z0-9_]*$/.test(segment)?segment:'`'+segment.replace(/[`\\]/g,'\\$&')+'`';

/** Atomic multi-document write. patchMap merges single keys into a map field and deletes keys whose value is null. */
export async function commit(writes:Write[]){
  const {root}=await base();
  const body=writes.map(write=>{
    const name=root+'/'+write.path;
    if(write.kind==='set')return {update:{name,fields:toFields(write.data)}};
    if(write.kind==='delete')return {delete:name};
    if(write.kind==='create')return {update:{name,fields:toFields(write.data)},currentDocument:{exists:false}};
    if(write.kind==='patch')return {update:{name,fields:toFields(write.data)},updateMask:{fieldPaths:Object.keys(write.data).map(quote)},...(write.mustExist?{currentDocument:{exists:true}}:{})};
    const live:Record<string,string>={};
    for(const [key,value] of Object.entries(write.entries))if(value!==null)live[key]=value;
    return {update:{name,fields:{...toFields(write.data),[write.map]:{mapValue:{fields:toFields(live)}}}},
      updateMask:{fieldPaths:[...Object.keys(write.data).map(quote),...Object.keys(write.entries).map(key=>quote(write.map)+'.'+quote(key))]}};
  });
  const result=await call(':commit',{writes:body});
  // A missing record answers 404, which reads treat as "nothing there" but a write must never report as saved.
  if(result===null)throw new NotFoundError();
  meter('write',body.length,'commit '+writes.map(w=>w.kind+' '+w.path.split('/')[0]).join(', '));
}
