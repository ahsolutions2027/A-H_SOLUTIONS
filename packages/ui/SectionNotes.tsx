import {sectionNotes} from '../content/sections';
export function SectionNotes({page}:{page:string}){const rows=sectionNotes[page];if(!rows)return null;return <section className="split"><h2>{page==='careers'?'Applicant guide':'Desk notes'}</h2><div>{rows.map(([title,body])=><details key={title}><summary>{title}</summary><p>{body}</p></details>)}</div></section>}
