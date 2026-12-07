'use client';

import {useEffect,useState,type FormEvent} from 'react';
import type {HomepageResult as PublishedResult,HomepageResultDraft} from '../../../../cms/homepageResult';
import {staff,type Notify} from '../api';
import {ImageField} from '../media';
import {PageHead} from '../ui';

type ResultResponse={entry:PublishedResult|null;hidden:boolean;visible:boolean};
const empty:HomepageResultDraft={result:'',context:'',measuredOn:'',reviewOn:'',image:'',photoAlt:'',photoCaption:'',evidence:''};

export function HomepageResult({notify}:{notify:Notify}){
  const [record,setRecord]=useState<ResultResponse|null>(null);
  const [draft,setDraft]=useState<HomepageResultDraft>(empty);
  const [confirmed,setConfirmed]=useState(false);
  const [busy,setBusy]=useState(false);
  const [loadFailed,setLoadFailed]=useState(false);
  useEffect(()=>{
    let active=true;
    staff<ResultResponse>({action:'homepageResult'}).then(response=>{
      if(!active)return;
      setRecord(response);
      setDraft(response.entry??empty);
    }).catch(()=>{if(active)setLoadFailed(true)});
    return ()=>{active=false};
  },[]);

  function change(field:keyof HomepageResultDraft,value:string){
    setDraft(current=>({...current,[field]:value}));
    setConfirmed(false);
  }

  async function publish(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(!draft.image||!confirmed){
      notify('Choose a photo and confirm the evidence before publishing.','error');
      return;
    }
    setBusy(true);
    try{
      const response=await staff<ResultResponse>({action:'publishHomepageResult',result:{...draft,confirmed}});
      setRecord(response);
      setConfirmed(false);
      notify('Homepage result published.');
    }catch(error){
      notify(error instanceof Error?error.message:'Unable to publish the result.','error');
    }finally{setBusy(false)}
  }

  async function hide(){
    if(!record)return;
    setBusy(true);
    try{
      await staff({action:'hideHomepageResult'});
      setRecord({...record,hidden:true,visible:false});
      setConfirmed(false);
      notify('Homepage result hidden.');
    }catch(error){
      notify(error instanceof Error?error.message:'Unable to hide the result.','error');
    }finally{setBusy(false)}
  }

  return <>
    <PageHead title="Homepage result" text="Publish one dated case-study result with an approved team or facility photo.">
      <a className="btn" href="/" target="_blank" rel="noreferrer">View homepage</a>
    </PageHead>
    {loadFailed&&<p className="msg" role="alert">Unable to load the homepage result. Reload Studio to try again.</p>}
    {!loadFailed&&!record&&<div className="panel panel-pad"><p className="muted" role="status">Loading homepage result…</p></div>}
    {record&&<form className="panel" onSubmit={publish}>
      <div className="panel-head"><h2>Case study</h2>
        <span className={'badge '+(record.visible?'ok':'plain')} role="status">{record.visible?'Published':!record.hidden?'Review due':'Hidden'}</span>
      </div>
      <fieldset className="panel-pad stack" disabled={busy} style={{border:0,minWidth:0}}>
        <div className="form-grid">
          <div className="field wide">
            <label htmlFor="home-result">Result headline</label>
            <input id="home-result" className="input" required minLength={5} maxLength={100} value={draft.result} onChange={event=>change('result',event.target.value)}/>
          </div>
          <div className="field wide">
            <label htmlFor="home-context">What the team delivered</label>
            <textarea id="home-context" className="textarea" required rows={3} minLength={10} maxLength={240} value={draft.context} onChange={event=>change('context',event.target.value)}/>
          </div>
          <div className="field">
            <label htmlFor="home-measured">Result date</label>
            <input id="home-measured" className="input" type="date" required value={draft.measuredOn} onChange={event=>change('measuredOn',event.target.value)}/>
          </div>
          <div className="field">
            <label htmlFor="home-review">Review date</label>
            <input id="home-review" className="input" type="date" required value={draft.reviewOn} onChange={event=>change('reviewOn',event.target.value)}/>
            <span className="hint">The result is hidden on this date unless you review and publish it again.</span>
          </div>
          <div className="field wide">
            <label htmlFor="home-evidence">Internal evidence reference</label>
            <input id="home-evidence" className="input" required minLength={3} maxLength={180} value={draft.evidence} onChange={event=>change('evidence',event.target.value)}/>
            <span className="hint">Use the title or reference number of the source report. This field is private.</span>
          </div>
          <div className="wide">
            <ImageField label="Team or facility photo" value={draft.image} onChange={value=>change('image',value)} folder="site" notify={notify}/>
          </div>
          <div className="field">
            <label htmlFor="home-photo-caption">Photo caption</label>
            <input id="home-photo-caption" className="input" required minLength={3} maxLength={100} value={draft.photoCaption} onChange={event=>change('photoCaption',event.target.value)}/>
          </div>
          <div className="field">
            <label htmlFor="home-photo-alt">Photo description for screen readers</label>
            <input id="home-photo-alt" className="input" required minLength={3} maxLength={140} value={draft.photoAlt} onChange={event=>change('photoAlt',event.target.value)}/>
          </div>
        </div>
        <label className="switch"><input type="checkbox" checked={confirmed} required onChange={event=>setConfirmed(event.target.checked)}/>I checked the result against its source and have permission to publish this photo and case-study information.</label>
        <div className="row">
          <button className="btn gold" disabled={busy}>{busy?'Saving…':record.visible?'Publish update':'Publish result'}</button>
          {!record.hidden&&<button type="button" className="btn" disabled={busy} onClick={()=>void hide()}>Hide from homepage</button>}
        </div>
      </fieldset>
    </form>}
  </>;
}
