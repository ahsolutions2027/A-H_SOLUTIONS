'use client';
import {useCallback,useEffect,useMemo,useState} from 'react';
import fieldData from '../../../../cms/generated/site-fields.generated.json';
import {staff,type Notify} from '../api';

type Field={key:string;page:string;area:string;kind:string;text:string;long:boolean};
const fields=fieldData as Field[];
const pages:[string,string,string][]=[['home','Homepage','/'],['services','Services','/services'],['projects','Projects','/projects'],['about','About','/about'],['careers','Careers','/careers'],['contact','Contact','/contact'],['legal','Legal','/legal'],['global','Header & footer','/']];

export function SiteText({notify}:{notify:Notify}){
  const [saved,setSaved]=useState<Record<string,string>>({});
  const [draft,setDraft]=useState<Record<string,string|null>>({});
  const [page,setPage]=useState('home');
  const [query,setQuery]=useState('');
  const [open,setOpen]=useState<Record<string,boolean>>({});
  const [loading,setLoading]=useState(true),[busy,setBusy]=useState(false);

  useEffect(()=>{
    staff<{values:Record<string,string>}>({action:'siteText'}).then(r=>setSaved(r.values)).catch(()=>notify('Unable to load saved text.','error')).finally(()=>setLoading(false));
  },[notify]);

  const pending=Object.keys(draft).length;
  useEffect(()=>{
    if(!pending)return;
    const warn=(event:BeforeUnloadEvent)=>{event.preventDefault()};
    window.addEventListener('beforeunload',warn);
    return ()=>window.removeEventListener('beforeunload',warn);
  },[pending]);

  const change=useCallback((field:Field,value:string)=>{
    setDraft(prev=>{
      const next={...prev};
      const current=saved[field.key]??field.text;
      if(value.trim()===current)delete next[field.key];
      else if(value.trim()===field.text)saved[field.key]!==undefined?next[field.key]=null:delete next[field.key];
      else next[field.key]=value;
      return next;
    });
  },[saved]);
  const reset=useCallback((field:Field)=>{
    setDraft(prev=>{
      const next={...prev};
      if(saved[field.key]!==undefined)next[field.key]=null;else delete next[field.key];
      return next;
    });
  },[saved]);

  const save=useCallback(async()=>{
    setBusy(true);
    try{
      const entries=Object.entries(draft);
      for(let i=0;i<entries.length;i+=150)await staff({action:'saveSiteText',values:Object.fromEntries(entries.slice(i,i+150))});
      setSaved(prev=>{
        const next={...prev};
        for(const [key,value] of entries){if(value===null)delete next[key];else next[key]=value.trim()}
        return next;
      });
      setDraft({});
      notify(entries.length+(entries.length===1?' change':' changes')+' published. The live site updates within about 30 seconds.');
    }catch{notify('Could not save. Check your connection and permissions, then try again.','error')}
    finally{setBusy(false)}
  },[draft,notify]);

  useEffect(()=>{
    const onKey=(event:KeyboardEvent)=>{if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='s'){event.preventDefault();if(pending&&!busy)void save()}};
    window.addEventListener('keydown',onKey);
    return ()=>window.removeEventListener('keydown',onKey);
  },[pending,busy,save]);

  const counts=useMemo(()=>{
    const result:Record<string,number>={};
    for(const key of Object.keys(draft))result[key.split('-')[0]??'']=(result[key.split('-')[0]??'']??0)+1;
    return result;
  },[draft]);

  const needle=query.trim().toLowerCase();
  const visible=useMemo(()=>needle
    ?fields.filter(f=>(f.text+' '+(saved[f.key]??'')+' '+f.area).toLowerCase().includes(needle)).slice(0,150)
    :fields.filter(f=>f.page===page),[needle,page,saved]);
  const groups=useMemo(()=>{
    const map=new Map<string,Field[]>();
    for(const f of visible){const id=f.page+'|'+f.area;map.set(id,[...(map.get(id)??[]),f])}
    return [...map.entries()];
  },[visible]);
  const current=pages.find(p=>p[0]===page);
  const allOpen=groups.length>0&&groups.every(([id])=>open[id]??Boolean(needle));

  return <>
    <section className="card">
      <div className="row">
        <div className="grow"><h2>Edit any text on the website</h2><p className="sub">Pick a page, open a section and change the wording. Layout, colours and images stay exactly as designed. Plain text only.</p></div>
        {current&&!needle&&<a className="btn" href={current[2]} target="_blank" rel="noreferrer">View page ↗</a>}
      </div>
      <div style={{marginTop:16}}><input type="search" placeholder="Search all text, e.g. “Srinagar” or “SLA”" value={query} onChange={e=>setQuery(e.target.value)} aria-label="Search website text"/></div>
    </section>
    {!needle&&<div className="pages" role="tablist" aria-label="Pages">{pages.map(([id,label])=>
      <button key={id} role="tab" aria-pressed={page===id} aria-selected={page===id} onClick={()=>setPage(id)}>{label}{counts[id]?<span className="dot">{counts[id]}</span>:null}</button>)}</div>}
    {loading?<p className="sub" role="status">Loading saved text…</p>:<>
      <div className="row"><span className="sub grow">{visible.length} text{visible.length===1?'':'s'}{needle?' match your search':' on this page'}{needle&&visible.length===150?' (showing the first 150)':''}</span>
        <button className="btn sm" onClick={()=>setOpen(Object.fromEntries(groups.map(([id])=>[id,!allOpen])))}>{allOpen?'Collapse all':'Expand all'}</button></div>
      {groups.length===0&&<div className="empty">Nothing matches “{query}”.</div>}
      {groups.map(([id,list])=>{
        const edits=list.filter(f=>f.key in draft).length;
        const isOpen=open[id]??Boolean(needle);
        return <details key={id} className="group" open={isOpen} onToggle={e=>{const next=(e.currentTarget as HTMLDetailsElement).open;if(next!==isOpen)setOpen(prev=>({...prev,[id]:next}))}}>
          <summary><span>{needle?pages.find(p=>p[0]===list[0]?.page)?.[1]+' · ':''}{list[0]?.area}</span><span className="chip">{list.length}</span>{edits>0&&<span className="chip gold">{edits} edited</span>}</summary>
          <div className="body">{list.map(f=>{
            const value=f.key in draft?(draft[f.key]??f.text):(saved[f.key]??f.text);
            const edited=f.key in draft||saved[f.key]!==undefined;
            return <div className="fld" key={f.key}>
              <div className="fld-top"><span className="mono">{f.kind}</span>{edited&&<span className="edited">{f.key in draft?'Unsaved':'Customised'}</span>}
                {edited&&<button className="reset" onClick={()=>reset(f)}>Restore original</button>}</div>
              <textarea className={f.key in draft?'dirty':''} aria-label={f.kind+': '+f.text.slice(0,60)} rows={Math.min(8,Math.max(f.long?3:1,Math.ceil(value.length/72)))} maxLength={2000} value={value} onChange={e=>change(f,e.target.value)}/>
            </div>;
          })}</div>
        </details>;
      })}
    </>}
    <div className={'savebar'+(pending?' show':'')} role="region" aria-label="Unsaved changes">
      <span><b>{pending}</b> unsaved {pending===1?'change':'changes'} <span style={{opacity:.7}}>· Ctrl/⌘ + S to publish</span></span>
      <span className="row"><button className="btn" onClick={()=>setDraft({})} disabled={busy}>Discard</button><button className="btn primary" onClick={()=>void save()} disabled={busy}>{busy?'Publishing…':'Publish changes'}</button></span>
    </div>
  </>;
}
