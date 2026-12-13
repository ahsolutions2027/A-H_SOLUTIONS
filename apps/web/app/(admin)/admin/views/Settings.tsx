'use client';
import {useEffect,useState} from 'react';
import {staff,type Notify,type Settings} from '../api';
import {PageHead} from '../ui';
import {bannerDefaults} from '../../../../cms/settings';

const social:[keyof Settings['social'],string,string][]=[
  ['linkedin','LinkedIn','https://www.linkedin.com/company/…'],
  ['whatsapp','WhatsApp','https://wa.me/… or +91 98XXX XXXXX'],
  ['facebook','Facebook','https://www.facebook.com/…'],
  ['instagram','Instagram','https://www.instagram.com/…'],
  ['x','X (Twitter)','https://x.com/…'],
  ['youtube','YouTube','https://www.youtube.com/@…']
];

export function SettingsView({notify,admin}:{notify:Notify;admin:boolean}){
  const [s,setS]=useState<Settings|null>(null),[busy,setBusy]=useState(false);
  useEffect(()=>{staff<{settings:Settings}>({action:'settings'}).then(r=>setS(r.settings)).catch(()=>notify('Unable to load settings.','error'))},[notify]);
  if(!s)return <><PageHead title="Contact & settings"/><div className="panel panel-pad stack">{[1,2,3].map(i=><div key={i} className="skeleton" style={{height:48}}/>)}</div></>;
  const set=(patch:Partial<Settings>)=>setS({...s,...patch});
  async function backup(){
    try{
      const data=await staff<Record<string,unknown>>({action:'backup'});
      const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
      const a=document.createElement('a');a.href=url;a.download='ah-website-backup-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),4000);
      notify('Backup downloaded.');
    }catch{notify('The backup could not be created.','error')}
  }
  async function save(e:React.FormEvent){
    e.preventDefault();setBusy(true);
    try{await staff({action:'saveSettings',settings:s});notify('Saved. Every page shows the new details within about two minutes.')}
    catch(err){notify(err instanceof Error&&err.message!=='Review the submitted fields.'?err.message:'Check the emails, phone numbers and that links start with https://','error')}finally{setBusy(false)}
  }
  return <form onSubmit={save} className="stack" style={{gap:24}}>
    <PageHead title="Contact & settings" text="Company details used across the website: header, footer, contact page, careers and search listings."><button className="btn gold lg" disabled={busy||!admin}>{busy?'Saving…':'Save changes'}</button></PageHead>
    {!admin&&<div className="callout warn"><div><b>Administrators only.</b> You can view these details but not change them.</div></div>}
    <fieldset disabled={!admin} style={{border:0,padding:0,margin:0,display:'grid',gap:24,minWidth:0}}>
      <section className="panel"><div className="panel-head"><div><h2>Email and phone</h2><p>Replaces the number and addresses everywhere they appear, including links.</p></div></div>
        <div className="panel-pad"><div className="form-grid">
          <div className="field"><label>General email</label><input className="input" type="email" required value={s.email} onChange={e=>set({email:e.target.value})}/></div>
          <div className="field"><label>Careers email</label><input className="input" type="email" required value={s.careersEmail} onChange={e=>set({careersEmail:e.target.value})}/></div>
          <div className="field"><label>Phone, as shown</label><input className="input" required value={s.phoneDisplay} onChange={e=>set({phoneDisplay:e.target.value})} placeholder="91035 47706"/></div>
          <div className="field"><label>Phone, for tap-to-call</label><input className="input" required value={s.phoneTel} onChange={e=>set({phoneTel:e.target.value})} placeholder="+919103547706"/><span className="hint">Digits with country code, no spaces.</span></div>
        </div></div></section>
      <section className="panel"><div className="panel-head"><div><h2>Office</h2><p>The address line shown in the footer, the contact page and map section.</p></div></div>
        <div className="panel-pad"><div className="field"><label>Address</label><input className="input" required minLength={5} value={s.address} onChange={e=>set({address:e.target.value})}/></div></div></section>
      <section className="panel"><div className="panel-head"><div><h2>Announcement banner</h2><p>The strip above the menu on every page. Switch it off, change the wording, or point it at any page. On phones, announcements with a link stay still so visitors can tap it.</p></div>
        <label className="switch"><input type="checkbox" checked={s.banner.enabled} onChange={e=>set({banner:{...s.banner,enabled:e.target.checked}})}/>{s.banner.enabled?'Showing':'Hidden'}</label></div>
        <div className="panel-pad stack" style={{gap:16}}>
          <div className="form-grid">
            <div className="field"><label htmlFor="bn-label">Small label <span className="muted">(optional)</span></label><input id="bn-label" className="input" maxLength={24} value={s.banner.label} placeholder="NEW:" onChange={e=>set({banner:{...s.banner,label:e.target.value}})}/></div>
            <div className="field wide"><label htmlFor="bn-message">Message</label><input id="bn-message" className="input" maxLength={180} value={s.banner.message} placeholder="What do you want visitors to see?" onChange={e=>set({banner:{...s.banner,message:e.target.value}})}/><span className="hint">{s.banner.message.length} / 180</span></div>
            <div className="field"><label htmlFor="bn-link-text">Link wording <span className="muted">(optional)</span></label><input id="bn-link-text" className="input" maxLength={40} value={s.banner.linkText} placeholder="Book a live walkthrough." onChange={e=>set({banner:{...s.banner,linkText:e.target.value}})}/></div>
            <div className="field"><label htmlFor="bn-link-url">Link address</label><input id="bn-link-url" className="input" maxLength={300} value={s.banner.linkUrl} placeholder="/contact or https://…" onChange={e=>set({banner:{...s.banner,linkUrl:e.target.value}})}/><span className="hint">A page on this site (/contact, /careers), a full https:// address, mailto: or tel:. Leave the wording empty to show no link.</span></div>
          </div>
          <div aria-label="Banner preview" style={{background:'#0E2235',color:'#fff',borderRadius:10,padding:'10px 14px',fontSize:13,textAlign:'center',opacity:s.banner.enabled?1:.4,display:'flex',gap:8,justifyContent:'center',flexWrap:'wrap'}}>
            {s.banner.enabled&&s.banner.message?<>{s.banner.label&&<b style={{color:'#E9C46A',fontFamily:'var(--mono)',fontSize:11}}>{s.banner.label}</b>}<span>{s.banner.message}</span>{s.banner.linkText&&s.banner.linkUrl&&<u style={{fontWeight:600}}>{s.banner.linkText}</u>}</>:<span>The banner is hidden. Visitors see the menu straight away.</span>}
          </div>
          <div><button type="button" className="btn sm" onClick={()=>set({banner:bannerDefaults})}>Reset to the original wording</button></div>
        </div></section>
      <section className="panel"><div className="panel-head"><div><h2>Footer social links</h2><p>Replace the starter links with your company profiles. Clear a field to hide its icon.</p></div></div>
        <div className="panel-pad"><div className="form-grid">{social.map(([key,label,placeholder])=>
          <div key={key} className="field"><label htmlFor={'social-'+key}>{label}</label>
            <input id={'social-'+key} className="input" type={key==='whatsapp'?'text':'url'} maxLength={300} value={s.social[key]} placeholder={placeholder} onChange={e=>set({social:{...s.social,[key]:e.target.value}})}/>
            {key==='whatsapp'&&<span className="hint">Use a full link or a WhatsApp number with its country code.</span>}
          </div>)}</div></div></section>
    </fieldset>
    {admin&&<section className="panel"><div className="panel-head"><div><h2>Backup</h2><p>Download a copy of the website content: settings, text edits, jobs, services and projects. Applications and inquiries are personal data and are not included.</p></div></div>
      <div className="panel-pad"><button type="button" className="btn" onClick={()=>void backup()}>Download website backup</button></div></section>}
    <div className="callout"><div>Footer wording, headings and other text are edited in the <b>Website editor</b>, directly on the page.</div></div>
  </form>;
}
