'use client';
import {useCallback,useEffect,useState} from 'react';
import {staff,type CatalogResponse,type Notify,type ServiceDoc} from '../api';
import {Icon} from '../Icon';
import {Confirm,Drawer,Empty,PageHead,slugify} from '../ui';

const categories:[ServiceDoc['category'],string][]=[['fintech','FinTech'],['voice','BPO & voice'],['bfsi','Banking & BFSI'],['government','Government']];
const blank=(order:number):ServiceDoc=>({slug:'',order,published:true,category:'fintech',tag:'',name:'',intro:'',points:['']});

export function Services({notify,edit,clearEdit}:{notify:Notify;edit?:string;clearEdit:()=>void}){
  const [data,setData]=useState<CatalogResponse|null>(null);
  const [item,setItem]=useState<ServiceDoc|null>(null),[isNew,setIsNew]=useState(false);
  const [remove,setRemove]=useState<ServiceDoc|null>(null),[busy,setBusy]=useState(false);
  const load=useCallback(()=>{staff<CatalogResponse>({action:'catalog'}).then(setData).catch(()=>notify('Unable to load services.','error'))},[notify]);
  useEffect(load,[load]);
  useEffect(()=>{if(edit&&data){const found=data.services.find(s=>s.slug===edit);if(found){setItem(found);setIsNew(false)}clearEdit()}},[edit,data,clearEdit]);

  const set=(patch:Partial<ServiceDoc>)=>setItem(prev=>prev&&{...prev,...patch});
  async function save(e:React.FormEvent){
    e.preventDefault();
    if(!item)return;
    const points=item.points.map(p=>p.trim()).filter(Boolean);
    if(item.name.trim().length<2||item.intro.trim().length<10||!points.length||!item.tag.trim()||!item.slug){notify('Name, tag, a short description and at least one scope point are required.','error');return}
    setBusy(true);
    try{await staff({action:'saveService',item:{...item,points,name:item.name.trim(),intro:item.intro.trim(),tag:item.tag.trim()}});notify(isNew?'Service added.':'Service saved.');setItem(null);load()}
    catch(err){notify(err instanceof Error?err.message:'Unable to save.','error')}finally{setBusy(false)}
  }
  async function move(index:number,dir:-1|1){
    if(!data)return;
    const list=[...data.services];const j=index+dir;if(j<0||j>=list.length)return;
    [list[index],list[j]]=[list[j] as ServiceDoc,list[index] as ServiceDoc];
    setData({...data,services:list});
    try{await staff({action:'orderCatalog',kind:'services',slugs:list.map(s=>s.slug)});load()}catch{notify('Unable to reorder.','error');load()}
  }
  async function del(){
    if(!remove)return;setBusy(true);
    try{await staff({action:'deleteService',slug:remove.slug});notify('Service removed.');setRemove(null);load()}
    catch{notify('Unable to delete.','error')}finally{setBusy(false)}
  }
  const next=(data?.services.reduce((m,s)=>Math.max(m,s.order),0)??0)+1;
  return <>
    <PageHead title="Services" text="The practices shown on the Services page and the Services detail pages."><button className="btn gold" onClick={()=>{setItem(blank(next));setIsNew(true)}}><Icon name="plus"/>Add service</button></PageHead>
    {data&&!data.saved.services&&<div className="callout"><div><b>Showing the built-in services.</b> Your first change copies them into your database, so nothing is lost.</div></div>}
    <div className="panel">
      {!data?<div className="panel-pad stack">{[1,2,3].map(i=><div key={i} className="skeleton" style={{height:52}}/>)}</div>:data.services.length===0?<Empty title="No services yet" text="Add the first service to show it on the website."/>:
      <div className="table-wrap"><table className="table"><thead><tr><th style={{width:90}}>Order</th><th>Service</th><th className="hide-sm">Category</th><th className="hide-sm">Status</th><th style={{width:210}}/></tr></thead><tbody>
        {data.services.map((s,i)=><tr key={s.slug}>
          <td><div className="row" style={{gap:4}}><button className="iconbtn" style={{width:30,height:30}} onClick={()=>void move(i,-1)} disabled={i===0} aria-label="Move up"><Icon name="up" size={15}/></button><button className="iconbtn" style={{width:30,height:30}} onClick={()=>void move(i,1)} disabled={i===data.services.length-1} aria-label="Move down"><Icon name="down" size={15}/></button></div></td>
          <td><div className="cell-title"><b>{s.name}</b><span>/services/{s.slug}</span></div></td>
          <td className="hide-sm"><span className="badge plain">{categories.find(c=>c[0]===s.category)?.[1]}</span></td>
          <td className="hide-sm"><span className={'badge '+(s.published?'ok':'')}>{s.published?'Published':'Hidden'}</span></td>
          <td><div className="row nowrap" style={{justifyContent:'flex-end',gap:6}}>
            {s.published&&<a className="btn sm ghost" href={'/services/'+s.slug} target="_blank" rel="noreferrer"><Icon name="external" size={15}/>View</a>}
            <button className="btn sm" onClick={()=>{setItem(s);setIsNew(false)}}><Icon name="edit" size={15}/>Edit</button>
            <button className="btn sm danger" onClick={()=>setRemove(s)} aria-label={'Delete '+s.name}><Icon name="trash" size={15}/></button></div></td>
        </tr>)}
      </tbody></table></div>}
    </div>
    {item&&<Drawer title={isNew?'Add service':'Edit service'} onClose={()=>setItem(null)} foot={<><button className="btn gold lg" form="svc-form" disabled={busy}>{busy?'Saving…':'Save service'}</button><button className="btn lg" onClick={()=>setItem(null)} disabled={busy}>Cancel</button></>}>
      <form id="svc-form" onSubmit={save} className="panel panel-pad stack">
        <div className="form-grid">
          <div className="field wide"><label>Service name</label><input className="input" required maxLength={120} value={item.name} onChange={e=>set({name:e.target.value,...(isNew?{slug:slugify(e.target.value)}:{})})}/></div>
          <div className="field"><label>Short label</label><input className="input" required maxLength={40} value={item.tag} onChange={e=>set({tag:e.target.value})} placeholder="e.g. FinTech"/><span className="hint">Shown on cards, such as “02 · BPO”.</span></div>
          <div className="field"><label>Filter group</label><select className="select" value={item.category} onChange={e=>set({category:e.target.value as ServiceDoc['category']})}>{categories.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></div>
          <div className="field wide"><label>Web address</label><input className="input" required readOnly={!isNew} pattern="[a-z0-9]+(-[a-z0-9]+)*" value={item.slug} onChange={e=>set({slug:slugify(e.target.value)})}/><span className="hint">/services/{item.slug||'service-name'}{isNew?'':' · cannot be changed after publishing'}</span></div>
          <div className="field wide"><label>Introduction</label><textarea className="textarea" required rows={3} maxLength={600} value={item.intro} onChange={e=>set({intro:e.target.value})}/><span className="hint">Appears under the heading and on the Services card.</span></div>
          <div className="field wide"><label>What this desk handles</label><textarea className="textarea" required rows={5} value={item.points.join('\n')} onChange={e=>set({points:e.target.value.split('\n')})}/><span className="hint">One point per line, up to 10.</span></div>
          <div className="field wide"><label className="switch"><input type="checkbox" checked={item.published} onChange={e=>set({published:e.target.checked})}/>{item.published?'Published: visible on the website':'Hidden: only staff can see it'}</label></div>
        </div>
      </form>
    </Drawer>}
    {remove&&<Confirm title={'Delete “'+remove.name+'”?'} message="The service and its page are removed from the website. This cannot be undone." action="Delete service" busy={busy} onConfirm={()=>void del()} onClose={()=>setRemove(null)}/>}
  </>;
}
