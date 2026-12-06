'use client';
import {useEffect,useState} from 'react';
import {staff,type Stats} from '../api';
import {useMedia} from '../media';
import {Icon} from '../Icon';
import {PageHead} from '../ui';

type Go=(view:string)=>void;
const labels:Record<string,string>={saveSiteText:'Edited website text and photos',saveRole:'Saved a job posting',deleteRole:'Removed a job posting',saveSettings:'Updated company settings',review:'Reviewed a submission','catalog/services':'Changed services','catalog/projects':'Changed projects'};

export function Dashboard({admin,go}:{admin:boolean;go:Go}){
  const media=useMedia();
  const [stats,setStats]=useState<Stats|null>(null),[failed,setFailed]=useState(false);
  useEffect(()=>{staff<Stats>({action:'stats'}).then(setStats).catch(()=>setFailed(true))},[]);
  const kpis:[string,number|undefined,boolean][]=[['Live job postings',stats?.openRoles,false],['Draft postings',stats?.draftRoles,false]];
  if(admin)kpis.push(['New applications',stats?.newApplications,true],['New inquiries',stats?.newInquiries,true]);
  const tiles:[string,string,string][]=[['editor','Website editor','Click any text or photo on the live pages and change it.'],['services','Services','Add, edit and reorder the practices.'],['projects','Projects','Manage case studies with photos.'],['jobs','Careers','Publish openings and receive applications.'],['settings','Contact & settings','Phones, emails, address and social links.'],['media','Media library','Upload and organise images in Cloudinary.']];
  return <>
    <PageHead title="Dashboard" text="Everything on the public website is managed from here."/>
    {failed&&<div className="msg" role="alert">Unable to load the latest numbers. Check your connection and reload.</div>}
    <section className="kpis" aria-label="Overview">{kpis.map(([label,value,hot])=><div key={label} className={'kpi'+(hot&&value?' hot':'')}><span className="mono">{label}</span><b>{value??'–'}</b></div>)}</section>
    {media.ready&&!media.configured&&<div className="callout warn"><div><b>Connect Cloudinary to manage photos.</b> Until then you can edit all text, but uploading or replacing images needs <span className="kbd">CLOUDINARY_CLOUD_NAME</span>, <span className="kbd">CLOUDINARY_API_KEY</span> and <span className="kbd">CLOUDINARY_API_SECRET</span>. <button className="btn sm" style={{marginLeft:8}} onClick={()=>go('media')}>See how</button></div></div>}
    <section className="stack"><h2 style={{fontSize:15}}>Manage</h2>
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(260px,1fr))',gap:16}}>{tiles.map(([view,title,text])=>
        <button key={view} className="panel panel-pad" onClick={()=>go(view)} style={{textAlign:'left',display:'grid',gap:10,cursor:'pointer',transition:'transform .15s,box-shadow .15s'}} onMouseEnter={e=>{e.currentTarget.style.transform='translateY(-2px)';e.currentTarget.style.boxShadow='var(--shadow-2)'}} onMouseLeave={e=>{e.currentTarget.style.transform='';e.currentTarget.style.boxShadow=''}}>
          <span className="iconbtn" style={{background:'var(--gold-50)',borderColor:'#f0e1b0',color:'var(--gold-600)'}}><Icon name={view}/></span>
          <b style={{fontSize:15}}>{title}</b><span className="muted">{text}</span></button>)}</div></section>
    {admin&&<section className="panel"><div className="panel-head"><h2>Recent activity</h2></div>
      {!stats?.recent?.length?<div className="empty"><p>No activity recorded yet.</p></div>:<div className="table-wrap"><table className="table"><tbody>{stats.recent.map((item,i)=>
        <tr key={i}><td><b style={{fontWeight:600}}>{labels[item.action]??labels[item.record]??item.action}</b></td><td className="muted" style={{textAlign:'right'}}>{new Date(item.at).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'})}</td></tr>)}</tbody></table></div>}
    </section>}
  </>;
}
