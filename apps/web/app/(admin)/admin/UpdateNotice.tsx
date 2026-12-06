'use client';
import {useEffect,useState} from 'react';
import {publishedRelease,releaseOf} from './version';

/**
 * A tab that stays open keeps running the version it loaded. This looks for a newer release when the screen opens, when you
 * return to the tab and every five minutes, then offers a one-click refresh. It also refreshes by itself when you move to
 * another screen, unless you have unsaved changes.
 */
export function UpdateNotice({unsaved}:{unsaved:boolean}){
  const [stale,setStale]=useState(false);
  useEffect(()=>{
    const running=releaseOf(document.documentElement.innerHTML);
    if(!running)return; // local development has no release file name
    const check=async()=>{
      try{
        const response=await fetch('/BUILD_ID?check='+Date.now(),{cache:'no-store'});
        const latest=response.ok?publishedRelease(await response.text()):null;
        if(latest&&latest!==running)setStale(true);
      }catch{/* offline or busy: try again later */}
    };
    const onVisible=()=>{if(document.visibilityState==='visible')void check()};
    void check();
    const timer=setInterval(()=>void check(),300_000);
    document.addEventListener('visibilitychange',onVisible);
    return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',onVisible)};
  },[]);
  useEffect(()=>{
    if(!stale||unsaved)return;
    const onMove=()=>location.reload();
    window.addEventListener('hashchange',onMove);
    return ()=>window.removeEventListener('hashchange',onMove);
  },[stale,unsaved]);
  if(!stale)return null;
  return <div className="update-notice" role="status"><span>A new version of Studio is ready.</span><button type="button" className="btn sm gold" onClick={()=>location.reload()}>Refresh now</button></div>;
}
