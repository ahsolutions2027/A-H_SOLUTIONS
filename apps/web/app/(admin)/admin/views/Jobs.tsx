'use client';
import {useCallback,useEffect,useState} from 'react';
import {staff,type Notify,type Role} from '../api';

const blank:Role={slug:'',title:'',location:'Karan Nagar, Srinagar',summary:'',responsibilities:'',requirements:'',closesAt:'',published:false,category:'ops',badge:''};
const slugify=(text:string)=>text.toLowerCase().replace(/&/g,' and ').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,80);
const state=(role:Role)=>!role.published?['Draft','']:Date.parse(role.closesAt)>Date.now()?['Live','ok']:['Closed','warn'];

export function Jobs({notify}:{notify:Notify}){
  const [roles,setRoles]=useState<Role[]|null>(null);
  const [draft,setDraft]=useState<Role|null>(null);
  const [isNew,setIsNew]=useState(false);
  const [busy,setBusy]=useState(false);
  const load=useCallback(()=>{staff<{rows:Role[]}>({action:'roles'}).then(r=>setRoles(r.rows)).catch(()=>{setRoles([]);notify('Unable to load job postings.','error')})},[notify]);
  useEffect(load,[load]);

  const set=(patch:Partial<Role>)=>setDraft(prev=>prev&&{...prev,...patch});
  const edit=(role:Role)=>{setDraft({...blank,...role});setIsNew(false)};
  const create=()=>{
    const week=new Date(Date.now()+30*86400000).toISOString().slice(0,10);
    setDraft({...blank,closesAt:week+'T23:59:59.000Z'});setIsNew(true);
  };
  async function submit(event:React.FormEvent){
    event.preventDefault();
    if(!draft)return;
    setBusy(true);
    try{
      const {updatedAt:_ignored,...role}=draft;
      await staff({action:'saveRole',role:{...role,category:role.category==='qa'?'qa':'ops',badge:role.badge??''}});
      notify(draft.published?'Job saved and live on the Careers page.':'Job saved as a draft.');
      setDraft(null);load();
    }catch{notify('Unable to save. Check every field (summary, duties and requirements are required).','error')}
    finally{setBusy(false)}
  }

  return <>
    <section className="card">
      <div className="row"><div className="grow"><h2>Job postings</h2><p className="sub">Live postings appear on the Careers page automatically and disappear after their closing date.</p></div>
        <button className="btn primary" onClick={create}>+ New job</button></div>
    </section>
    {roles===null?<p className="sub" role="status">Loading…</p>:roles.length===0?<div className="empty">No job postings yet. Create the first one.</div>:
    <div className="jobs">{roles.map(role=>{
      const [label,tone]=state(role);
      return <article className="job" key={role.slug}>
        <div className="grow"><div className="row" style={{gap:8}}><h3>{role.title}</h3><span className={'chip '+tone}>{label}</span></div>
          <p>{role.location} · closes {new Date(role.closesAt).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})}</p></div>
        <div className="row">
          {label==='Live'&&<a className="btn sm" href={'/careers/'+role.slug} target="_blank" rel="noreferrer">View ↗</a>}
          <button className="btn sm dark" onClick={()=>edit(role)}>Edit</button>
        </div>
      </article>;
    })}</div>}

    {draft&&<div className="drawer-back" onMouseDown={e=>{if(e.target===e.currentTarget&&!busy)setDraft(null)}}>
      <form className="drawer" onSubmit={submit} aria-label={isNew?'New job':'Edit job'}>
        <div className="row"><h2 className="grow">{isNew?'New job posting':'Edit job posting'}</h2><button type="button" className="btn sm" onClick={()=>setDraft(null)}>Close</button></div>
        <div className="card form-grid">
          <label className="lbl wide">Job title<input type="text" required maxLength={150} value={draft.title} onChange={e=>set({title:e.target.value,...(isNew?{slug:slugify(e.target.value)}:{})})}/></label>
          <label className="lbl">Web address<small>/careers/{draft.slug||'job-title'}</small><input type="text" required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={100} value={draft.slug} readOnly={!isNew} onChange={e=>set({slug:slugify(e.target.value)})}/></label>
          <label className="lbl">Location<input type="text" required maxLength={150} value={draft.location} onChange={e=>set({location:e.target.value})}/></label>
          <label className="lbl">Label on the card<small>e.g. OPERATIONS · FULL-TIME</small><input type="text" maxLength={60} value={draft.badge??''} onChange={e=>set({badge:e.target.value.toUpperCase()})}/></label>
          <label className="lbl">Filter group<select value={draft.category==='qa'?'qa':'ops'} onChange={e=>set({category:e.target.value})}><option value="ops">Operations</option><option value="qa">Quality &amp; Training</option></select></label>
          <label className="lbl wide">About the role<small>A short introduction candidates see first</small><textarea required rows={4} maxLength={1200} value={draft.summary} onChange={e=>set({summary:e.target.value})}/></label>
          <label className="lbl wide">What they will do<small>One duty per line</small><textarea required rows={6} maxLength={5000} value={draft.responsibilities} onChange={e=>set({responsibilities:e.target.value})}/></label>
          <label className="lbl wide">What you look for<small>One requirement per line</small><textarea required rows={6} maxLength={5000} value={draft.requirements} onChange={e=>set({requirements:e.target.value})}/></label>
          <label className="lbl">Applications close (UTC)<input type="date" required value={draft.closesAt.slice(0,10)} onChange={e=>set({closesAt:e.target.value?new Date(e.target.value+'T23:59:59Z').toISOString():''})}/></label>
          <label className="switch wide"><input type="checkbox" checked={draft.published} onChange={e=>set({published:e.target.checked})}/>{draft.published?'Published: visible on the Careers page':'Draft: only staff can see it'}</label>
        </div>
        <div className="row"><button className="btn primary" disabled={busy}>{busy?'Saving…':'Save job'}</button><button type="button" className="btn" onClick={()=>setDraft(null)} disabled={busy}>Cancel</button></div>
      </form>
    </div>}
  </>;
}
