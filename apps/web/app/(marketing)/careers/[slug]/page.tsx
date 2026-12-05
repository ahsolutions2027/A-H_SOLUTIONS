import {notFound} from 'next/navigation';
import {openRoles} from '../../../../cms/jobs';
import {Apply} from './Apply';
export const dynamic='force-dynamic';
export default async function Role({params}:{params:Promise<{slug:string}>}){
 const [role]=await openRoles((await params).slug);
 if(!role)notFound();
 return <><section className="narrow"><small className="eyebrow">{role.location}</small><h1>{role.title}</h1><p>{role.summary}</p></section><section className="split"><div><h2>The work</h2><p>{role.responsibilities}</p></div><div><h2>Requirements</h2><p>{role.requirements}</p><p>Contact the office on <a href="tel:9103547706">9103547706</a> about this opening.</p></div></section>{process.env.APPLICATIONS_ENABLED==='1'&&<section className="split"><h2>Apply for this role</h2><Apply role={role.slug}/></section>}</>;
}
