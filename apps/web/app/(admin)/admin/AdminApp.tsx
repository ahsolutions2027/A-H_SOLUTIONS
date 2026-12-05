'use client';
import {useCallback,useEffect,useState,type ReactNode} from 'react';
import {demo,firebaseReady,staff,type Notify,type Stats} from './api';
import {Dashboard} from './views/Dashboard';
import {SiteText} from './views/SiteText';
import {Jobs} from './views/Jobs';
import {Inbox} from './views/Inbox';

type View='dashboard'|'text'|'jobs'|'inbox';
type Session={status:'loading'}|{status:'unconfigured'}|{status:'error';message:string}|{status:'out'}|{status:'denied';email:string}|{status:'ready';email:string;admin:boolean};

const icons:Record<View,ReactNode>={
  dashboard:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></svg>,
  text:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 7V5h16v2M9 19h6M12 5v14"/></svg>,
  jobs:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/></svg>,
  inbox:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5.1 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-6.9A2 2 0 0 0 16.7 4H7.3a2 2 0 0 0-1.8 1.1z"/></svg>
};
const titles:Record<View,string>={dashboard:'Dashboard',text:'Website text',jobs:'Job postings',inbox:'Inquiries & applications'};

function readView():View{
  const hash=typeof location==='undefined'?'':location.hash.replace(/^#\/?/,'');
  return (['dashboard','text','jobs','inbox'] as const).find(v=>v===hash)??'dashboard';
}

function useSession():{session:Session;signIn:(email:string,password:string)=>Promise<string|null>;signOut:()=>void}{
  const [session,setSession]=useState<Session>({status:'loading'});
  useEffect(()=>{
    if(demo){setSession({status:'ready',email:'demo@aandhsolutions.in',admin:true});return}
    if(!firebaseReady){setSession({status:'unconfigured'});return}
    let off=()=>{};
    let cancelled=false;
    (async()=>{
      try{
        const [{onIdTokenChanged},{firebaseAuth}]=await Promise.all([import('firebase/auth'),import('../../../firebase-auth')]);
        if(cancelled)return;
        off=onIdTokenChanged(firebaseAuth(),async user=>{
          if(!user){setSession({status:'out'});return}
          try{
            const claims=(await user.getIdTokenResult()).claims;
            const admin=claims.admin===true;
            setSession(admin||claims.editor===true?{status:'ready',email:user.email??'',admin}:{status:'denied',email:user.email??''});
          }catch{setSession({status:'error',message:'Unable to verify staff access. Reload and try again.'})}
        });
      }catch(error){setSession({status:'error',message:error instanceof Error?error.message:'Sign-in is unavailable.'})}
    })();
    return ()=>{cancelled=true;off()};
  },[]);
  const signIn=useCallback(async(email:string,password:string)=>{
    try{
      const [{signInWithEmailAndPassword},{firebaseAuth}]=await Promise.all([import('firebase/auth'),import('../../../firebase-auth')]);
      await signInWithEmailAndPassword(firebaseAuth(),email,password);
      return null;
    }catch{return 'Those credentials were not accepted.'}
  },[]);
  const signOut=useCallback(()=>{
    if(demo)return;
    void Promise.all([import('firebase/auth'),import('../../../firebase-auth')]).then(([{signOut:out},{firebaseAuth}])=>out(firebaseAuth()));
  },[]);
  return {session,signIn,signOut};
}

function Brand(){return <a className="brand" href="/" target="_blank" rel="noreferrer"><img src="/brand/logo-mark.webp" alt=""/><span>A&amp;H Solutions<small>Staff dashboard</small></span></a>}

function Login({signIn,notice}:{signIn:(email:string,password:string)=>Promise<string|null>;notice?:string}){
  const [busy,setBusy]=useState(false),[error,setError]=useState('');
  return <main className="login"><form className="card" onSubmit={async event=>{
    event.preventDefault();
    const data=new FormData(event.currentTarget);
    setBusy(true);setError('');
    const problem=await signIn(String(data.get('email')),String(data.get('password')));
    if(problem)setError(problem);
    setBusy(false);
  }}>
    <Brand/>
    <div><h2>Sign in</h2><p className="sub">Use the staff account created for you in Firebase.</p></div>
    {notice&&<p className="msg info">{notice}</p>}
    {error&&<p className="msg" role="alert">{error}</p>}
    <label className="lbl">Email<input name="email" type="email" autoComplete="username" required/></label>
    <label className="lbl">Password<input name="password" type="password" autoComplete="current-password" required/></label>
    <button className="btn primary" disabled={busy}>{busy?'Signing in…':'Sign in'}</button>
  </form></main>;
}

function Setup(){
  return <main className="login"><div className="card">
    <Brand/>
    <h2>Connect Firebase to enable the dashboard</h2>
    <p className="msg info">The staff dashboard needs the Firebase project settings. Add these to <b>apps/web/.env</b> and restart:</p>
    <pre style={{margin:0,padding:14,background:'#f3f5f8',borderRadius:12,overflow:'auto',fontSize:13}}>{`NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
FIREBASE_SERVICE_ACCOUNT_FILE=`}</pre>
    <p className="sub">See docs/OPERATIONS.md for the full provider checklist.</p>
  </div></main>;
}

export function AdminApp(){
  const {session,signIn,signOut}=useSession();
  const [view,setView]=useState<View>('dashboard');
  const [navOpen,setNavOpen]=useState(false);
  const [toasts,setToasts]=useState<{id:number;message:string;tone:'ok'|'error'}[]>([]);
  const [badge,setBadge]=useState(0);

  useEffect(()=>{
    setView(readView());
    const onHash=()=>{setView(readView());setNavOpen(false);window.scrollTo(0,0)};
    window.addEventListener('hashchange',onHash);
    return ()=>window.removeEventListener('hashchange',onHash);
  },[]);
  const notify:Notify=useCallback((message,tone='ok')=>{
    const id=Date.now()+Math.random();
    setToasts(list=>[...list,{id,message,tone}]);
    setTimeout(()=>setToasts(list=>list.filter(t=>t.id!==id)),tone==='error'?6500:3800);
  },[]);
  useEffect(()=>{
    if(session.status!=='ready'||!session.admin)return;
    staff<Stats>({action:'stats'}).then(s=>setBadge((s.newInquiries??0)+(s.newApplications??0))).catch(()=>{});
  },[session.status,view]);

  if(session.status==='loading')return <main className="login"><p style={{color:'#fff'}} role="status">Checking your session…</p></main>;
  if(session.status==='unconfigured')return <Setup/>;
  if(session.status==='error')return <main className="login"><div className="card"><Brand/><p className="msg" role="alert">{session.message}</p></div></main>;
  if(session.status==='out')return <Login signIn={signIn}/>;
  if(session.status==='denied')return <Login signIn={signIn} notice={session.email+' does not have staff access. Ask an administrator to grant it, then sign in again.'}/>;

  const items=(['dashboard','text','jobs'] as View[]).concat(session.admin?['inbox']:[]);
  const go=(next:View)=>{location.hash='/'+next;setView(next)};
  return <div className="adm" data-nav={navOpen?'open':'closed'}>
    <aside className="side" aria-label="Dashboard navigation">
      <Brand/>
      <nav className="nav">{items.map(item=><button key={item} aria-current={view===item?'page':undefined} onClick={()=>go(item)}>
        {icons[item]}{titles[item].split(' & ')[0]}{item==='inbox'&&badge>0&&<span className="count">{badge}</span>}</button>)}</nav>
      <div className="side-foot">
        <div><b>{session.email}</b><span className="role-chip">{session.admin?'Administrator':'Editor'}</span></div>
        <a href="/" target="_blank" rel="noreferrer">View live site ↗</a>
        {!demo&&<button onClick={signOut}>Sign out</button>}
        {demo&&<span>Demo mode: changes are stored in this browser only.</span>}
      </div>
    </aside>
    <div className="scrim" onClick={()=>setNavOpen(false)}/>
    <div className="main">
      <header className="top">
        <button className="burger" aria-label="Open menu" aria-expanded={navOpen} onClick={()=>setNavOpen(v=>!v)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>
        <h1>{titles[view]}</h1>
      </header>
      <div className="page">
        {view==='dashboard'&&<Dashboard admin={session.admin} go={go}/>}
        {view==='text'&&<SiteText notify={notify}/>}
        {view==='jobs'&&<Jobs notify={notify}/>}
        {view==='inbox'&&session.admin&&<Inbox notify={notify}/>}
      </div>
    </div>
    <div className="toasts" role="status" aria-live="polite">{toasts.map(t=><div key={t.id} className={'toast '+t.tone}>{t.message}</div>)}</div>
  </div>;
}
