'use client';
import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {staff,type CatalogResponse,type Notify,type Role} from '../api';
import {fieldByKey,useEdits} from '../edits';
import {MediaPicker,src,useMedia} from '../media';
import {Icon} from '../Icon';

const pages:[string,string][]=[['/','Home'],['/services','Services'],['/projects','Projects'],['/about','About'],['/careers','Careers'],['/contact','Contact'],['/legal','Legal']];
const devices:[string,string,number][]=[['desktop','desktop',1280],['tablet','tablet',820],['phone','phone',390]];

export function Editor({notify,initialPath,go}:{notify:Notify;initialPath:string;go:(view:string,params?:Record<string,string>)=>void}){
  const edits=useEdits(),media=useMedia();
  const frame=useRef<HTMLIFrameElement>(null);
  const [path,setPath]=useState(initialPath||'/'),[device,setDevice]=useState('desktop'),[loading,setLoading]=useState(true),[nonce,setNonce]=useState(0);
  const [pickKey,setPickKey]=useState<string|null>(null);
  const canvas=useRef<HTMLDivElement>(null);
  const [box,setBox]=useState({w:900,h:700});
  useEffect(()=>{
    const el=canvas.current;if(!el)return;
    const measure=()=>setBox({w:el.clientWidth-36,h:el.clientHeight-36});
    measure();const ro=new ResizeObserver(measure);ro.observe(el);return ()=>ro.disconnect();
  },[]);
  const [catalog,setCatalog]=useState<CatalogResponse|null>(null),[roles,setRoles]=useState<Role[]>([]);
  useEffect(()=>{staff<CatalogResponse>({action:'catalog'}).then(setCatalog).catch(()=>{});staff<{rows:Role[]}>({action:'roles'}).then(r=>setRoles(r.rows.filter(x=>x.published))).catch(()=>{})},[]);

  const post=useCallback((msg:Record<string,unknown>)=>frame.current?.contentWindow?.postMessage({fx:1,...msg},location.origin),[]);
  const draftRef=useRef(edits.draft);draftRef.current=edits.draft;
  const mediaRef=useRef(media);mediaRef.current=media;

  useEffect(()=>{
    const on=(e:MessageEvent)=>{
      if(e.origin!==location.origin||e.source!==frame.current?.contentWindow||!e.data||!e.data.fx)return;
      const m=e.data as {type:string;key?:string;value?:string;path?:string;entity?:string};
      if(m.type==='ready'){
        setLoading(false);
        // Re-apply unsaved edits to the freshly loaded page.
        for(const [key,value] of Object.entries(draftRef.current)){
          const f=fieldByKey.get(key);if(!f)continue;
          if(f.kind==='Image')post({type:'setImage',key,url:value?src(value,mediaRef.current.cloud,1400):f.text});
          else post({type:'setText',key,value:value??f.text,changed:true});
        }
      }
      if(m.type==='text'&&m.key&&typeof m.value==='string'){const f=fieldByKey.get(m.key);if(f)edits.set(f,m.value)}
      if(m.type==='image'&&m.key)setPickKey(m.key);
      if(m.type==='navigate'&&m.path)setPath(m.path);
      if(m.type==='entity'&&m.entity){const [kind,slug]=m.entity.split(':');go(kind==='service'?'services':'projects',{edit:slug??''})}
    };
    window.addEventListener('message',on);
    return ()=>window.removeEventListener('message',on);
  },[edits,go,post]);

  const url=useMemo(()=>path+(path.includes('?')?'&':'?')+'fx-edit=1',[path]);
  useEffect(()=>{setLoading(true)},[url,nonce]);
  const dotPaths=useMemo(()=>new Set<string>(),[]);
  const rail=[
    {title:'Pages',items:pages.map(([p,l])=>({p,l}))},
    ...(catalog?.services.length?[{title:'Services',items:catalog.services.map(s=>({p:'/services/'+s.slug,l:s.name}))}]:[]),
    ...(catalog?.projects.length?[{title:'Projects',items:catalog.projects.map(s=>({p:'/projects/'+s.slug,l:s.title}))}]:[]),
    ...(roles.length?[{title:'Jobs',items:roles.map(r=>({p:'/careers/'+r.slug,l:r.title}))}]:[])
  ];
  const logical=devices.find(d=>d[0]===device)?.[2]??1280;
  const scale=Math.min(1,box.w/logical);
  return <div className="editor">
    <nav className="editor-rail" aria-label="Pages">
      {rail.map(g=><div key={g.title}><h3>{g.title}</h3>{g.items.map(i=><button key={i.p} aria-current={path===i.p?'page':undefined} onClick={()=>setPath(i.p)} title={i.l}><span style={{overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{i.l}</span>{dotPaths.has(i.p)&&<span className="dot"/>}</button>)}</div>)}
    </nav>
    <div className="editor-stage">
      <div className="editor-help"><Icon name="edit" size={15}/><span><b>Click any text</b> to edit it, <b>hover a photo</b> to replace it. Hold <span className="kbd">Alt</span> and click a link to open that page.</span></div>
      <div className="editor-bar">
        <div className="seg" role="group" aria-label="Preview size">{devices.map(([id,icon])=><button key={id} aria-pressed={device===id} onClick={()=>setDevice(id)} aria-label={id}><Icon name={icon} size={16}/></button>)}</div>
        <div className="url">{path}</div>
        <button className="iconbtn" onClick={()=>setNonce(n=>n+1)} aria-label="Reload preview"><Icon name="refresh"/></button>
        <a className="btn" href={path} target="_blank" rel="noreferrer"><Icon name="external" size={15}/>Open live</a>
      </div>
      <div className="editor-canvas" ref={canvas}>
        <div style={{width:logical*scale,height:Math.max(300,box.h),position:'relative',flex:'none',transition:'width .3s var(--ease)'}}>
          {loading&&<div className="skeleton" style={{position:'absolute',inset:0,borderRadius:12}}/>}
          <iframe key={url+nonce} ref={frame} className="editor-frame" src={url} title="Website preview" style={{width:logical,height:Math.max(300,box.h)/scale,minHeight:0,transform:`scale(${scale})`,transformOrigin:'top left',opacity:loading?0:1,transition:'opacity .25s'}}/>
        </div>
      </div>
    </div>
    {pickKey&&<MediaPicker folder="site" notify={notify} onClose={()=>setPickKey(null)} onPick={id=>{
      const f=fieldByKey.get(pickKey);
      if(f){edits.set(f,id);post({type:'setImage',key:pickKey,url:src(id,media.cloud,1400)})}
      setPickKey(null);
    }}/>}
  </div>;
}
