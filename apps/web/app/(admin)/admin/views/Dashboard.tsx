'use client';
import {useEffect,useState} from 'react';
import {staff,type Stats} from '../api';

type View='dashboard'|'text'|'jobs'|'inbox';
const labels:Record<string,string>={saveSiteText:'Edited website text',saveRole:'Saved a job posting',saveContent:'Saved a content entry',review:'Reviewed a submission'};

export function Dashboard({admin,go}:{admin:boolean;go:(view:View)=>void}){
  const [stats,setStats]=useState<Stats|null>(null),[failed,setFailed]=useState(false);
  useEffect(()=>{staff<Stats>({action:'stats'}).then(setStats).catch(()=>setFailed(true))},[]);
  const cards:[string,number|undefined,boolean?][]=[['Open job postings',stats?.openRoles],['Draft postings',stats?.draftRoles]];
  if(admin)cards.push(['New inquiries',stats?.newInquiries,true],['New applications',stats?.newApplications,true]);
  return <>
    {failed&&<p className="msg" role="alert">Unable to load the latest numbers. Check your connection and reload.</p>}
    <section className="stats" aria-label="Overview">{cards.map(([label,value,hot])=>
      <div key={label} className={'stat'+(hot&&value?' hot':'')}><span className="mono">{label}</span><b>{value??'–'}</b></div>)}</section>
    <section className="card">
      <h2>Quick actions</h2>
      <p className="sub">Everything on the public pages can be changed from here. Edits appear on the live site within about half a minute.</p>
      <div className="row" style={{marginTop:16}}>
        <button className="btn primary" onClick={()=>go('text')}>Edit website text</button>
        <button className="btn dark" onClick={()=>go('jobs')}>Post or edit a job</button>
        {admin&&<button className="btn" onClick={()=>go('inbox')}>Open inbox</button>}
        <a className="btn" href="/" target="_blank" rel="noreferrer">View live site ↗</a>
      </div>
    </section>
    {admin&&<section className="card">
      <h2>Recent activity</h2>
      {!stats?.recent?.length?<p className="sub">No activity recorded yet.</p>:<div className="list">{stats.recent.map((item,i)=>
        <div key={i} className="row"><span className="grow"><b>{labels[item.action]??item.action}</b></span><span className="mono" style={{color:'var(--muted)'}}>{new Date(item.at).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'})}</span></div>)}</div>}
    </section>}
  </>;
}
