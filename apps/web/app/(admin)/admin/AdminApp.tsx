'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import type {User} from 'firebase/auth';
import {ChangePassword} from './ChangePassword';
import {devMode,firebaseReady,staff,type Notify} from './api';
import {EditsProvider,useEditsStore} from './edits';
import {Icon} from './Icon';
import {MediaProvider,MediaView,useMediaInfo} from './media';
import {Dashboard} from './views/Dashboard';
import {Editor} from './views/Editor';
import {HomepageResult} from './views/HomepageResult';
import {Applications} from './views/Applications';
import {Inbox} from './views/Inbox';
import {Jobs} from './views/Jobs';
import {Projects} from './views/Projects';
import {SettingsView} from './views/Settings';
import {Services} from './views/Services';
import {TextList} from './views/TextList';
import {Team} from './views/Team';
import {ComingSoon} from './ui';
import {UpdateNotice} from './UpdateNotice';
import {comingSoon} from '../../../cms/release';

type Session={status:'loading'}|{status:'unconfigured'}|{status:'error';message:string}|{status:'out'}|{status:'denied';email:string}|{status:'ready';email:string;admin:boolean;hr:boolean;user?:User};
type View='dashboard'|'editor'|'text'|'services'|'projects'|'jobs'|'settings'|'media'|'applications'|'inquiries'|'team'|'homepageResult';
const nav:{label:string;admin?:boolean;items:[View,string][]}[]=[
  {label:'Overview',items:[['dashboard','Dashboard']]},
  {label:'Website',items:[['editor','Website editor'],['text','Page text'],['homepageResult','Homepage result'],['services','Services'],['projects','Projects'],['jobs','Careers']]},
  {label:'Company',items:[['settings','Contact & settings'],['media','Media library']]},
  {label:'Inbox',admin:true,items:[['applications','Applications'],['inquiries','Inquiries']]},
  {label:'Access',admin:true,items:[['team','Team access']]}
];
const titles=Object.fromEntries(nav.flatMap(g=>g.items.map(([v,l])=>[v,{label:l,group:g.label}]))) as Record<View,{label:string;group:string}>;
const allViews=Object.keys(titles) as View[];
/** Screens held back by cms/release.ts. Your own computer shows everything (NEXT_PUBLIC_SHOW_ALL_SECTIONS=1 in .env.development.local). */
const held:string[]=process.env.NEXT_PUBLIC_SHOW_ALL_SECTIONS==='1'?[]:comingSoon;

function parse():{view:View;params:Record<string,string>}{
  const raw=typeof location==='undefined'?'':location.hash.replace(/^#\/?/,'');
  const [name='',query='']=raw.split('?');
  const view=(allViews.find(v=>v===name)??'dashboard') as View;
  return {view,params:Object.fromEntries(new URLSearchParams(query))};
}

function useSession(){
  const [session,setSession]=useState<Session>({status:'loading'});
  useEffect(()=>{
    if(devMode){setSession({status:'ready',email:'dev@localhost',admin:true,hr:false});return}
    if(!firebaseReady){setSession({status:'unconfigured'});return}
    let off=()=>{},cancelled=false;
    (async()=>{
      try{
        const [{onIdTokenChanged},{firebaseAuth}]=await Promise.all([import('firebase/auth'),import('../../../firebase-auth')]);
        if(cancelled)return;
        off=onIdTokenChanged(firebaseAuth(),async user=>{
          if(!user){setSession({status:'out'});return}
          try{
            const claims=(await user.getIdTokenResult()).claims,admin=claims.admin===true;
            setSession(admin||claims.editor===true||claims.hr===true?{status:'ready',email:user.email??'',admin,user,hr:claims.hr===true&&!admin&&claims.editor!==true}:{status:'denied',email:user.email??''});
          }catch{setSession({status:'error',message:'Unable to verify staff access. Reload and try again.'})}
        });
      }catch(error){setSession({status:'error',message:error instanceof Error?error.message:'Sign-in is unavailable.'})}
    })();
    return ()=>{cancelled=true;off()};
  },[]);
  const signIn=useCallback(async(email:string,password:string)=>{
    try{
      const [{signInWithEmailAndPassword},{firebaseAuth}]=await Promise.all([import('firebase/auth'),import('../../../firebase-auth')]);
      await signInWithEmailAndPassword(firebaseAuth(),email,password);return null;
    }catch{return 'Those credentials were not accepted.'}
  },[]);
  const reset=useCallback(async(email:string)=>{
    try{
      const [{sendPasswordResetEmail},{firebaseAuth}]=await Promise.all([import('firebase/auth'),import('../../../firebase-auth')]);
      await sendPasswordResetEmail(firebaseAuth(),email);
    }catch{/* Same answer either way, so the form never reveals which addresses have accounts. */}
  },[]);
  const signOut=useCallback(()=>{void Promise.all([import('firebase/auth'),import('../../../firebase-auth')]).then(([{signOut:out},{firebaseAuth}])=>out(firebaseAuth()))},[]);
  return {session,signIn,reset,signOut};
}

function Brand(){return <a className="brandbar" href="/" target="_blank" rel="noreferrer"><img src="/brand/logo-mark.webp" alt=""/><span><b>A&amp;H Studio</b><small>Website platform</small></span></a>}
function LoginScreen({children}:{children:React.ReactNode}){
  return <main className="login">
    <section className="login-art"><div className="brandbar"><img src="/brand/logo-mark.webp" alt=""/><span><b>A&amp;H Solutions</b><small>Website platform</small></span></div>
      <div><h2>Run the whole website <em>from one place.</em></h2><p>Edit pages in context, publish jobs, manage services, projects and photos. No code, no waiting.</p></div>
      <small>© A&amp;H Solutions · Karan Nagar, Srinagar</small></section>
    <section className="login-form">{children}</section>
  </main>;
}
function Login({signIn,reset,notice}:{signIn:(e:string,p:string)=>Promise<string|null>;reset:(e:string)=>Promise<void>;notice?:string}){
  const [busy,setBusy]=useState(false),[error,setError]=useState(''),[mode,setMode]=useState<'in'|'reset'|'sent'>('in');
  if(mode==='sent')return <div className="stack" style={{gap:16}}>
    <div><h1>Check your email</h1><p className="muted" style={{marginTop:6}}>If that address belongs to a staff account, a link to choose a new password is on its way. It can take a minute, and may land in spam.</p></div>
    <button className="btn lg" onClick={()=>setMode('in')}>Back to sign in</button>
  </div>;
  if(mode==='reset')return <form onSubmit={async e=>{e.preventDefault();const d=new FormData(e.currentTarget);setBusy(true);await reset(String(d.get('email')).trim());setBusy(false);setMode('sent')}}>
    <div><h1>Reset password</h1><p className="muted" style={{marginTop:6}}>Enter your staff email and we will send a reset link.</p></div>
    <div className="field"><label htmlFor="rem">Email</label><input id="rem" className="input" name="email" type="email" autoComplete="username" required style={{height:42}}/></div>
    <button className="btn gold lg" disabled={busy}>{busy?'Sending…':'Send reset link'}</button>
    <button type="button" className="btn ghost" onClick={()=>setMode('in')}>Back to sign in</button>
  </form>;
  return <form onSubmit={async e=>{e.preventDefault();const d=new FormData(e.currentTarget);setBusy(true);setError('');const p=await signIn(String(d.get('email')),String(d.get('password')));if(p)setError(p);setBusy(false)}}>
    <div><h1>Sign in</h1><p className="muted" style={{marginTop:6}}>Use your A&amp;H staff account.</p></div>
    {notice&&<p className="msg info">{notice}</p>}{error&&<p className="msg" role="alert">{error}</p>}
    <div className="field"><label htmlFor="em">Email</label><input id="em" className="input" name="email" type="email" autoComplete="username" required style={{height:42}}/></div>
    <div className="field"><label htmlFor="pw">Password</label><input id="pw" className="input" name="password" type="password" autoComplete="current-password" required style={{height:42}}/></div>
    <button className="btn gold lg" disabled={busy}>{busy?'Signing in…':'Sign in'}</button>
    <button type="button" className="btn ghost" onClick={()=>setMode('reset')}>Forgot your password?</button>
  </form>;
}

function Shell({email,admin,hr,user,onSignOut}:{email:string;admin:boolean;hr:boolean;user:User|undefined;onSignOut:()=>void}){
  const [route,setRoute]=useState(parse());
  const [navOpen,setNavOpen]=useState(false),[menu,setMenu]=useState(false);
  const [toasts,setToasts]=useState<{id:number;message:string;tone:'ok'|'error'}[]>([]);
  const [badge,setBadge]=useState(0);
  const [changingPassword,setChangingPassword]=useState(false);
  const media=useMediaInfo();
  const notify:Notify=useCallback((message,tone='ok')=>{
    const id=Date.now()+Math.random();
    setToasts(l=>[...l,{id,message,tone}]);
    setTimeout(()=>setToasts(l=>l.filter(t=>t.id!==id)),tone==='error'?6500:3600);
  },[]);
  const edits=useEditsStore(notify,true);
  const menuRef=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const on=()=>{setRoute(parse());setNavOpen(false);window.scrollTo(0,0)};
    window.addEventListener('hashchange',on);return ()=>window.removeEventListener('hashchange',on);
  },[]);
  useEffect(()=>{
    const close=(e:MouseEvent)=>{if(menu&&!menuRef.current?.contains(e.target as Node))setMenu(false)};
    window.addEventListener('mousedown',close);return ()=>window.removeEventListener('mousedown',close);
  },[menu]);
  useEffect(()=>{if(hr&&route.view!=='applications')location.hash='/applications'},[hr,route.view]);
  // The inbox badge: once on opening, then every two minutes while the tab is visible (one cheap count, not on every screen change).
  useEffect(()=>{
    if(!admin&&!hr)return;
    const refresh=()=>{if(document.visibilityState==='visible')staff<{newApplications:number}>({action:'badge'}).then(s=>setBadge(s.newApplications)).catch(()=>{})};
    refresh();const timer=setInterval(refresh,120_000);return ()=>clearInterval(timer);
  },[admin,hr]);
  const go=useCallback((view:string,params?:Record<string,string>)=>{location.hash='/'+view+(params&&Object.keys(params).length?'?'+new URLSearchParams(params).toString():'')},[]);
  const clearParams=useCallback(()=>{history.replaceState(null,'','#/'+route.view)},[route.view]);
  const view=route.view==='homepageResult'&&!admin?'dashboard':route.view;
  const {params}=route;
  const soon=held.includes(view);
  const wide=view==='editor'&&!soon;
  return <MediaProvider value={media}><EditsProvider value={edits}>
    <div className="app" data-nav={navOpen?'open':'closed'}>
      <aside className="sidebar" aria-label="Main navigation">
        <Brand/>
        <nav className="nav">{nav.map(g=>({...g,items:g.items.filter(([v])=>hr?v==='applications':v!=='homepageResult'||admin)})).filter(g=>hr?g.items.length>0:(!g.admin||admin)).map(g=><div key={g.label}><div className="nav-label">{g.label}</div>
          {g.items.map(([v,l])=><button key={v} aria-current={view===v?'page':undefined} onClick={()=>go(v)}><Icon name={v}/>{l}{held.includes(v)&&<span className="soon-tag">Soon</span>}{(v==='applications'||v==='inquiries')&&badge>0&&v==='applications'?<span className="count">{badge}</span>:null}</button>)}</div>)}</nav>
        <div className="side-foot"><a href="/" target="_blank" rel="noreferrer">View live site<Icon name="external" size={15}/></a></div>
      </aside>
      <div className="scrim" onClick={()=>setNavOpen(false)}/>
      <div className="main">
        <header className="topbar">
          <button className="iconbtn burger" aria-label="Open menu" aria-expanded={navOpen} onClick={()=>setNavOpen(v=>!v)}><Icon name="menu"/></button>
          <div className="crumbs"><span>{titles[view].group}</span><i>/</i><b>{titles[view].label}</b></div>
          <div className="top-actions">
            {edits.pending>0&&view!=='editor'&&view!=='text'&&<button className="btn sm gold" onClick={()=>go('text')}>{edits.pending} unsaved</button>}
            <div className="menu-wrap" ref={menuRef}>
              <button className="avatar" onClick={()=>setMenu(v=>!v)} aria-label="Account menu" aria-expanded={menu}>{email.slice(0,1).toUpperCase()||'A'}</button>
              {menu&&<div className="menu" role="menu"><div className="who"><b>{email}</b><span className="muted">{admin?'Administrator':hr?'HR':'Editor'}</span></div>
                <a href="/" target="_blank" rel="noreferrer">View live site</a>
                {user?.email&&<button type="button" onClick={()=>{setMenu(false);setChangingPassword(true)}}>Change password</button>}
                {!devMode&&<button onClick={onSignOut}>Sign out</button>}</div>}
            </div>
          </div>
        </header>
        <div className={wide?'':'page'}>
          {soon&&<ComingSoon title={titles[view].label}/>}
          {!soon&&view==='dashboard'&&<Dashboard admin={admin} go={go}/>}
          {!soon&&view==='editor'&&<Editor notify={notify} initialPath={params.path??'/'} go={go}/>}
          {!soon&&view==='text'&&<TextList notify={notify}/>}
          {!soon&&view==='homepageResult'&&admin&&<HomepageResult notify={notify}/>}
          {!soon&&view==='services'&&<Services notify={notify} {...(params.edit?{edit:params.edit}:{})} clearEdit={clearParams}/>}
          {!soon&&view==='projects'&&<Projects notify={notify} {...(params.edit?{edit:params.edit}:{})} clearEdit={clearParams}/>}
          {!soon&&view==='jobs'&&<Jobs notify={notify}/>}
          {!soon&&view==='settings'&&<SettingsView notify={notify} admin={admin}/>}
          {!soon&&view==='media'&&<MediaView notify={notify} admin={admin}/>}
          {!soon&&view==='applications'&&(admin||hr)&&<Applications notify={notify} admin={admin}/>}
          {!soon&&view==='inquiries'&&admin&&<Inbox queue="inquiries" notify={notify}/>}
          {!soon&&view==='team'&&admin&&<Team notify={notify}/>}
        </div>
      </div>
      <div className={'savebar'+(edits.pending?' show':'')} role="region" aria-label="Unsaved changes">
        <span><b>{edits.pending}</b> unsaved {edits.pending===1?'change':'changes'}</span>
        <button className="btn sm" onClick={edits.discard} disabled={edits.busy}>Discard</button>
        <button className="btn sm gold" onClick={()=>void edits.save()} disabled={edits.busy}>{edits.busy?'Publishing…':'Publish changes'}</button>
      </div>
      {user?.email&&changingPassword&&<ChangePassword user={user} onClose={()=>{
        setChangingPassword(false);
        menuRef.current?.querySelector<HTMLButtonElement>('.avatar')?.focus();
      }} onSuccess={()=>notify('Password changed.')}/>}
      <UpdateNotice unsaved={edits.pending>0}/>
      <div className="toasts" role="status" aria-live="polite">{toasts.map(t=><div key={t.id} className={'toast '+t.tone}>{t.message}</div>)}</div>
    </div>
  </EditsProvider></MediaProvider>;
}

export function AdminApp(){
  const {session,signIn,reset,signOut}=useSession();
  if(session.status==='loading')return <LoginScreen><p className="muted" role="status">Checking your session…</p></LoginScreen>;
  if(session.status==='unconfigured')return <LoginScreen><div className="box"><h1>Connect Firebase</h1><p className="msg info">Add the Firebase project settings to <b>apps/web/.env</b> and restart.</p></div></LoginScreen>;
  if(session.status==='error')return <LoginScreen><div className="box"><p className="msg" role="alert">{session.message}</p></div></LoginScreen>;
  if(session.status==='out')return <LoginScreen><Login signIn={signIn} reset={reset}/></LoginScreen>;
  if(session.status==='denied')return <LoginScreen><Login signIn={signIn} reset={reset} notice={session.email+' does not have staff access. Ask an administrator to grant it, then sign in again.'}/></LoginScreen>;
  return <Shell email={session.email} admin={session.admin} hr={session.hr} user={session.user} onSignOut={signOut}/>;
}
