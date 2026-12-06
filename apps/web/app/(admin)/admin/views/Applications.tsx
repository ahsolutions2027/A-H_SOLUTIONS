'use client';
import {useCallback,useEffect,useMemo,useState} from 'react';
import {staff,type Notify} from '../api';
import {Icon} from '../Icon';
import {Confirm,Empty,Modal,PageHead} from '../ui';

type CallStatus='pending'|'called'|'no-answer'|'callback'|'shortlisted'|'rejected';
type Row={key:string;name:string;email:string;phone?:string|null;role?:string|null;brief?:string|null;status:string;createdAt:string;reference?:string|null;experience?:string|null;hasResume?:boolean;resumeName?:string|null;
  callStatus:CallStatus;calledAt:string|null;calledBy:string|null;note:string};
const CALLS:{id:CallStatus;label:string;tone:string}[]=[
  {id:'pending',label:'Not called yet',tone:'bad'},{id:'called',label:'Called',tone:'ok'},{id:'no-answer',label:'No answer',tone:'warn'},
  {id:'callback',label:'Call back later',tone:'warn'},{id:'shortlisted',label:'Shortlisted',tone:'ok'},{id:'rejected',label:'Not suitable',tone:''}];
const label=(s:CallStatus)=>CALLS.find(c=>c.id===s)?.label??s;
const IST='Asia/Kolkata';
const stamp=(iso:string|null)=>iso?new Date(iso).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:IST}):'';
const DAY=86_400_000;

export function Applications({notify,admin}:{notify:Notify;admin:boolean}){
  const [rows,setRows]=useState<Row[]|null>(null),[days,setDays]=useState(30);
  const [filter,setFilter]=useState<CallStatus|'all'>('all'),[role,setRole]=useState('all'),[query,setQuery]=useState('');
  const [open,setOpen]=useState<Row|null>(null),[note,setNote]=useState(''),[busy,setBusy]=useState(false);
  const [confirm,setConfirm]=useState(false),[exporting,setExporting]=useState(false);
  const load=useCallback(()=>{
    staff<{rows:Row[];retentionDays:number}>({action:'list',collection:'applications'}).then(r=>{setRows(r.rows);setDays(r.retentionDays)}).catch(()=>{setRows([]);notify('Unable to load applications.','error')});
  },[notify]);
  useEffect(load,[load]);

  const roles=useMemo(()=>[...new Set((rows??[]).map(r=>r.role||'').filter(Boolean))].sort(),[rows]);
  const counts=useMemo(()=>{
    const c:Record<string,number>={all:rows?.length??0};
    for(const s of CALLS)c[s.id]=0;
    for(const r of rows??[])c[r.callStatus]=(c[r.callStatus]??0)+1;
    return c;
  },[rows]);
  const matches=useCallback((r:Row)=>{
    if(filter!=='all'&&r.callStatus!==filter)return false;
    if(role!=='all'&&(r.role||'')!==role)return false;
    const q=query.trim().toLowerCase();
    return !q||[r.name,r.email,r.phone,r.reference,r.role].some(v=>String(v??'').toLowerCase().includes(q));
  },[filter,role,query]);
  const shown=(rows??[]).filter(matches);
  const daysLeft=(r:Row)=>Math.max(0,Math.ceil((Date.parse(r.createdAt)+days*DAY-Date.now())/DAY));

  async function setCall(row:Row,callStatus:CallStatus,newNote?:string){
    setBusy(true);
    try{
      const r=await staff<{calledAt:string;calledBy:string;status:string}>({action:'callUpdate',id:row.key,callStatus,...(newNote!==undefined?{note:newNote}:{})});
      const patch={callStatus,status:r.status,calledAt:r.calledAt||null,calledBy:r.calledBy||null,...(newNote!==undefined?{note:newNote}:{})};
      setRows(l=>l&&l.map(x=>x.key===row.key?{...x,...patch}:x));
      setOpen(o=>o&&o.key===row.key?{...o,...patch}:o);
      notify(newNote!==undefined&&callStatus===row.callStatus?'Note saved.':'Marked as '+label(callStatus).toLowerCase()+'.');
    }catch(e){notify(e instanceof Error?e.message:'Unable to update.','error');if(e instanceof Error&&/no longer exists/.test(e.message)){setOpen(null);load()}}finally{setBusy(false)}
  }
  async function remove(row:Row){
    setBusy(true);
    try{await staff({action:'deleteRecord',collection:'applications',id:row.key});setRows(l=>l&&l.filter(r=>r.key!==row.key));setOpen(null);setConfirm(false);notify('Deleted permanently.')}
    catch{notify('Unable to delete this application.','error')}finally{setBusy(false)}
  }
  async function resume(row:Row){
    try{
      const file=await staff<{name:string;data:string}>({action:'resume',id:row.key});
      const bytes=Uint8Array.from(atob(file.data),c=>c.charCodeAt(0));
      const url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
      const a=document.createElement('a');a.href=url;a.download=file.name||'resume.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(url),4000);
    }catch{notify('The résumé could not be downloaded.','error')}
  }
  async function cleanNow(){
    try{const r=await staff<{applications:number}>({action:'purgeNow'});notify(r.applications?r.applications+' expired application'+(r.applications===1?'':'s')+' deleted.':'Nothing to clean up. No application is older than '+days+' days.');load()}
    catch{notify('The clean-up could not run.','error')}
  }
  async function exportExcel(){
    setExporting(true);
    try{
      const {rows:all}=await staff<{rows:Row[]}>({action:'exportApplications'});
      const {buildWorkbook}=await import('../xlsx');
      const list=all.filter(matches);
      if(!list.length){notify('There is nothing to export with the current filters.','error');return}
      const head=(text:string)=>({text,style:'head' as const});
      const wrap=(text:string)=>({text,style:'wrap' as const});
      const titles=['#','Reference','Name','Phone','Email','Role','Experience','Applied on','Deleted on','Call status','Called by','Called at','Note','Message','Résumé uploaded'];
      const widths=[5,14,26,18,30,34,14,22,22,18,28,22,40,50,16];
      const deleteOn=(r:Row)=>new Date(Date.parse(r.createdAt)+days*DAY).toLocaleDateString('en-IN',{dateStyle:'medium',timeZone:IST});
      const body=list.map((r,i)=>[i+1,r.reference??'',r.name,r.phone??'',r.email,r.role??'',r.experience??'',stamp(r.createdAt),deleteOn(r),label(r.callStatus),r.calledBy??'',stamp(r.calledAt),wrap(r.note||''),wrap(r.brief??''),r.hasResume?'Yes':'No']);
      const roleNames=[...new Set(list.map(r=>r.role||'(no role)'))].sort();
      const summary=[[head('Call status'),head('People')],...CALLS.map(c=>[c.label,list.filter(r=>r.callStatus===c.id).length]),['Total',list.length],['',''],
        [head('Role'),head('Applications')],...roleNames.map(n=>[n,list.filter(r=>(r.role||'(no role)')===n).length])];
      const blob=buildWorkbook([{name:'Applications',widths,rows:[titles.map(head),...body]},{name:'Summary',widths:[30,14],rows:summary}]);
      const url=URL.createObjectURL(blob);
      const a=document.createElement('a');a.href=url;a.download='ah-applications-'+new Date().toLocaleDateString('en-CA',{timeZone:IST})+'.xlsx';a.click();setTimeout(()=>URL.revokeObjectURL(url),4000);
      notify('Downloaded '+list.length+' application'+(list.length===1?'':'s')+'.');
    }catch(e){console.error(e);notify('The Excel file could not be created.','error')}finally{setExporting(false)}
  }

  return <>
    <PageHead title="Job applications" text="Everyone who applied through the job pages. Mark each person as you call them.">
      <button className="btn gold" onClick={()=>void exportExcel()} disabled={exporting||!rows?.length}><Icon name="upload" size={15}/>{exporting?'Preparing…':'Download Excel'}</button>
    </PageHead>
    <div className="callout"><div><b>Applications are deleted automatically {days} days after they arrive.</b> Download the Excel file regularly if you want to keep a copy.{admin&&<> <button className="btn sm" style={{marginLeft:8}} onClick={()=>void cleanNow()}>Clean up now</button></>}</div></div>
    <section className="kpis tight" aria-label="Call progress">
      <button className={'kpi'+(filter==='all'?' hot':'')} onClick={()=>setFilter('all')}><span className="mono">All applications</span><b>{rows?counts.all:'–'}</b></button>
      {CALLS.map(c=><button key={c.id} className={'kpi'+(filter===c.id?' hot':'')} onClick={()=>setFilter(filter===c.id?'all':c.id)}><span className="mono">{c.label}</span><b>{rows?counts[c.id]:'–'}</b></button>)}
    </section>
    <div className="row" style={{gap:10,flexWrap:'wrap',margin:'4px 0 12px'}}>
      <input className="input" style={{maxWidth:280}} type="search" placeholder="Search name, phone, email…" aria-label="Search applications" value={query} onChange={e=>setQuery(e.target.value)}/>
      <select className="select" style={{width:'auto'}} aria-label="Filter by role" value={role} onChange={e=>setRole(e.target.value)}><option value="all">All roles</option>{roles.map(r=><option key={r} value={r}>{r}</option>)}</select>
      <select className="select" style={{width:'auto'}} aria-label="Filter by call status" value={filter} onChange={e=>setFilter(e.target.value as CallStatus|'all')}><option value="all">All call statuses</option>{CALLS.map(c=><option key={c.id} value={c.id}>{c.label}</option>)}</select>
      <span className="muted">{rows?shown.length+' of '+rows.length:''}</span>
    </div>
    <div className="panel">
      {rows===null?<div className="panel-pad stack">{[1,2,3].map(i=><div key={i} className="skeleton" style={{height:52}}/>)}</div>:shown.length===0?<Empty title={rows.length?'No one matches these filters':'Nothing here yet'} text={rows.length?'Clear the search or filters to see everyone.':'Applications appear here as soon as candidates submit the form on a job page.'}/>:
      <div className="table-wrap"><table className="table"><thead><tr><th>Candidate</th><th>Phone</th><th className="hide-sm">Role</th><th className="hide-sm">Applied</th><th>Call status</th><th style={{width:90}}/></tr></thead><tbody>
        {shown.map(r=>{const left=daysLeft(r);return <tr key={r.key}>
          <td><div className="cell-title"><b>{r.name}</b><span>{r.email}</span></div></td>
          <td>{r.phone?<a href={'tel:'+r.phone.replace(/\s/g,'')} style={{whiteSpace:'nowrap'}}>{r.phone}</a>:'–'}</td>
          <td className="hide-sm">{r.role}</td>
          <td className="hide-sm"><div className="cell-title"><b style={{fontWeight:500}}>{stamp(r.createdAt)}</b><span style={left<=3?{color:'#b42318'}:undefined}>Deletes in {left} day{left===1?'':'s'}</span></div></td>
          <td><select className="select" style={{width:'auto',fontWeight:600}} aria-label={'Call status for '+r.name} value={r.callStatus} disabled={busy} onChange={e=>void setCall(r,e.target.value as CallStatus)}>{CALLS.map(c=><option key={c.id} value={c.id}>{c.label}</option>)}</select></td>
          <td style={{textAlign:'right'}}><button className="btn sm" onClick={()=>{setOpen(r);setNote(r.note)}}>Open</button></td>
        </tr>})}
      </tbody></table></div>}
    </div>
    {open&&!confirm&&<Modal title={open.name} onClose={()=>setOpen(null)} foot={<>{admin&&<button className="btn danger" onClick={()=>setConfirm(true)}><Icon name="trash" size={15}/>Delete</button>}<span className="grow"/><button className="btn" onClick={()=>setOpen(null)}>Close</button>{open.hasResume&&<button className="btn primary" onClick={()=>void resume(open)}><Icon name="upload" size={15}/>Download résumé</button>}</>}>
      <div className="row" style={{gap:8,flexWrap:'wrap'}}><span className={'badge '+(CALLS.find(c=>c.id===open.callStatus)?.tone??'')}>{label(open.callStatus)}</span>{open.reference&&<span className="badge plain">Ref {open.reference}</span>}<span className="badge plain">Deletes in {daysLeft(open)} days</span></div>
      <div className="form-grid">
        <div className="field"><span className="label">Phone</span>{open.phone?<a href={'tel:'+open.phone.replace(/\s/g,'')}>{open.phone}</a>:<span>–</span>}</div>
        <div className="field"><span className="label">Email</span><a href={'mailto:'+open.email}>{open.email}</a></div>
        <div className="field"><span className="label">Role</span><span>{open.role}</span></div>
        <div className="field"><span className="label">Experience</span><span>{open.experience||'–'}</span></div>
        <div className="field"><span className="label">Applied</span><span>{stamp(open.createdAt)}</span></div>
        {open.calledAt&&<div className="field"><span className="label">Last call update</span><span>{stamp(open.calledAt)}{open.calledBy?' · '+open.calledBy:''}</span></div>}
      </div>
      {open.brief&&<div className="field"><span className="label">Message from the candidate</span><p style={{whiteSpace:'pre-wrap'}}>{open.brief}</p></div>}
      <div className="field"><label htmlFor="call-status">Call status</label><select id="call-status" className="select" value={open.callStatus} disabled={busy} onChange={e=>void setCall(open,e.target.value as CallStatus,note)}>{CALLS.map(c=><option key={c.id} value={c.id}>{c.label}</option>)}</select></div>
      <div className="field"><label htmlFor="call-note">HR note</label><textarea id="call-note" className="textarea" rows={3} maxLength={500} value={note} onChange={e=>setNote(e.target.value)} placeholder="e.g. Spoke on 6 Dec, can join in 2 weeks, prefers morning shift"/>
        <div className="row"><button className="btn sm" disabled={busy||note===open.note} onClick={()=>void setCall(open,open.callStatus,note)}>Save note</button><span className="muted">{note.length} / 500</span></div></div>
    </Modal>}
    {open&&confirm&&<Confirm title="Delete this application?" message={'This permanently removes '+open.name+'’s application and résumé and cannot be undone. Applications are deleted automatically after '+days+' days anyway, so use this for data-removal requests or spam.'} action="Delete permanently" busy={busy} onConfirm={()=>void remove(open)} onClose={()=>setConfirm(false)}/>}
  </>;
}
