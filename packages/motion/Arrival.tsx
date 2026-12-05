'use client';
import {useEffect} from 'react';
export function Arrival(){
 useEffect(()=>{
  const signals=navigator as Navigator & {deviceMemory?:number;connection?:{saveData?:boolean;effectiveType?:string}};
  if(process.env.NEXT_PUBLIC_MOTION==='0'||signals.connection?.saveData||matchMedia('(prefers-reduced-motion: reduce)').matches||(signals.deviceMemory??8)<4||(signals.hardwareConcurrency??4)<4)return;
  let disposed=false;let revert:(()=>void)|undefined;
  void import('gsap').then(({gsap})=>{
   if(disposed)return;
   const media=gsap.matchMedia();
   media.add('(prefers-reduced-motion: no-preference)',()=>{
    gsap.from('.hero .capsule',{y:20,rotation:1.5,stagger:.09,duration:.8,ease:'power3.out',clearProps:'transform'});
    gsap.fromTo('.hero h1',{y:12},{y:0,duration:.48,ease:'power2.out',clearProps:'transform'});
   });revert=()=>media.revert();
  }).catch(()=>{ /* All content is visible before the optional animation loads. */ });
  return ()=>{disposed=true;revert?.()};
 },[]);
 return null;
}
