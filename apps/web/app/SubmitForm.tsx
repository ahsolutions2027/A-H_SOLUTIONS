'use client';
import {useRef,useState} from 'react';
import {useRouter} from 'next/navigation';
import {desks} from '../../../packages/content/desks';
import {Challenge} from './Challenge';

export function SubmitForm({kind,role}:{kind:'contact'|'quote'|'application';role?:string}){
  const application=kind==='application';
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const [challengeVersion,resetChallenge]=useState(0);
  const reference=useRef('');
  const router=useRouter();
  async function submit(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault();
    const form=new FormData(event.currentTarget);
    setBusy(true);
    setMessage('Sending…');
    try{
      const {callFirebase}=await import('../firebase-client');
      const data:Record<string,unknown>=Object.fromEntries(form);
      reference.current ||= crypto.randomUUID();
      data.key=reference.current;
      data.challenge=form.get('cf-turnstile-response');
      delete data['cf-turnstile-response'];
      if(application){
        const file=form.get('resume');
        if(!(file instanceof File)||!file.size||file.size>3145728)throw Error('Choose a PDF up to 3 MB.');
        data.pdf=await new Promise<string>((resolve,reject)=>{
          const reader=new FileReader();
          reader.onload=()=>resolve(String(reader.result).split(',')[1]??'');
          reader.onerror=()=>reject(Error('Unable to read this file.'));
          reader.readAsDataURL(file);
        });
        delete data.resume;
        data.role=role;
        data.consent=true;
      }else data.kind=kind;
      await callFirebase(application?'submitApplication':'submitInquiry',data);
      router.push(application?'/careers/received':'/received');
    }catch(error){
      setMessage(error instanceof Error&&error.message.startsWith('Choose a PDF')?error.message:'We could not confirm receipt. Check your details and try again.');
      resetChallenge(version=>version+1);
    }finally{setBusy(false)}
  }
  return <form onSubmit={submit}>
    <label>Your name<input name="name" autoComplete="name" required maxLength={150}/></label>
    <label>Email<input name="email" type="email" autoComplete="email" required maxLength={254}/></label>
    {application?<label>Résumé (PDF, up to 3 MB)<input name="resume" type="file" accept="application/pdf,.pdf" required/></label>:<>
      <label>Company<input name="company" autoComplete="organization" required maxLength={150}/></label>
      <label>Phone<input name="phone" type="tel" autoComplete="tel" minLength={7} maxLength={25} required/></label>
      <label>Service area<select name="service">{desks.map(d=><option key={d.slug}>{d.name}</option>)}</select></label>
      <label>Team size<input name="size" required maxLength={150}/></label>
      <label>Expected start<input name="timeline" required maxLength={150}/></label>
      <label>Requirement brief<textarea name="brief" required minLength={5} maxLength={4000}/></label></>}
    <label><span><input type="checkbox" name="consent" value="yes" required/> I agree to A&amp;H using these details for {application?'this application':'this inquiry'}. <a href={application?'/candidate-data':'/privacy'}>Read the notice</a>.</span></label>
    <Challenge key={challengeVersion} action={application?'apply':'inquiry'}/>
    <button className="pill" disabled={busy}>{application?'Send application':kind==='quote'?'Request a quote':'Send inquiry'} →</button>
    <p role="status">{message}</p>
  </form>;
}
