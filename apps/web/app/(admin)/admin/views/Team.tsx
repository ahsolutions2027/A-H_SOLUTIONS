'use client';
import {useCallback,useEffect,useState} from 'react';
import {staff,type Notify} from '../api';
import {Icon} from '../Icon';
import {Confirm,Empty,Modal,PageHead} from '../ui';

type Member={uid:string;email:string;role:'admin'|'editor'|'hr'|null;disabled:boolean;lastLoginAt:string|null;createdAt:string|null};
const when=(iso:string|null)=>iso?new Date(iso).toLocaleDateString('en-IN',{dateStyle:'medium'}):'Never';

export function Team({notify}:{notify:Notify}){
  const [list,setList]=useState<Member[]|null>(null),[you,setYou]=useState('');
  const [adding,setAdding]=useState(false),[busy,setBusy]=useState(false);
  const [removing,setRemoving]=useState<Member|null>(null);
  const load=useCallback(()=>{staff<{staff:Member[];you:string}>({action:'staffList'}).then(r=>{setList(r.staff);setYou(r.you)}).catch(()=>{setList([]);notify('Unable to load the team.','error')})},[notify]);
  useEffect(load,[load]);
  async function invite(e:React.FormEvent<HTMLFormElement>){
    e.preventDefault();const d=new FormData(e.currentTarget);setBusy(true);
    try{
      const r=await staff<{created:boolean;emailed:boolean}>({action:'staffInvite',email:String(d.get('email')),role:String(d.get('role'))});
      notify(r.created?(r.emailed?'Account created. A link to choose a password was emailed.':'Account created. Use "Forgot your password?" on the sign-in page to set a password.'):'Access updated. They must sign out and back in.');
      setAdding(false);load();
    }catch(err){notify(err instanceof Error?err.message:'Unable to add this person.','error')}finally{setBusy(false)}
  }
  async function setRole(m:Member,role:'admin'|'editor'|'hr'|'none'){
    setBusy(true);
    try{await staff({action:'staffSetRole',uid:m.uid,role});notify(role==='none'?'Access removed.':'Role updated. They must sign out and back in.');setRemoving(null);load()}
    catch(err){notify(err instanceof Error?err.message:'Unable to change this role.','error')}finally{setBusy(false)}
  }
  return <>
    <PageHead title="Team access" text="Who can sign in to this studio. Administrators manage everything. Editors change website content. HR sees only the applications: calling status, notes, résumés and the Excel download."><button className="btn gold lg" onClick={()=>setAdding(true)}><Icon name="plus"/>Add person</button></PageHead>
    <div className="panel">
      {list===null?<div className="panel-pad stack">{[1,2,3].map(i=><div key={i} className="skeleton" style={{height:52}}/>)}</div>:list.length===0?<Empty title="No staff yet" text="Add the first person above."/>:
      <div className="table-wrap"><table className="table"><thead><tr><th>Person</th><th>Role</th><th className="hide-sm">Last sign-in</th><th style={{width:130}}/></tr></thead><tbody>
        {list.map(m=><tr key={m.uid}>
          <td><div className="cell-title"><b>{m.email||m.uid}{m.uid===you?' (you)':''}</b><span>Added {when(m.createdAt)}</span></div></td>
          <td>{m.uid===you?<span className="badge">{m.role}</span>:<select className="select" aria-label={'Role for '+m.email} style={{width:'auto'}} value={m.role??'editor'} disabled={busy} onChange={e=>void setRole(m,e.target.value as 'admin'|'editor'|'hr')}><option value="admin">Administrator</option><option value="editor">Editor</option><option value="hr">HR (applications only)</option></select>}</td>
          <td className="hide-sm">{when(m.lastLoginAt)}</td>
          <td style={{textAlign:'right'}}>{m.uid!==you&&<button className="btn sm danger" onClick={()=>setRemoving(m)}><Icon name="trash" size={15}/>Remove</button>}</td>
        </tr>)}
      </tbody></table></div>}
    </div>
    {adding&&<Modal title="Add a person" onClose={()=>setAdding(false)}>
      <form onSubmit={invite} className="stack" style={{gap:14}}>
        <div className="field"><label htmlFor="inv-email">Email</label><input id="inv-email" className="input" name="email" type="email" required autoComplete="off" placeholder="name@aandhsolutions.in"/></div>
        <div className="field"><label htmlFor="inv-role">Role</label><select id="inv-role" className="select" name="role" defaultValue="editor"><option value="editor">Editor: content, jobs, services, projects, photos</option><option value="hr">HR: applications only (view, call tracking, Excel, résumés)</option><option value="admin">Administrator: everything, including settings, inbox and team</option></select></div>
        <p className="muted">New people get an email with a link to choose their own password. You never see or set it.</p>
        <div className="row"><button className="btn gold" disabled={busy}>{busy?'Adding…':'Add person'}</button><button type="button" className="btn" onClick={()=>setAdding(false)} disabled={busy}>Cancel</button></div>
      </form>
    </Modal>}
    {removing&&<Confirm title="Remove access?" message={(removing.email||'This person')+' will be signed out and can no longer open the studio. Their account is kept, so you can add them again later.'} action="Remove access" busy={busy} onConfirm={()=>void setRole(removing,'none')} onClose={()=>setRemoving(null)}/>}
  </>;
}
