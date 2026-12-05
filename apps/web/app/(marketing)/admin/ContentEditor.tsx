'use client';
import {useEffect,useState} from 'react';
import {callFirebase} from '../../../firebase-client';
type Entry={section:string;slug:string;title:string;summary:string;body:string;imageId:string;alt:string;published:boolean};
const blank:Entry={section:'pages',slug:'',title:'',summary:'',body:'',imageId:'',alt:'',published:false};
export function ContentEditor(){
  const [entries,setEntries]=useState<Entry[]>([]),[draft,setDraft]=useState<Entry>(blank),[query,search]=useState(''),[message,report]=useState('');
  const [revision,refresh]=useState(0),[busy,setBusy]=useState(false);
  useEffect(()=>{let current=true;callFirebase<{rows:Entry[]}>('staffDesk',{action:'content'}).then(result=>{if(current)setEntries(result.rows)}).catch(()=>{if(current)report('Unable to load content.')});return ()=>{current=false}},[revision]);
  function field(key:keyof Entry,value:string|boolean){setDraft(prev=>({...prev,[key]:value}))}
  async function upload(file:File){
    if(!['image/jpeg','image/png','image/webp','image/avif'].includes(file.type)||file.size>8388608){report('Choose a JPG, PNG, WebP or AVIF up to 8 MB.');return}
    setBusy(true);
    try{
      const grant=await callFirebase<{url:string;params:Record<string,string>}>('signPublicImage',{});
      const data=new FormData();for(const [k,v] of Object.entries(grant.params))data.set(k,v);data.set('file',file);
      const response=await fetch(grant.url,{method:'POST',body:data});
      if(!response.ok)throw Error();
      const asset=await response.json();field('imageId',asset.public_id);report('Image uploaded. Add alternative text and save the entry.');
    }catch{report('Image upload failed. Check the media configuration.')}finally{setBusy(false)}
  }
  return <><h2>Website content</h2><label>Search entries<input type="search" value={query} onChange={e=>search(e.target.value)}/></label>
    <ul>{entries.filter(item=>[item.title,item.slug,item.section].join(' ').toLowerCase().includes(query.toLowerCase())).map(item=>
      <li key={item.section+item.slug}><button onClick={()=>setDraft(item)}>{item.title} · {item.section} · {item.published?'Published':'Draft'}</button></li>)}</ul>
    <form onSubmit={async e=>{e.preventDefault();setBusy(true);try{await callFirebase('staffDesk',{action:'saveContent',entry:draft});refresh(v=>v+1);report('Entry saved.');setDraft(blank)}catch{report('Unable to save this entry. Check the fields.')}finally{setBusy(false)}}}>
      <label>Section<select value={draft.section} onChange={e=>field('section',e.target.value)}>{['pages','services','projects','team'].map(key=><option key={key}>{key}</option>)}</select></label>
      <label>URL slug<input value={draft.slug} pattern="[a-z0-9]+(-[a-z0-9]+)*" required onChange={e=>field('slug',e.target.value)}/></label>
      <label>Title<input value={draft.title} required onChange={e=>field('title',e.target.value)}/></label>
      <label>Summary<textarea value={draft.summary} required onChange={e=>field('summary',e.target.value)}/></label>
      <label>Body<textarea rows={8} value={draft.body} onChange={e=>field('body',e.target.value)}/></label>
      <label>Public image<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={e=>{const f=e.target.files?.[0];if(f)void upload(f)}}/></label>
      {draft.imageId&&<label>Image description<input value={draft.alt} required onChange={e=>field('alt',e.target.value)}/></label>}
      <label><span><input type="checkbox" checked={draft.published} onChange={e=>field('published',e.target.checked)}/> Publish entry</span></label>
      <button className="pill" disabled={busy}>Save entry</button><button type="button" onClick={()=>setDraft(blank)}>Clear editor</button>
    </form><p role="status">{message}</p></>;
}
