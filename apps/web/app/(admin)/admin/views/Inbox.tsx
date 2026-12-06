'use client';
import {useCallback,useEffect,useState} from 'react';
import {staff,type Notify} from '../api';
import {Icon} from '../Icon';
import {Confirm,Empty,Modal,PageHead} from '../ui';

type Row={key:string;name:string;email:string;phone?:string|null;company?:string|null;role?:string|null;brief?:string|null;service?:string|null;size?:string|null;timeline?:string|null;status:string;createdAt:string;reference?:string|null;experience?:string|null;hasResume?:boolean;resumeName?:string|null};
type Queue='inquiries'|'applications';
const tone=(s:string)=>s==='new'?'bad':s==='closed'?'':'warn';

export function Inbox({queue,notify}:{queue:Queue;notify:Notify}){
  const [rows,setRows]=useState<Row[]|null>(null),[filter,setFilter]=useState('all'),[open,setOpen]=useState<Row|null>(null),[confirm,setConfirm]=useState(false),[removing,setRemoving]=useState(false);
  const load=useCallback(()=>{setRows(null);staff<{rows:Row[]}>({action:'list',collection:queue}).then(r=>setRows(r.rows)).catch(()=>{setRows([]);notify('Unable to load records.','error')})},[queue,notify]);
  useEffect(load,[load]);
  async function setStatus(row:Row,status:string){
    try{await staff({action:'review',collection:queue,id:row.key,status});setRows(l=>l&&l.map(r=>r.key===row.key?{...r,status}:r));setOpen(o=>o&&o.key===row.key?{...o,status}:o);notify('Status updated.')}
    catch{notify('Unable to update the status.','error')}
  }
  async function remove(row:Row){
    setRemoving(true);
    try{await staff({action:'deleteRecord',collection:queue,id:row.key});setRows(l=>l&&l.filter(r=>r.key!==row.key));setOpen(null);setConfirm(false);notify('Deleted permanently.')}
    catch{notify('Unable to delete this record.','error')}finally{setRemoving(false)}
  }
  async function resume(row:Row){
    try{
      const file=await staff<{name:string;data:string}>({action:'resume',id:row.key});
      const bytes=Uint8Array.from(atob(file.data),c=>c.charCodeAt(0));
      const url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
      const a=document.createElement('a');a.href=url;a.download=file.name||'resume.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(url),4000);
    }catch{notify('The résumé could not be downloaded.','error')}
  }
  const shown=(rows??[]).filter(r=>filter==='all'||r.status===filter);
  const apps=queue==='applications';
  return <>
    <PageHead title={apps?'Job applications':'Client inquiries'} text={apps?'Applications submitted through the job pages.':'Messages and quote requests from the website.'}>
      <select className="select" aria-label="Filter by status" style={{width:'auto'}} value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All statuses</option><option value="new">New</option><option value="in-review">In review</option><option value="closed">Closed</option></select>
    </PageHead>
    <div className="panel">
      {rows===null?<div className="panel-pad stack">{[1,2,3].map(i=><div key={i} className="skeleton" style={{height:52}}/>)}</div>:shown.length===0?<Empty title="Nothing here yet" text={apps?'Applications appear here as soon as candidates submit the form on a job page.':'Inquiries appear here once online intake is switched on.'}/>:
      <div className="table-wrap"><table className="table"><thead><tr><th>{apps?'Candidate':'From'}</th><th className="hide-sm">{apps?'Role':'Service'}</th><th className="hide-sm">Received</th><th>Status</th><th style={{width:120}}/></tr></thead><tbody>
        {shown.map(r=><tr key={r.key} style={{cursor:'pointer'}} onClick={()=>setOpen(r)}>
          <td><div className="cell-title"><b>{r.name}{r.company?' · '+r.company:''}</b><span>{r.email}</span></div></td>
          <td className="hide-sm">{apps?r.role:r.service}</td>
          <td className="hide-sm">{new Date(r.createdAt).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'})}</td>
          <td><span className={'badge '+tone(r.status)}>{r.status}</span></td>
          <td style={{textAlign:'right'}}><button className="btn sm">Open</button></td>
        </tr>)}
      </tbody></table></div>}
    </div>
    {open&&<Modal title={open.name} onClose={()=>setOpen(null)} foot={<><button className="btn danger" onClick={()=>setConfirm(true)}><Icon name="trash" size={15}/>Delete</button><span className="grow"/><button className="btn" onClick={()=>setOpen(null)}>Close</button>{apps&&open.hasResume&&<button className="btn primary" onClick={()=>void resume(open)}><Icon name="upload" size={15}/>Download résumé</button>}</>}>
      <div className="row"><span className={'badge '+tone(open.status)}>{open.status}</span>{open.reference&&<span className="badge plain">Ref {open.reference}</span>}</div>
      <div className="form-grid">
        <div className="field"><span className="label">Email</span><a href={'mailto:'+open.email}>{open.email}</a></div>
        {open.phone&&<div className="field"><span className="label">Phone</span><a href={'tel:'+open.phone}>{open.phone}</a></div>}
        {open.role&&<div className="field"><span className="label">Role</span><span>{open.role}</span></div>}
        {open.experience&&<div className="field"><span className="label">Experience</span><span>{open.experience}</span></div>}
        {open.service&&<div className="field"><span className="label">Service</span><span>{open.service}</span></div>}
        {open.size&&<div className="field"><span className="label">Team size</span><span>{open.size}</span></div>}
        {open.timeline&&<div className="field"><span className="label">Start</span><span>{open.timeline}</span></div>}
      </div>
      {open.brief&&<div className="field"><span className="label">Message</span><p style={{whiteSpace:'pre-wrap'}}>{open.brief}</p></div>}
      <div className="field"><label>Status</label><select className="select" value={open.status} onChange={e=>void setStatus(open,e.target.value)}><option value="new">New</option><option value="in-review">In review</option><option value="closed">Closed</option></select></div>
    </Modal>}
    {open&&confirm&&<Confirm title={apps?'Delete this application?':'Delete this inquiry?'} message={'This permanently removes '+open.name+'’s '+(apps?'application and résumé':'message')+' and cannot be undone. Use it for data-removal requests or spam; otherwise mark it Closed.'} action="Delete permanently" busy={removing} onConfirm={()=>void remove(open)} onClose={()=>setConfirm(false)}/>}
  </>;
}
