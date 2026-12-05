import Link from 'next/link';
import {openRoles} from '../../../cms/jobs';
export const dynamic='force-dynamic';
export default async function Careers(){
 const roles=await openRoles();
 return <><section className="narrow"><small className="eyebrow">Careers</small><h1>Find your next role.</h1><p>Explore open assignments and read the requirements before you apply.</p></section><section className="split"><h2>Open roles</h2><div className="deskList">{roles.length?roles.map(role=><Link href={'/careers/'+role.slug} key={role.slug}>{role.title}<small>{role.location}</small></Link>):<p>There are currently no published openings.</p>}<Link href="/candidate-data">Candidate data notice →</Link></div></section></>;
}
