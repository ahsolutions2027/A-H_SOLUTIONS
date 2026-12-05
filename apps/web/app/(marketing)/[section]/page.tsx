import {publicContent,Article} from '../../../cms/content';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {DeskIndex} from '../../../../../packages/ui/DeskIndex';
import {Inquiry} from '../../Inquiry';
const pages:Record<string,[string,string]>={
quote:['Request a custom pod proposal','Share the workflow, shift requirements and decisions your team needs covered.'],
services:['Four specialized operations desks','Choose a desk to see the work, its boundaries and the handover to discuss.'],
projects:['Projects','Explore active field, voice, banking and government deployments across India.'],
about:['Built for Pan-India Execution & Rapid Scale','Founded in 2026, A&H Solutions works in staffing, recruitment and business processes. Ahmad Hassan is Founder and Director.'],
careers:['Find your next role.','There are no published openings at present. Applications will open alongside individual role descriptions.'],
contact:['Contact our Srinagar office','Tell us what work needs covering, where the team will work and when it needs to start.'],
legal:['Legal & site directory','Find the candidate-data notice, privacy information and terms below.'],
privacy:['Privacy notice','The Contact page lets you prepare an email inquiry, and the Careers page lists application contacts. The production privacy notice is awaiting legal review.'],
terms:['Terms of use','Service scope, pricing and delivery dates require a separately agreed brief. Terms are awaiting legal review.'],
'candidate-data':['Candidate data','For the roles listed on Careers, send your application to careers@aandhsolutions.in. The consent wording, retention period and request contact are awaiting legal review.']};
import {SectionNotes} from '../../../../../packages/ui/SectionNotes';
type Props={params:Promise<{section:string}>,searchParams:Promise<{error?:string}>};
export async function generateMetadata({params}:Props){return {title:pages[(await params).section]?.[0]??'Page unavailable'}}
export default async function Page(props:Props){const params=await props.params, searchParams=await props.searchParams;const data=Object.hasOwn(pages,params.section)?pages[params.section]:undefined;const s=params.section;const entries=await publicContent();const page=entries.find(item=>item.section==='pages'&&item.slug===s);
if(!data){if(page)return <><section className="narrow"><h1>{page.title}</h1></section><Article item={page}/></>;notFound()}
const listing=entries.filter(item=>item.section===s);return <><section className="narrow"><small className="eyebrow">A&H Solutions / {s}</small><h1>{data[0]}</h1><p>{data[1]}</p></section>
{s==='services'&&<><section className="split"><h2>Find a desk</h2><DeskIndex/></section><section className="mist"><h2>Operating model</h2><p>Business operations and project management begin with a named decision owner. Discuss dedicated staffing, a managed workflow or a staged rollout during discovery.</p><Link href="/contact">Discuss your workflow →</Link></section></>}
{s==='projects'&&<section className="split"><h2>Inside a project brief</h2><div><p>Sector, queue, team responsibilities and measurement criteria belong together. Explore the blank case-study format.</p><Link href="/projects/project-brief">View the format →</Link></div></section>}
{s==='about'&&<section className="split"><h2>Standards of conduct</h2><p>Professionalism, accountability, operational efficiency and long-term business relationships are A&H’s stated values.</p></section>}
{s==='careers'&&<section className="split"><h2>Before you apply</h2><div><p>Look for a named role, work location and application requirements. Ask the team to verify any recruitment communication you receive.</p><Link href="/candidate-data">Candidate data notice →</Link></div></section>}
{(s==='contact'||s==='quote')&&<section className="split"><div><h2>Client inquiry</h2><p>Karan Nagar, Srinagar<br/>Jammu & Kashmir 190001, India</p><a href="https://www.google.com/maps/search/?api=1&query=Karan+Nagar+Srinagar">View the neighbourhood ↗</a><p>Looking for work? <Link href="/careers">Visit Careers →</Link></p></div><div>{searchParams.error&&<p role="alert">The inquiry could not be accepted. Review your details or call the office.</p>}<Inquiry kind={s==='quote'?'quote':'contact'}/></div></section>}
{s==='legal'&&<section className="deskList"><Link href="/">Home</Link>{Object.entries(pages).filter(([k])=>k!=='legal').map(([k,v])=><Link href={'/'+k} key={k}>{v[0]}</Link>)}</section>}{page&&<Article item={page}/>}
{listing.length>0&&<section className="deskList"><h2>Published {s}</h2>{listing.map(item=><Link key={item.slug} href={'/'+s+'/'+item.slug}>{item.title}</Link>)}</section>}
{s==='about'&&entries.filter(item=>item.section==='team').map(item=><Article key={item.slug} item={item}/>)}<SectionNotes page={s}/></>}
