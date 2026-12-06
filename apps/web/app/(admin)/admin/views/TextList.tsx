'use client';
import {useMemo,useState} from 'react';
import {fields,useEdits,type Field} from '../edits';
import {MediaPicker,src,useMedia} from '../media';
import {Icon} from '../Icon';
import type {Notify} from '../api';
import {PageHead} from '../ui';

const pages:[string,string,string][]=[['home','Homepage','/'],['services','Services','/services'],['projects','Projects','/projects'],['about','About','/about'],['careers','Careers','/careers'],['contact','Contact','/contact'],['legal','Legal','/legal'],['global','Header & footer','/']];

export function TextList({notify}:{notify:Notify}){
  const edits=useEdits(),media=useMedia();
  const [page,setPage]=useState('home'),[query,setQuery]=useState(''),[open,setOpen]=useState<Record<string,boolean>>({}),[pick,setPick]=useState<Field|null>(null);
  const counts=useMemo(()=>{const r:Record<string,number>={};for(const k of Object.keys(edits.draft))r[k.split('-')[0]??'']=(r[k.split('-')[0]??'']??0)+1;return r},[edits.draft]);
  const needle=query.trim().toLowerCase();
  const visible=useMemo(()=>needle?fields.filter(f=>f.kind!=='Image'&&(f.text+' '+(edits.saved[f.key]??'')+' '+f.area).toLowerCase().includes(needle)).slice(0,150):fields.filter(f=>f.page===page),[needle,page,edits.saved]);
  const groups=useMemo(()=>{const m=new Map<string,Field[]>();for(const f of visible){const id=f.page+'|'+(f.kind==='Image'?'Photos':f.area);m.set(id,[...(m.get(id)??[]),f])}return [...m.entries()]},[visible]);
  const allOpen=groups.length>0&&groups.every(([id])=>open[id]??Boolean(needle));
  const current=pages.find(p=>p[0]===page);
  return <>
    <PageHead title="Page text" text="Every heading, sentence and photo on the site, grouped by page and section. For editing in context, use the Website editor.">
      {current&&!needle&&<a className="btn" href={current[2]} target="_blank" rel="noreferrer"><Icon name="external"/>View page</a>}
    </PageHead>
    <input className="input" type="search" placeholder="Search all text, e.g. “Srinagar” or “SLA”" value={query} onChange={e=>setQuery(e.target.value)} aria-label="Search website text"/>
    {!needle&&<div className="pills" role="tablist" aria-label="Pages">{pages.map(([id,label])=><button key={id} role="tab" aria-pressed={page===id} aria-selected={page===id} onClick={()=>setPage(id)}>{label}{counts[id]?<span className="n">{counts[id]}</span>:null}</button>)}</div>}
    {!edits.loaded?<div className="stack">{[1,2,3].map(i=><div key={i} className="skeleton" style={{height:48}}/>)}</div>:<>
      <div className="row"><span className="muted grow">{visible.length} item{visible.length===1?'':'s'}{needle?' match your search':' on this page'}</span><button className="btn sm" onClick={()=>setOpen(Object.fromEntries(groups.map(([id])=>[id,!allOpen])))}>{allOpen?'Collapse all':'Expand all'}</button></div>
      {groups.length===0&&<div className="panel empty"><b>Nothing matches “{query}”.</b></div>}
      {groups.map(([id,list])=>{
        const changed=list.filter(f=>f.key in edits.draft).length,isOpen=open[id]??Boolean(needle);
        return <details key={id} className="group" open={isOpen} onToggle={e=>{const v=(e.currentTarget as HTMLDetailsElement).open;if(v!==isOpen)setOpen(p=>({...p,[id]:v}))}}>
          <summary><span>{needle?(pages.find(p=>p[0]===list[0]?.page)?.[1]??'')+' · ':''}{id.split('|')[1]}</span><span className="badge plain">{list.length}</span>{changed>0&&<span className="badge gold plain">{changed} edited</span>}</summary>
          <div className="body">{list.map(f=>{
            const value=edits.value(f),edited=edits.isEdited(f),isDraft=f.key in edits.draft;
            if(f.kind==='Image')return <div className="fld" key={f.key}><div className="fld-top"><span className="mono">Photo</span>{edited&&<span className="badge gold plain">{isDraft?'Unsaved':'Customised'}</span>}{edited&&<button className="reset" onClick={()=>edits.reset(f)}>Restore original</button>}</div>
              <div className="img-field"><img className="thumb" src={src(value,media.cloud,240)} alt={f.alt??''}/><div className="grow muted">{f.alt||'Photo'}</div><button className="btn sm" onClick={()=>setPick(f)}>Replace</button></div></div>;
            return <div className="fld" key={f.key}><div className="fld-top"><span className="mono">{f.kind}</span>{edited&&<span className="badge gold plain">{isDraft?'Unsaved':'Customised'}</span>}{edited&&<button className="reset" onClick={()=>edits.reset(f)}>Restore original</button>}</div>
              <textarea className={'textarea'+(isDraft?' dirty':'')} aria-label={f.kind+': '+f.text.slice(0,60)} rows={Math.min(8,Math.max(f.long?3:1,Math.ceil(value.length/72)))} style={{minHeight:f.long?84:42}} maxLength={2000} value={value} onChange={e=>edits.set(f,e.target.value)}/></div>;
          })}</div>
        </details>;
      })}
    </>}
    {pick&&<MediaPicker folder="site" notify={notify} onClose={()=>setPick(null)} onPick={id=>{edits.set(pick,id);setPick(null)}}/>}
  </>;
}
