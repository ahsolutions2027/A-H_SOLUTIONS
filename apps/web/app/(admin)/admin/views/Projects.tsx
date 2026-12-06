'use client';
import {useCallback,useEffect,useState} from 'react';
import {staff,type CatalogResponse,type Notify,type ProjectDoc} from '../api';
import {Icon} from '../Icon';
import {ImageField,src,useMedia} from '../media';
import {Confirm,Drawer,Empty,PageHead,slugify} from '../ui';

const categories:[ProjectDoc['category'],string][]=[['fintech','FinTech'],['telecom','Telecom'],['bfsi','Banking & BFSI'],['government','Government']];
const blank=(order:number):ProjectDoc=>({slug:'',order,published:true,category:'fintech',tag:'FinTech',featured:false,title:'',summary:'',scope:'',mode:'',image:'',serviceSlug:'',facts:[],telemetry:[],ramp:[]});

function Rows<T extends Record<string,string>>({title,hint,rows,keys,labels,max,empty,onChange}:{title:string;hint:string;rows:T[];keys:(keyof T&string)[];labels:string[];max:number;empty:T;onChange:(rows:T[])=>void}){
  return <div className="field wide"><label>{title}</label><span className="hint">{hint}</span>
    <div className="stack" style={{gap:10}}>
      {rows.map((row,i)=><div key={i} className="panel panel-pad" style={{padding:12,display:'grid',gap:10}}>
        <div className="form-grid">{keys.map((k,j)=><div key={k} className={'field'+(k==='text'?' wide':'')}><label style={{fontWeight:500,color:'var(--muted)'}}>{labels[j]}</label>
          {k==='text'?<textarea className="textarea" rows={2} value={row[k]} onChange={e=>onChange(rows.map((r,x)=>x===i?{...r,[k]:e.target.value}:r))}/>:<input className="input" value={row[k]} onChange={e=>onChange(rows.map((r,x)=>x===i?{...r,[k]:e.target.value}:r))}/>}</div>)}</div>
        <div><button type="button" className="btn sm ghost danger" onClick={()=>onChange(rows.filter((_,x)=>x!==i))}><Icon name="trash" size={14}/>Remove</button></div>
      </div>)}
      {rows.length<max&&<div><button type="button" className="btn sm" onClick={()=>onChange([...rows,{...empty}])}><Icon name="plus" size={14}/>Add</button></div>}
    </div></div>;
}

export function Projects({notify,edit,clearEdit}:{notify:Notify;edit?:string;clearEdit:()=>void}){
  const media=useMedia();
  const [data,setData]=useState<CatalogResponse|null>(null);
  const [item,setItem]=useState<ProjectDoc|null>(null),[isNew,setIsNew]=useState(false);
  const [remove,setRemove]=useState<ProjectDoc|null>(null),[busy,setBusy]=useState(false);
  const load=useCallback(()=>{staff<CatalogResponse>({action:'catalog'}).then(setData).catch(()=>notify('Unable to load projects.','error'))},[notify]);
  useEffect(load,[load]);
  useEffect(()=>{if(edit&&data){const found=data.projects.find(p=>p.slug===edit);if(found){setItem(found);setIsNew(false)}clearEdit()}},[edit,data,clearEdit]);
  const set=(patch:Partial<ProjectDoc>)=>setItem(prev=>prev&&{...prev,...patch});

  async function save(e:React.FormEvent){
    e.preventDefault();
    if(!item)return;
    if(item.title.trim().length<5||item.summary.trim().length<10||item.scope.trim().length<5||item.mode.trim().length<3||!item.slug||!item.tag.trim()){notify('Title, label, summary, scope and delivery mode are required.','error');return}
    if(!item.image){notify('Choose an image for the project.','error');return}
    setBusy(true);
    try{await staff({action:'saveProject',item:{...item,featured:item.featured}});notify(isNew?'Project added.':'Project saved.');setItem(null);load()}
    catch(err){notify(err instanceof Error?err.message:'Unable to save.','error')}finally{setBusy(false)}
  }
  async function move(index:number,dir:-1|1){
    if(!data)return;
    const list=[...data.projects];const j=index+dir;if(j<0||j>=list.length)return;
    [list[index],list[j]]=[list[j] as ProjectDoc,list[index] as ProjectDoc];
    setData({...data,projects:list});
    try{await staff({action:'orderCatalog',kind:'projects',slugs:list.map(p=>p.slug)});load()}catch{notify('Unable to reorder.','error');load()}
  }
  async function del(){
    if(!remove)return;setBusy(true);
    try{await staff({action:'deleteProject',slug:remove.slug});notify('Project removed.');setRemove(null);load()}
    catch{notify('Unable to delete.','error')}finally{setBusy(false)}
  }
  const next=(data?.projects.reduce((m,p)=>Math.max(m,p.order),0)??0)+1;
  return <>
    <PageHead title="Projects" text="Case studies and deployments shown on the Projects page and their own detail pages."><button className="btn gold" onClick={()=>{setItem(blank(next));setIsNew(true)}}><Icon name="plus"/>Add project</button></PageHead>
    {data&&!data.saved.projects&&<div className="callout"><div><b>Showing the built-in projects.</b> Your first change copies them into your database, so nothing is lost.</div></div>}
    <div className="panel">
      {!data?<div className="panel-pad stack">{[1,2,3].map(i=><div key={i} className="skeleton" style={{height:60}}/>)}</div>:data.projects.length===0?<Empty title="No projects yet" text="Add the first project to show it on the website."/>:
      <div className="table-wrap"><table className="table"><thead><tr><th style={{width:90}}>Order</th><th>Project</th><th className="hide-sm">Category</th><th className="hide-sm">Status</th><th style={{width:210}}/></tr></thead><tbody>
        {data.projects.map((p,i)=><tr key={p.slug}>
          <td><div className="row" style={{gap:4}}><button className="iconbtn" style={{width:30,height:30}} onClick={()=>void move(i,-1)} disabled={i===0} aria-label="Move up"><Icon name="up" size={15}/></button><button className="iconbtn" style={{width:30,height:30}} onClick={()=>void move(i,1)} disabled={i===data.projects.length-1} aria-label="Move down"><Icon name="down" size={15}/></button></div></td>
          <td><div className="cell-media">{p.image?<img className="thumb" src={src(p.image,media.cloud,160)} alt=""/>:<span className="thumb"/>}<div className="cell-title"><b>{p.title}</b><span>/projects/{p.slug}{p.featured?' · Featured':''}</span></div></div></td>
          <td className="hide-sm"><span className="badge plain">{categories.find(c=>c[0]===p.category)?.[1]}</span></td>
          <td className="hide-sm"><span className={'badge '+(p.published?'ok':'')}>{p.published?'Published':'Hidden'}</span></td>
          <td><div className="row nowrap" style={{justifyContent:'flex-end',gap:6}}>
            {p.published&&<a className="btn sm ghost" href={'/projects/'+p.slug} target="_blank" rel="noreferrer"><Icon name="external" size={15}/>View</a>}
            <button className="btn sm" onClick={()=>{setItem(p);setIsNew(false)}}><Icon name="edit" size={15}/>Edit</button>
            <button className="btn sm danger" onClick={()=>setRemove(p)} aria-label={'Delete '+p.title}><Icon name="trash" size={15}/></button></div></td>
        </tr>)}
      </tbody></table></div>}
    </div>
    {item&&<Drawer title={isNew?'Add project':'Edit project'} onClose={()=>setItem(null)} foot={<><button className="btn gold lg" form="prj-form" disabled={busy}>{busy?'Saving…':'Save project'}</button><button className="btn lg" onClick={()=>setItem(null)} disabled={busy}>Cancel</button></>}>
      <form id="prj-form" onSubmit={save} className="stack">
        <div className="panel panel-pad stack"><h3>Basics</h3><div className="form-grid">
          <div className="field wide"><label>Project title</label><input className="input" required maxLength={180} value={item.title} onChange={e=>set({title:e.target.value,...(isNew?{slug:slugify(e.target.value).slice(0,60)}:{})})}/></div>
          <div className="field"><label>Short label</label><input className="input" required maxLength={40} value={item.tag} onChange={e=>set({tag:e.target.value})}/></div>
          <div className="field"><label>Filter group</label><select className="select" value={item.category} onChange={e=>set({category:e.target.value as ProjectDoc['category']})}>{categories.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></div>
          <div className="field wide"><label>Web address</label><input className="input" required readOnly={!isNew} pattern="[a-z0-9]+(-[a-z0-9]+)*" value={item.slug} onChange={e=>set({slug:slugify(e.target.value)})}/><span className="hint">/projects/{item.slug||'project-name'}</span></div>
          <div className="field wide"><ImageField folder="projects" label="Photo" value={item.image} onChange={v=>set({image:v})} notify={notify} hint="Shown on the card and at the top of the page."/></div>
          <div className="field wide"><label>Summary</label><textarea className="textarea" required rows={3} maxLength={600} value={item.summary} onChange={e=>set({summary:e.target.value})}/></div>
          <div className="field wide"><label>Scope</label><textarea className="textarea" required rows={2} maxLength={500} value={item.scope} onChange={e=>set({scope:e.target.value})}/></div>
          <div className="field wide"><label>Delivery mode</label><input className="input" required maxLength={200} value={item.mode} onChange={e=>set({mode:e.target.value})}/></div>
          <div className="field wide"><label>Related service</label><select className="select" value={item.serviceSlug} onChange={e=>set({serviceSlug:e.target.value})}><option value="">None</option>{data?.services.map(s=><option key={s.slug} value={s.slug}>{s.name}</option>)}</select></div>
          <div className="field"><label className="switch"><input type="checkbox" checked={item.featured} onChange={e=>set({featured:e.target.checked})}/>Featured case study</label></div>
          <div className="field"><label className="switch"><input type="checkbox" checked={item.published} onChange={e=>set({published:e.target.checked})}/>{item.published?'Published':'Hidden'}</label></div>
        </div></div>
        <div className="panel panel-pad stack"><h3>Case-study detail <span className="muted" style={{fontWeight:500}}>· optional</span></h3>
          <Rows title="Key figures" hint="Up to three big numbers, such as “4 hrs · New SLA”." rows={item.facts} keys={['value','label']} labels={['Figure','Caption']} max={3} empty={{value:'',label:''}} onChange={facts=>set({facts})}/>
          <Rows title="Results" hint="Before and after, up to three." rows={item.telemetry} keys={['label','value','text']} labels={['Metric','Result','Explanation']} max={3} empty={{label:'',value:'',text:''}} onChange={telemetry=>set({telemetry})}/>
          <Rows title="Timeline" hint="Up to six milestones. Leave empty to show the standard 14-day protocol." rows={item.ramp} keys={['when','title','text']} labels={['When','Milestone','Description']} max={6} empty={{when:'',title:'',text:''}} onChange={ramp=>set({ramp})}/>
        </div>
      </form>
    </Drawer>}
    {remove&&<Confirm title={'Delete “'+remove.title+'”?'} message="The project and its page are removed from the website. This cannot be undone." action="Delete project" busy={busy} onConfirm={()=>void del()} onClose={()=>setRemove(null)}/>}
  </>;
}
