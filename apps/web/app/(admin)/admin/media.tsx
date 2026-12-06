'use client';
import {createContext,useCallback,useContext,useEffect,useRef,useState} from 'react';
import {mediaFolders,staff,uploadImage,type MediaFolder,type Notify} from './api';
import {Icon} from './Icon';
import {Confirm,Empty,Modal,PageHead} from './ui';

type Asset={publicId:string;width:number;height:number;format:string;bytes:number;createdAt:string};
export type MediaInfo={ready:boolean;configured:boolean;cloud:string|null};
const Ctx=createContext<MediaInfo>({ready:false,configured:false,cloud:null});
export const MediaProvider=Ctx.Provider;
export const useMedia=()=>useContext(Ctx);

/** Optimised delivery URL for a stored value (Cloudinary id, full URL or site path). */
export function src(value:string,cloud:string|null,width=600){
  if(!value)return '';
  if(value.startsWith('/')||/^https?:\/\//.test(value))return value;
  return cloud?`https://res.cloudinary.com/${encodeURIComponent(cloud)}/image/upload/f_auto,q_auto,c_fill,ar_4:3,w_${width}/${value.split('/').map(encodeURIComponent).join('/')}`:'';
}
export function useMediaInfo():MediaInfo{
  const [info,setInfo]=useState<MediaInfo>({ready:false,configured:false,cloud:null});
  useEffect(()=>{staff<{configured:boolean;cloud:string|null}>({action:'mediaConfig'}).then(r=>setInfo({ready:true,...r})).catch(()=>setInfo({ready:true,configured:false,cloud:null}))},[]);
  return info;
}

function Setup(){
  return <div className="callout warn"><div><b>Cloudinary is not connected yet.</b> Add these to <span className="kbd">apps/web/.env</span> (and as secrets on Cloudflare), then restart:
    <pre style={{margin:'10px 0 0',fontFamily:'var(--mono)',fontSize:12}}>{`CLOUDINARY_CLOUD_NAME=your-cloud-name\nCLOUDINARY_API_KEY=…\nCLOUDINARY_API_SECRET=…`}</pre></div></div>;
}

function useLibrary(notify:Notify,folder?:MediaFolder){
  const media=useMedia();
  const [assets,setAssets]=useState<Asset[]>([]),[next,setNext]=useState<string|null>(null),[loading,setLoading]=useState(false),[ready,setReady]=useState(false);
  const load=useCallback((cursor?:string)=>{
    if(!media.configured)return;
    setLoading(true);
    staff<{assets:Asset[];next:string|null}>({action:'mediaList',...(cursor?{cursor}:{}),...(folder?{folder}:{})}).then(r=>{setAssets(prev=>cursor?[...prev,...r.assets]:r.assets);setNext(r.next)}).catch(()=>notify('Unable to load the media library.','error')).finally(()=>{setLoading(false);setReady(true)});
  },[media.configured,notify,folder]);
  useEffect(()=>{load()},[load]);
  return {assets,next,loading,ready,load,setAssets};
}

function Uploader({onDone,notify,folder}:{onDone:(a:Asset)=>void;notify:Notify;folder:MediaFolder}){
  const input=useRef<HTMLInputElement>(null);
  const [over,setOver]=useState(false),[busy,setBusy]=useState('');
  async function upload(files:FileList|File[]){
    for(const file of [...files]){
      setBusy(file.name);
      try{const r=await uploadImage(file,folder);onDone({publicId:r.publicId,width:r.width,height:r.height,format:file.type.split('/')[1]??'',bytes:file.size,createdAt:new Date().toISOString()});notify('Uploaded '+file.name+'.')}
      catch(e){notify(e instanceof Error?e.message:'Upload failed.','error')}
    }
    setBusy('');
  }
  return <div className={'dropzone'+(over?' over':'')} onClick={()=>input.current?.click()} onDragOver={e=>{e.preventDefault();setOver(true)}} onDragLeave={()=>setOver(false)} onDrop={e=>{e.preventDefault();setOver(false);void upload(e.dataTransfer.files)}} role="button" tabIndex={0} onKeyDown={e=>{if(e.key==='Enter')input.current?.click()}}>
    <Icon name="upload" size={24}/><b>{busy?'Uploading '+busy+'…':'Drop images here or click to upload'}</b><span>JPG, PNG, WebP, AVIF or GIF up to 10 MB. Saved in ah-solutions/{folder}. Optimised automatically on delivery.</span>
    <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/gif" multiple hidden onChange={e=>{if(e.target.files)void upload(e.target.files);e.target.value=''}}/>
  </div>;
}

function Grid({lib,selected,onSelect}:{lib:ReturnType<typeof useLibrary>;selected:string;onSelect:(a:Asset)=>void}){
  const media=useMedia();
  if(!lib.ready)return <div className="media-grid">{Array.from({length:8},(_,i)=><div key={i} className="skeleton" style={{aspectRatio:'1'}}/>)}</div>;
  if(!lib.assets.length)return <Empty title="No images yet" text="Upload your first image above."/>;
  return <><div className="media-grid">{lib.assets.map(a=>
    <button key={a.publicId} className="media-item" aria-pressed={selected===a.publicId} onClick={()=>onSelect(a)} title={a.publicId}>
      <img src={src(a.publicId,media.cloud,320)} alt="" loading="lazy"/><span className="meta">{a.publicId.split('/')[1]??''} · {a.width}×{a.height} · {Math.max(1,Math.round(a.bytes/1024))} KB</span>
    </button>)}</div>
    {lib.next&&<div style={{textAlign:'center'}}><button className="btn" onClick={()=>lib.load(lib.next??undefined)} disabled={lib.loading}>{lib.loading?'Loading…':'Load more'}</button></div>}</>;
}

/** Dialog for choosing (or uploading) an image from the library. */
export function MediaPicker({onPick,onClose,notify,folder='general'}:{onPick:(publicId:string)=>void;onClose:()=>void;notify:Notify;folder?:MediaFolder}){
  const media=useMedia();
  const lib=useLibrary(notify);
  const [selected,setSelected]=useState('');
  return <Modal title="Choose an image" large onClose={onClose} foot={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn gold" disabled={!selected} onClick={()=>onPick(selected)}>Use this image</button></>}>
    {!media.configured?<Setup/>:<><Uploader notify={notify} folder={folder} onDone={a=>{lib.setAssets(prev=>[a,...prev]);setSelected(a.publicId)}}/><Grid lib={lib} selected={selected} onSelect={a=>setSelected(a.publicId)}/></>}
  </Modal>;
}

/** Form control: preview, change and remove an image. */
export function ImageField({label,value,onChange,notify,hint,folder='general'}:{label:string;value:string;onChange:(v:string)=>void;notify:Notify;hint?:string;folder?:MediaFolder}){
  const media=useMedia();
  const [open,setOpen]=useState(false);
  return <div className="field"><label>{label}</label>
    <div className="img-field">
      {value?<img className="thumb" src={src(value,media.cloud,240)} alt=""/>:<span className="thumb"/>}
      <div className="grow"><div style={{fontWeight:600,fontSize:13}}>{value?(value.startsWith('/')?'Built-in photo':value.split('/').pop()):'No image selected'}</div>{hint&&<div className="hint">{hint}</div>}</div>
      <button type="button" className="btn sm" onClick={()=>setOpen(true)}>{value?'Change':'Choose'}</button>
      {value&&<button type="button" className="btn sm ghost" onClick={()=>onChange('')} aria-label="Remove image"><Icon name="close" size={16}/></button>}
    </div>
    {open&&<MediaPicker notify={notify} folder={folder} onClose={()=>setOpen(false)} onPick={id=>{onChange(id);setOpen(false)}}/>}
  </div>;
}

export function MediaView({notify,admin}:{notify:Notify;admin:boolean}){
  const media=useMedia();
  const [filter,setFilter]=useState<MediaFolder|''>(''),[target,setTarget]=useState<MediaFolder>('general');
  const lib=useLibrary(notify,filter||undefined);
  const [open,setOpen]=useState<Asset|null>(null),[confirm,setConfirm]=useState(false),[busy,setBusy]=useState(false);
  async function remove(){
    if(!open)return;
    setBusy(true);
    try{await staff({action:'mediaDelete',publicId:open.publicId});lib.setAssets(prev=>prev.filter(a=>a.publicId!==open.publicId));setOpen(null);setConfirm(false);notify('Image deleted.')}
    catch{notify('Unable to delete the image.','error')}finally{setBusy(false)}
  }
  const url=open?`https://res.cloudinary.com/${media.cloud}/image/upload/f_auto,q_auto/${open.publicId}`:'';
  return <>
    <PageHead title="Media library" text="Every image on the website lives in Cloudinary. Uploads are optimised and served from a global CDN."/>
    {!media.configured?(media.ready&&<Setup/>):<>
      <div className="row" style={{gap:10,flexWrap:'wrap',marginBottom:12}}>
        <label className="muted" htmlFor="media-target">Upload into</label>
        <select id="media-target" className="input" style={{width:'auto'}} value={target} onChange={e=>setTarget(e.target.value as MediaFolder)}>{mediaFolders.map(f=><option key={f.id} value={f.id}>{f.label}</option>)}</select>
        <span className="grow"/>
        <label className="muted" htmlFor="media-filter">Show</label>
        <select id="media-filter" className="input" style={{width:'auto'}} value={filter} onChange={e=>setFilter(e.target.value as MediaFolder|'')}><option value="">All folders</option>{mediaFolders.map(f=><option key={f.id} value={f.id}>{f.label}</option>)}</select>
      </div>
      <Uploader notify={notify} folder={target} onDone={a=>lib.setAssets(prev=>[a,...prev])}/>
      <Grid lib={lib} selected={open?.publicId??''} onSelect={a=>setOpen(a)}/>
    </>}
    {open&&!confirm&&<Modal title="Image details" onClose={()=>setOpen(null)} foot={<>{admin&&<button className="btn danger" onClick={()=>setConfirm(true)}><Icon name="trash"/>Delete</button>}<button className="btn" onClick={()=>setOpen(null)}>Close</button></>}>
      <img className="preview-img" src={src(open.publicId,media.cloud,900)} alt=""/>
      <div className="field"><label>Public ID</label><input className="input" readOnly value={open.publicId}/></div>
      <div className="field"><label>Delivery URL</label><div className="row"><input className="input grow" readOnly value={url}/><button className="btn" onClick={()=>{void navigator.clipboard.writeText(url);notify('Link copied.')}}><Icon name="copy"/>Copy</button></div></div>
      <p className="muted">{open.width}×{open.height}px · {open.format.toUpperCase()} · {Math.max(1,Math.round(open.bytes/1024))} KB</p>
    </Modal>}
    {open&&confirm&&<Confirm title="Delete this image?" message="It is removed from Cloudinary permanently. Any page still using it will show a missing image until you choose another." action="Delete image" busy={busy} onConfirm={()=>void remove()} onClose={()=>setConfirm(false)}/>}
  </>;
}
