'use client';
import {createContext,useCallback,useContext,useEffect,useMemo,useState} from 'react';
import fieldData from '../../../cms/generated/site-fields.generated.json';
import {staff,type Notify} from './api';

export type Field={key:string;page:string;area:string;kind:string;text:string;long:boolean;alt?:string};
// The announcement strip is managed in Contact & settings, so its wording is not offered as page text.
export const fields=(fieldData as Field[]).filter(f=>f.area!=='Announcement bar');
export const fieldByKey=new Map(fields.map(f=>[f.key,f]));

export type Edits={
  loaded:boolean;busy:boolean;pending:number;saved:Record<string,string>;draft:Record<string,string|null>;
  value:(field:Field)=>string;isEdited:(field:Field)=>boolean;
  set:(field:Field,value:string)=>void;reset:(field:Field)=>void;save:()=>Promise<void>;discard:()=>void;
};
const Ctx=createContext<Edits|null>(null);
export const EditsProvider=Ctx.Provider;
export function useEdits(){const v=useContext(Ctx);if(!v)throw new Error('Edits unavailable');return v}

/** Unsaved website edits (text and photos), shared by the visual editor and the text list so there is one save bar. */
export function useEditsStore(notify:Notify,enabled:boolean):Edits{
  const [saved,setSaved]=useState<Record<string,string>>({});
  const [draft,setDraft]=useState<Record<string,string|null>>({});
  const [loaded,setLoaded]=useState(false),[busy,setBusy]=useState(false);
  useEffect(()=>{
    if(!enabled)return;
    staff<{values:Record<string,string>}>({action:'siteText'}).then(r=>setSaved(r.values)).catch(()=>notify('Unable to load saved text.','error')).finally(()=>setLoaded(true));
  },[enabled,notify]);
  const pending=Object.keys(draft).length;
  useEffect(()=>{
    if(!pending)return;
    const warn=(e:BeforeUnloadEvent)=>{e.preventDefault()};
    window.addEventListener('beforeunload',warn);
    return ()=>window.removeEventListener('beforeunload',warn);
  },[pending]);
  const value=useCallback((f:Field)=>f.key in draft?(draft[f.key]??f.text):(saved[f.key]??f.text),[draft,saved]);
  const isEdited=useCallback((f:Field)=>f.key in draft||saved[f.key]!==undefined,[draft,saved]);
  const set=useCallback((f:Field,v:string)=>setDraft(prev=>{
    const next={...prev};const current=saved[f.key]??f.text;const trimmed=v.trim();
    if(trimmed===current)delete next[f.key];
    else if(trimmed===f.text){if(saved[f.key]!==undefined)next[f.key]=null;else delete next[f.key]}
    else next[f.key]=f.kind==='Image'?trimmed:v;
    return next;
  }),[saved]);
  const reset=useCallback((f:Field)=>setDraft(prev=>{const next={...prev};if(saved[f.key]!==undefined)next[f.key]=null;else delete next[f.key];return next}),[saved]);
  const save=useCallback(async()=>{
    setBusy(true);
    try{
      const entries=Object.entries(draft);
      for(let i=0;i<entries.length;i+=150)await staff({action:'saveSiteText',values:Object.fromEntries(entries.slice(i,i+150))});
      setSaved(prev=>{const next={...prev};for(const [k,v] of entries){if(v===null)delete next[k];else next[k]=v.trim()}return next});
      setDraft({});
      notify(entries.length+(entries.length===1?' change':' changes')+' published. The live site updates within about two minutes.');
    }catch{notify('Could not save. Check your connection and permissions, then try again.','error')}
    finally{setBusy(false)}
  },[draft,notify]);
  const discard=useCallback(()=>setDraft({}),[]);
  return useMemo(()=>({loaded,busy,pending,saved,draft,value,isEdited,set,reset,save,discard}),[loaded,busy,pending,saved,draft,value,isEdited,set,reset,save,discard]);
}
