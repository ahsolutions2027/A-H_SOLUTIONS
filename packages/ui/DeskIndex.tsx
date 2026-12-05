import Link from 'next/link';
import { desks } from '../content/desks';
export function DeskIndex(){return <div className="deskList">{desks.map((desk,i)=><Link href={'/services/'+desk.slug} key={desk.slug}><small>0{i+1}</small><span>{desk.name}</span><b aria-hidden>↗</b></Link>)}</div>}
