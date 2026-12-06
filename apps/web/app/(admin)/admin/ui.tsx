'use client';
import {useEffect,type ReactNode} from 'react';
import {Icon} from './Icon';

function useEscape(onClose:()=>void){
  useEffect(()=>{
    const on=(e:KeyboardEvent)=>{if(e.key==='Escape')onClose()};
    window.addEventListener('keydown',on);
    const prev=document.body.style.overflow;document.body.style.overflow='hidden';
    return ()=>{window.removeEventListener('keydown',on);document.body.style.overflow=prev};
  },[onClose]);
}
export function Modal({title,onClose,children,foot,large}:{title:string;onClose:()=>void;children:ReactNode;foot?:ReactNode;large?:boolean}){
  useEscape(onClose);
  return <div className="overlay" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}>
    <div className={'modal'+(large?' lg':'')} role="dialog" aria-modal="true" aria-label={title}>
      <div className="modal-head"><h2>{title}</h2><button className="iconbtn" onClick={onClose} aria-label="Close"><Icon name="close"/></button></div>
      <div className="modal-body">{children}</div>
      {foot&&<div className="modal-foot">{foot}</div>}
    </div>
  </div>;
}
export function Drawer({title,onClose,children,foot}:{title:string;onClose:()=>void;children:ReactNode;foot?:ReactNode}){
  useEscape(onClose);
  return <div className="overlay right" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}>
    <aside className="drawer" role="dialog" aria-modal="true" aria-label={title}>
      <div className="drawer-head"><h2>{title}</h2><button className="iconbtn" onClick={onClose} aria-label="Close"><Icon name="close"/></button></div>
      <div className="drawer-body">{children}</div>
      {foot&&<div className="drawer-foot">{foot}</div>}
    </aside>
  </div>;
}
export function Confirm({title,message,action,busy,onConfirm,onClose}:{title:string;message:string;action:string;busy?:boolean;onConfirm:()=>void;onClose:()=>void}){
  return <Modal title={title} onClose={onClose} foot={<><button className="btn" onClick={onClose} disabled={busy}>Cancel</button><button className="btn danger" onClick={onConfirm} disabled={busy}>{busy?'Working…':action}</button></>}>
    <p className="muted">{message}</p>
  </Modal>;
}
export function PageHead({title,text,children}:{title:string;text?:string;children?:ReactNode}){
  return <div className="page-head"><div className="grow"><h1>{title}</h1>{text&&<p>{text}</p>}</div>{children&&<div className="row">{children}</div>}</div>;
}
export function Empty({title,text,children}:{title:string;text?:string;children?:ReactNode}){
  return <div className="empty"><b>{title}</b>{text&&<p>{text}</p>}{children}</div>;
}
/** Shown in place of a screen that cms/release.ts holds back. */
export function ComingSoon({title}:{title:string}){
  return <div className="coming-soon" role="status"><span className="eyebrow">In progress</span><h2>{title} is coming soon</h2><p>We are finishing this screen. It will open here as soon as it is ready.</p><a className="btn" href="#/dashboard">Back to dashboard</a></div>;
}
export const slugify=(text:string)=>text.toLowerCase().replace(/&/g,' and ').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,80);
