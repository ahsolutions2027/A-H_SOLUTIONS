'use client';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {useState} from 'react';
export function Header(){
  const [banner,showBanner]=useState(true);
  const [open,showMenu]=useState(false);
  const path=usePathname();
  return <>{banner&&<div className="bar">Field, remote and hub operations across India. <Link href="/contact">Talk to our team.</Link>
    <button aria-label="Dismiss announcement" onClick={()=>showBanner(false)}>×</button></div>}
    <header><Link className="brand" href="/" onClick={()=>showMenu(false)}><span aria-hidden="true">A<span>&amp;</span>H</span> A&amp;H Solutions</Link>
    <nav id="main-nav" aria-label="Main" data-open={open}>{['Services','Projects','About','Careers','Contact'].map(name=>{
      const link='/'+name.toLowerCase();
      return <Link key={name} aria-current={path.startsWith(link)?'page':undefined} href={link} onClick={()=>showMenu(false)}>{name}</Link>
    })}</nav><div className="nav-actions"><Link className="pill" href="/quote" onClick={()=>showMenu(false)}>Get a Quote</Link>
    <button className="menu" aria-controls="main-nav" aria-expanded={open} aria-label={open?'Close menu':'Open menu'} onClick={()=>showMenu(!open)}>{open?'×':'☰'}</button></div></header></>;
}
