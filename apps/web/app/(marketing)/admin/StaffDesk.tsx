'use client';
import {ContentEditor} from './ContentEditor';
import {useEffect,useState} from 'react';
import {onIdTokenChanged,signInWithEmailAndPassword,signOut,type User} from 'firebase/auth';
import {callFirebase,configured,firebaseClient} from '../../../firebase-client';
type Queue='content'|'roles'|'inquiries'|'applications';
type Row=Record<string,string>;
const fields=['slug','title','location','summary','responsibilities','requirements','closesAt'] as const;
export function StaffDesk(){
  const [user,setUser]=useState<User|null>(null);
  const [access,setAccess]=useState(false);
  const [admin,setAdmin]=useState(false);
  const [loading,setLoading]=useState(true);
  const [tab,setTab]=useState<Queue>('roles');
  const [rows,setRows]=useState<Row[]>([]);
  const [editing,setEditing]=useState<Row>({});
  const [revision,refresh]=useState(0);
  const [message,setMessage]=useState('');
  useEffect(()=>{
    if(!configured){setLoading(false);return}
    try{return onIdTokenChanged(firebaseClient().auth,async next=>{
      setAccess(false);setRows([]);setUser(next);
      try{if(next){const claims=(await next.getIdTokenResult()).claims;setAdmin(claims.admin===true);setAccess(claims.admin===true||claims.editor===true)}}
      catch{setMessage('Unable to verify staff access.')}
      finally{setLoading(false)}
    })}catch{setMessage('Staff sign-in requires Firebase App Check configuration.');setLoading(false)}
  },[]);
  useEffect(()=>{
    let current=true;setRows([]);
    if(access&&tab!=='content')callFirebase<{rows:Row[]}>('staffDesk',{action:tab==='roles'?'roles':'list',collection:tab})
      .then(result=>{if(current)setRows(result.rows)}).catch(()=>{if(current)setMessage('Unable to load records.')});
    return ()=>{current=false};
  },[tab,revision,access]);
  async function save(data:unknown){
    try{await callFirebase('staffDesk',data);refresh(v=>v+1);setEditing({});setMessage('Changes saved.')}
    catch{setMessage('Unable to save. Check the fields and your permissions.')}
  }
  if(!configured)return <p>Staff sign-in is available once the site is connected to its Firebase project.</p>;
  if(loading)return <p role="status">Checking your session…</p>;
  return <><p role="status">{message}</p>{!user?<form onSubmit={async e=>{
    e.preventDefault();const data=new FormData(e.currentTarget);
    try{await signInWithEmailAndPassword(firebaseClient().auth,String(data.get('email')),String(data.get('password')));setMessage('')}
    catch{setMessage('Unable to sign in with these credentials.')}
  }}><label>Staff email<input name="email" type="email" autoComplete="username" required/></label>
    <label>Password<input name="password" type="password" autoComplete="current-password" required/></label><button className="pill">Sign in</button></form>:<>
    <button onClick={()=>void signOut(firebaseClient().auth)}>Sign out</button>
    {!access?<p>Your account requires staff access.</p>:<><nav className="staff-tabs" aria-label="Staff sections">{(['roles','content','inquiries','applications'] as const).filter(item=>admin||item==='roles'||item==='content').map(item=><button key={item} aria-pressed={tab===item} onClick={()=>{setTab(item);setMessage('')}}>{item}</button>)}</nav>
    {tab==='content'?<ContentEditor/>:<><h2>{tab==='roles'?'Job postings':tab==='inquiries'?'Client inquiries':'Job applications'}</h2>
    {rows.length===0&&<p>No records to show.</p>}
    {rows.map(row=><article className="staff-row" key={row.slug??row.key}><h3>{row.title??row.name}</h3>
      {tab==='roles'?<button onClick={()=>setEditing(row)}>Edit role</button>:<>
      <p>{[row.company,row.role,row.kind,row.service,row.size,row.timeline].filter(Boolean).join(' · ')}</p>
      <p>{row.email} {row.phone}</p><p>{row.brief}</p>
      {row.scanStatus==='clean'&&<button onClick={async()=>{try{const {url}=await callFirebase<{url:string}>('staffDesk',{action:'resume',id:row.key});location.assign(url)}catch{setMessage('Unable to retrieve the résumé.')}}}>Download reviewed PDF</button>}
      {row.scanStatus&&<p>Résumé scan · {row.scanStatus}</p>}
      <label>Review status<select value={row.status} onChange={e=>void save({action:'review',collection:tab,id:row.key,status:e.target.value})}>
        {['new','in-review','closed'].map(s=><option key={s}>{s}</option>)}</select></label></>}</article>)}
    {tab==='roles'&&<form key={JSON.stringify(editing)} onSubmit={e=>{e.preventDefault();const data=new FormData(e.currentTarget);
      void save({action:'saveRole',role:{...Object.fromEntries(data),closesAt:new Date(String(data.get('closesAt'))+'T23:59:59Z').toISOString(),published:data.has('published')}})}}>
      <h3>{editing.slug?'Edit posting':'New posting'}</h3>
      {fields.map(name=><label key={name}>{name==='closesAt'?'Closing date (UTC)':name}{['summary','requirements','responsibilities'].includes(name)?
        <textarea name={name} defaultValue={editing[name]??''} required/>:
        <input name={name} type={name==='closesAt'?'date':'text'} defaultValue={name==='closesAt'?editing[name]?.slice(0,10):editing[name]} readOnly={name==='slug'&&!!editing.slug} required/>}</label>)}
      <label><span><input type="checkbox" name="published" defaultChecked={Boolean(editing.published)}/> Publish this opening</span></label>
      <button className="pill">Save role</button>{editing.slug&&<button type="button" onClick={()=>setEditing({})}>Cancel editing</button>}</form>}</>}</>}</>}</>;
}
