import {publicContent,Article} from '../../cms/content';
import {Capsule} from '../Capsule';
import {CommandDesk} from '../../../../packages/ui/CommandDesk';
import {Arrival} from '../../../../packages/motion/Arrival';
import Link from 'next/link';
import {DeskIndex} from '../../../../packages/ui/DeskIndex';
import {Estimator} from '../../../../packages/ui/Estimator';
import {SectionNotes} from '../../../../packages/ui/SectionNotes';
import {publishedClaim} from '../../cms/publishedClaim';
export const dynamic='force-dynamic';
export default async function Home(){const page=(await publicContent()).find(item=>item.section==='pages'&&item.slug==='home');const outcome=await publishedClaim('merchant-throughput');return <><section className="hero"><div className="hero-grid">
<Capsule type="payments"/><div className="hero-copy"><small className="eyebrow">Managed operations &amp; staffing</small>
<h1>Great service <em>is practised,</em> not promised.</h1><p>Dedicated telecalling, fintech and banking support teams, coordinated from Karan Nagar, Srinagar.</p>
<Link className="pill" href="/quote">Get a Quote →</Link><CommandDesk/></div><Capsule type="telecalling"/></div><Arrival/></section><section className="split"><div><small className="eyebrow">Service directory</small><h2>Four dedicated<br/><em>operations desks.</em></h2></div><DeskIndex/></section><section className="dark split"><div><small>Deployment protocol</small><h2>From brief<br/>to handover.</h2></div><div>{[['Define the brief','Record the queue, work location, shift and responsible person.'],['Agree the workflow','Review permitted access, exception handling and reporting with the buyer.'],['Prepare the handover','Agree what the next shift needs to see before work begins.']].map(([h,p])=><details key={h}><summary>{h}</summary><p>{p}</p></details>)}</div></section><section className="split"><h2>Daily reporting</h2><p>Use the discovery call to agree which queue movements, quality checks and unresolved decisions should appear in the daily handover.</p></section><section className="mist"><h2>Client outcomes</h2><p>{outcome??'Case studies will appear here once evidence and client permissions are in place.'}</p><Link href="/projects">Visit Projects →</Link></section><section className="split"><Estimator/><div><small>Founder and Director</small><h2>Ahmad Hassan</h2><Link href="/about">About A&H →</Link></div></section>{page&&<Article item={page}/>}<SectionNotes page="home"/><section className="dark"><h2>What work needs covering?</h2><Link className="pill" href="/contact">Prepare your brief ↗</Link></section></>}
