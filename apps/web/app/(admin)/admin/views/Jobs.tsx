'use client';
import {useCallback,useEffect,useState} from 'react';
import {staff,type Notify,type Role} from '../api';
import {Icon} from '../Icon';
import {Confirm,Drawer,Empty,PageHead,slugify} from '../ui';

const blank:Role={slug:'',title:'',location:'Karan Nagar, Srinagar',summary:'',responsibilities:'',requirements:'',closesAt:'',published:false,category:'ops',badge:''};
const status=(r:Role):[string,string]=>!r.published?['Draft','']:Date.parse(r.closesAt)>Date.now()?['Live','ok']:['Closed','warn'];
const fmt=(iso:string)=>new Date(iso).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});

export function Jobs({notify}:{notify:Notify}){
  const [roles,setRoles]=useState<Role[]|null>(null);
  const [draft,setDraft]=useState<Role|null>(null),[isNew,setIsNew]=useState(false);
  const [remove,setRemove]=useState<Role|null>(null),[busy,setBusy]=useState(false);
  const load=useCallback(()=>{staff<{rows:Role[]}>({action:'roles'}).then(r=>setRoles(r.rows)).catch(()=>{setRoles([]);notify('Unable to load job postings.','error')})},[notify]);
  useEffect(load,[load]);
  const set=(patch:Partial<Role>)=>setDraft(prev=>prev&&{...prev,...patch});
  const create=()=>{setDraft({...blank,closesAt:new Date(Date.now()+30*86400000).toISOString().slice(0,10)+'T23:59:59.000Z'});setIsNew(true)};
  async function submit(e:React.FormEvent){
    e.preventDefault();
    if(!draft)return;
    setBusy(true);
    try{
      const {updatedAt:_u,...role}=draft;
      await staff({action:'saveRole',role:{...role,category:role.category==='qa'?'qa':'ops',badge:role.badge??''}});
      notify(draft.published?'Job saved and live on the Careers page.':'Job saved as a draft.');
      setDraft(null);load();
    }catch{notify('Unable to save. Summary, duties and requirements are all required.','error')}finally{setBusy(false)}
  }
  async function del(){
    if(!remove)return;setBusy(true);
    try{await staff({action:'deleteRole',slug:remove.slug});notify('Job removed.');setRemove(null);load()}
    catch{notify('Unable to delete the job.','error')}finally{setBusy(false)}
  }
  return <>
    <PageHead title="Careers" text="Job openings shown on the Careers page. Each live job gets its own page with an application form."><button className="btn gold" onClick={create}><Icon name="plus"/>New job</button></PageHead>
    <div className="panel">
      {roles===null?<div className="panel-pad stack">{[1,2,3].map(i=><div key={i} className="skeleton" style={{height:52}}/>)}</div>:roles.length===0?<Empty title="No jobs yet" text="Create the first opening and publish it to show it on the Careers page."><button className="btn gold" onClick={create}><Icon name="plus"/>New job</button></Empty>:
      <div className="table-wrap"><table className="table"><thead><tr><th>Role</th><th className="hide-sm">Location</th><th className="hide-sm">Closes</th><th>Status</th><th style={{width:210}}/></tr></thead><tbody>
        {roles.map(r=>{const [label,tone]=status(r);return <tr key={r.slug}>
          <td><div className="cell-title"><b>{r.title}</b><span>/careers/{r.slug}</span></div></td>
          <td className="hide-sm">{r.location}</td><td className="hide-sm">{fmt(r.closesAt)}</td><td><span className={'badge '+tone}>{label}</span></td>
          <td><div className="row nowrap" style={{justifyContent:'flex-end',gap:6}}>
            {label==='Live'&&<a className="btn sm ghost" href={'/careers/'+r.slug} target="_blank" rel="noreferrer"><Icon name="external" size={15}/>View</a>}
            <button className="btn sm" onClick={()=>{setDraft({...blank,...r});setIsNew(false)}}><Icon name="edit" size={15}/>Edit</button>
            <button className="btn sm danger" onClick={()=>setRemove(r)} aria-label={'Delete '+r.title}><Icon name="trash" size={15}/></button></div></td>
        </tr>})}
      </tbody></table></div>}
    </div>
    {draft&&<Drawer title={isNew?'New job':'Edit job'} onClose={()=>setDraft(null)} foot={<><button className="btn gold lg" form="job-form" disabled={busy}>{busy?'Saving…':'Save job'}</button><button className="btn lg" onClick={()=>setDraft(null)} disabled={busy}>Cancel</button></>}>
      <form id="job-form" onSubmit={submit} className="panel panel-pad stack"><div className="form-grid">
        <div className="field wide"><label>Job title</label><input className="input" required maxLength={150} value={draft.title} onChange={e=>set({title:e.target.value,...(isNew?{slug:slugify(e.target.value)}:{})})}/></div>
        <div className="field"><label>Web address</label><input className="input" required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={100} value={draft.slug} readOnly={!isNew} onChange={e=>set({slug:slugify(e.target.value)})}/><span className="hint">/careers/{draft.slug||'job-title'}</span></div>
        <div className="field"><label>Location</label><input className="input" required maxLength={150} value={draft.location} onChange={e=>set({location:e.target.value})}/></div>
        <div className="field"><label>Card label</label><input className="input" maxLength={60} value={draft.badge??''} onChange={e=>set({badge:e.target.value.toUpperCase()})} placeholder="OPERATIONS · FULL-TIME"/></div>
        <div className="field"><label>Filter group</label><select className="select" value={draft.category==='qa'?'qa':'ops'} onChange={e=>set({category:e.target.value})}><option value="ops">Operations</option><option value="qa">Quality &amp; Training</option></select></div>
        <div className="field wide"><label>About the role</label><textarea className="textarea" required rows={4} maxLength={1200} value={draft.summary} onChange={e=>set({summary:e.target.value})}/><span className="hint">First paragraph becomes the lead. Separate paragraphs with a blank line.</span></div>
        <div className="field wide"><label>What they will do</label><textarea className="textarea" required rows={6} maxLength={5000} value={draft.responsibilities} onChange={e=>set({responsibilities:e.target.value})}/><span className="hint">One duty per line.</span></div>
        <div className="field wide"><label>What you look for</label><textarea className="textarea" required rows={6} maxLength={5000} value={draft.requirements} onChange={e=>set({requirements:e.target.value})}/><span className="hint">One requirement per line.</span></div>
        <div className="field"><label>Applications close (UTC)</label><input className="input" type="date" required value={draft.closesAt.slice(0,10)} onChange={e=>set({closesAt:e.target.value?new Date(e.target.value+'T23:59:59Z').toISOString():''})}/></div>
        <div className="field" style={{alignContent:'end'}}><label className="switch"><input type="checkbox" checked={draft.published} onChange={e=>set({published:e.target.checked})}/>{draft.published?'Published':'Draft'}</label></div>
      </div></form>
    </Drawer>}
    {remove&&<Confirm title={'Delete “'+remove.title+'”?'} message="The job and its page are removed. Applications already received stay in the Applications inbox." action="Delete job" busy={busy} onConfirm={()=>void del()} onClose={()=>setRemove(null)}/>}
  </>;
}
