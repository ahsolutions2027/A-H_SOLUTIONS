'use client';
import * as Tabs from '@radix-ui/react-tabs';
import Link from 'next/link';
import styles from './CommandDesk.module.css';

const paths=[
 {id:'hire',label:'For employers',title:'Plan the assignment.',detail:'Set the role, the shift and the handover.',link:'/contact',action:'Prepare a brief'},
 {id:'apply',label:'For candidates',title:'Choose your next role.',detail:'Review openings and the requirements for each assignment.',link:'/careers',action:'Browse openings'}
] as const;
export function CommandDesk(){
 return <aside className={styles.panel} aria-label="Audience guide">
   <div className={styles.title}><strong>A&amp;H Command</strong><span>Karan Nagar Hub</span></div>
   <Tabs.Root defaultValue="hire" className={styles.sheet}>
     <Tabs.List className={styles.tabs} aria-label="Choose your path">{paths.map(path=><Tabs.Trigger key={path.id} value={path.id}>{path.label}</Tabs.Trigger>)}</Tabs.List>
     {paths.map(path=><Tabs.Content key={path.id} value={path.id} className={styles.content}><h2>{path.title}</h2><p>{path.detail}</p><Link className="lineLink" href={path.link}>{path.action} ↗</Link></Tabs.Content>)}
   </Tabs.Root>
 </aside>;
}
