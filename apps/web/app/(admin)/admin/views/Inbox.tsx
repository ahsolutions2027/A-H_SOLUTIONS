'use client';
import {useCallback,useEffect,useState} from 'react';
import {staff,type Notify} from '../api';

type Row={key:string;name:string;email:string;phone?:string|null;company?:string|null;role?:string|null;brief?:string|null;service?:string|null;size?:string|null;timeline?:string|null;kind?:string|null;status:string;createdAt:string;scanStatus?:string|null};
type Queue='inquiries'|'applications';

export function Inbox({notify}:{notify:Notify}){
  const [queue,setQueue]=useState<Queue>('inquiries');
  const [rows,setRows]=useState<Row[]|null>(null);
  const [filter,setFilter]=useState('all');
  const load=useCallback(()=>{
    setRows(null);
    staff<{rows:Row[]}>({action:'list',collection:queue}).then(r=>setRows(r.rows)).catch(()=>{setRows([]);notify('Unable to load records.','error')});
  },[queue,notify]);
  useEffect(load,[load]);

  async function setStatus(row:Row,status:string){
    try{await staff({action:'review',collection:queue,id:row.key,status});setRows(list=>list&&list.map(r=>r.key===row.key?{...r,status}:r));notify('Status updated.')}
    catch{notify('Unable to update the status.','error')}
  }
  const shown=(rows??[]).filter(r=>filter==='all'||r.status===filter);
  return <>
    <section className="card">
      <div className="row">
        <div className="tabs grow" role="tablist">{(['inquiries','applications'] as const).map(q=><button key={q} aria-pressed={queue===q} onClick={()=>{setQueue(q);setFilter('all')}}>{q==='inquiries'?'Client inquiries':'Job applications'}</button>)}</div>
        <select aria-label="Filter by status" style={{width:'auto'}} value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All statuses</option><option value="new">New</option><option value="in-review">In review</option><option value="closed">Closed</option></select>
      </div>
    </section>
    {rows===null?<p className="sub" role="status">Loading…</p>:shown.length===0?<div className="empty">Nothing here yet. Submissions from the website forms will appear in this inbox once online intake is switched on.</div>:
    <div className="inbox">{shown.map(row=><article className="entry" key={row.key}>
      <div className="row"><h3 className="grow">{row.name}{row.company?' · '+row.company:''}</h3><span className={'chip '+(row.status==='new'?'bad':row.status==='closed'?'':'warn')}>{row.status}</span></div>
      <div className="meta"><a href={'mailto:'+row.email}>{row.email}</a>{row.phone&&<a href={'tel:'+row.phone}>{row.phone}</a>}{row.role&&<span>Role: {row.role}</span>}{row.service&&<span>{row.service}</span>}{row.size&&<span>Team: {row.size}</span>}{row.timeline&&<span>Start: {row.timeline}</span>}<span>{new Date(row.createdAt).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'})}</span></div>
      {row.brief&&<p>{row.brief}</p>}
      <div className="row">
        <label className="lbl" style={{display:'flex',alignItems:'center',gap:8}}>Status<select style={{width:'auto'}} value={row.status} onChange={e=>void setStatus(row,e.target.value)}><option value="new">New</option><option value="in-review">In review</option><option value="closed">Closed</option></select></label>
      </div>
    </article>)}</div>}
  </>;
}
