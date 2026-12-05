import {publicContent,Article} from '../../../../cms/content';
export const dynamic='force-dynamic';
import {notFound} from 'next/navigation';
import Link from 'next/link';
import {desks} from '../../../../../../packages/content/desks';
type Props={params:Promise<{section:string,slug:string}>};
export function generateStaticParams(){return [...desks.map(d=>({section:'services',slug:d.slug})),{section:'projects',slug:'project-brief'}]}
export default async function Detail(props:Props){const params=await props.params;const item=(await publicContent()).find(item=>item.section===params.section&&item.slug===params.slug);
if(item&&['services','projects'].includes(params.section))return <><section className="narrow"><small className="eyebrow">{params.section}</small><h1>{item.title}</h1></section><Article item={item}/></>;
if(params.section==='projects'&&params.slug==='project-brief')return <section><small className="eyebrow">Projects / Case-study format</small><h1>Project brief</h1><p>This is a blank editorial format. No client engagement is represented.</p>{['Sector and problem','Team responsibilities','Baseline and measurement','Approved outcome'].map(x=><details key={x}><summary>{x}</summary><p>Awaiting a documented engagement and publication permission.</p></details>)}</section>;
const d=desks.find(d=>d.slug===params.slug);if(params.section!=='services'||!d)notFound();return <><section><small className="eyebrow">Services / {d.title}</small><h1>{d.name}</h1><p>{d.intro}</p></section><section className="split"><div><h2>Scope the work</h2><p>{d.scope}</p></div><div><h3>Proposed handover</h3><p>{d.handover}</p><Link className="pill" href="/contact">Discuss this desk ↗</Link></div></section></>}
