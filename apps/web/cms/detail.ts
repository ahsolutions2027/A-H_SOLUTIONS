import type {ProjectDoc,ServiceDoc} from './catalog';
import {imageUrl} from './images';

const esc=(text:string)=>text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const attr=(text:string)=>esc(text).replace(/"/g,'&quot;');
const cloud=()=>process.env.CLOUDINARY_CLOUD_NAME||undefined;
const serviceLabel:Record<string,string>={fintech:'FinTech',voice:'BPO',bfsi:'BFSI',government:'Government'};

const stages=[
  ['Stage 01 · Days 01–03','Discovery & SOP Blueprint','We audit your call scripts, KYC rejection codes, and escalation trees—compiling a versioned SOP playbook signed off by your operations lead.','Signed SLA & Matrix','Ahmad Hassan · Founder'],
  ['Stage 02 · Days 04–08','Talent Sourcing & Screening','Candidates undergo voice clarity, domain compliance, and rapid-triage simulations in our Karan Nagar assessment lab before final roster lock.','Vetted Pod Roster','Talent Assessment Desk'],
  ['Stage 03 · Days 09–11','Calibration & Mock Audits','Shadow-floor drills run against real edge cases with dual-scoring between your QA lead and our floor supervisors.','QA Rubric Sign-off','Floor QA Lead'],
  ['Stage 04 · Days 12–14','Live Floor & Telemetry','Full production launch with hourly SLA dashboards, call-recording audits, and daily executive digest reporting.','Live SLA Dashboard','Dedicated Pod Lead']
] as const;
const models=[
  ['Model 01','Dedicated Seat Pod','10 to 50+ full-time associates working exclusively inside your tools with a dedicated Srinagar floor lead.',false],
  ['Model 02 · Most Popular','Managed SLA Outcome','Fixed per-ticket or per-verification pricing backed by contractual turnaround and quality guarantees.',true],
  ['Model 03','Build-Operate-Scale','Start with a 10-seat pilot pod and scale seamlessly to 100+ seats with zero recruitment overhead.',false]
] as const;
const layers=[
  ['Layer 01','Biometric Floor Entry','Restricted wing access in Karan Nagar with zero personal-device policy on BFSI/KYC floors.'],
  ['Layer 02','Zero-Trust VDI & VPN','Associates work strictly inside client-hosted portals with local download and USB ports disabled.'],
  ['Layer 03','Individual NDA & KYC','Background-verified staff bound by individual confidentiality agreements and statutory PF/ESIC.'],
  ['Layer 04','Encrypted Audit Logs','100% call recording and timestamped disposition logs retained for compliance reviews.']
] as const;
const faqs=[
  ['How quickly can a dedicated 10-seat pod go live?','14 calendar days from SOP sign-off, covering candidate calibration, mock audits, and live CRM integration.'],
  ['Can your team work inside our existing Salesforce or KYC tools?','Yes. Our associates operate directly inside your CRM, ticketing, or proprietary verification portals via role-based access.'],
  ['How do you handle statutory payroll and compliance?','We manage full PF, ESIC, onboarding documentation, and monthly consolidated invoicing under a single vendor MSA.']
] as const;
const check='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const num=(n:number)=>String(n).padStart(2,'0');

/** Card on the Services page. */
export function serviceCard(service:ServiceDoc,index:number){
  return `<article data-cat="${service.category}" class="svc-card card-3d rounded-3xl bg-light-surface-container-low border border-light-outline-variant p-8 flex flex-col justify-between space-y-6">
          <div class="space-y-4">
            <div class="flex items-center justify-between gap-4"><span class="font-mono text-label-sm uppercase text-light-secondary">${num(index+1)} · ${esc(service.tag)}</span></div>
            <h2 class="font-headline text-headline-md text-light-primary">${esc(service.name)}</h2>
            <p class="text-body-md text-light-on-surface-variant">${esc(service.intro)}</p>
            <ul class="space-y-2 text-body-md text-light-on-surface-variant">${service.points.map(p=>`<li>✓ ${esc(p)}</li>`).join('')}</ul>
          </div>
          <div class="pt-4 border-t border-light-outline-variant flex flex-wrap items-center gap-3" data-cta>
            <a href="/contact" class="rounded-full bg-light-primary text-light-on-primary px-5 py-2.5 text-label-lg font-bold">Get a Quote →</a>
            <a href="/services/${encodeURIComponent(service.slug)}" class="rounded-full border border-light-primary px-5 py-2.5 text-label-lg font-bold text-light-primary">Learn more →</a>
          </div>
        </article>`;
}
/** Card on the Projects page. */
export function projectCard(project:ProjectDoc){
  return `<article data-pcat="${project.category}" class="proj-card card-3d rounded-3xl bg-light-surface border border-light-outline-variant overflow-hidden flex flex-col justify-between">
            <img src="${attr(imageUrl(project.image,cloud(),900))}" alt="" class="w-full h-48 object-cover border-b border-light-outline-variant" loading="lazy">
            <div class="p-6 space-y-3 flex-1">
              <span class="font-mono text-label-sm uppercase text-light-secondary">${esc(project.tag)}</span>
              <h3 class="font-title text-title-lg font-bold text-light-primary">${esc(project.title)}</h3>
              <p class="text-body-md text-light-on-surface-variant text-pretty"><strong>Scope</strong> · ${esc(project.scope)}</p>
              <p class="text-body-md text-light-on-surface-variant"><strong>Mode</strong> · ${esc(project.mode)}</p>
              <a href="/projects/${encodeURIComponent(project.slug)}" class="inline-block font-title font-bold text-light-secondary">View project →</a>
            </div>
          </article>`;
}

const ctaBanner=(title:string,text:string)=>`<section class="py-12 px-6 max-w-7xl mx-auto">
      <div class="card-3d-dark rounded-3xl bg-light-primary text-light-on-primary p-10 lg:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div class="space-y-2 max-w-2xl">
          <span class="font-mono text-label-sm uppercase text-light-secondary-container block">Ready in 14 Days</span>
          <h2 class="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-on-primary">${title}</h2>
          <p class="text-body-lg text-light-on-primary-container">${text}</p>
        </div>
        <a href="/contact" class="shrink-0 rounded-full bg-light-secondary-container text-light-on-secondary-container px-8 py-4 text-label-lg font-bold hover:opacity-95">Get a Quote →</a>
      </div>
    </section>`;

/** Full <main> for a service. */
export function serviceMain(service:ServiceDoc,services:ServiceDoc[],projects:ProjectDoc[]){
  const index=Math.max(0,services.findIndex(s=>s.slug===service.slug));
  const others=services.filter(s=>s.slug!==service.slug).slice(0,3);
  const project=projects.find(p=>p.serviceSlug===service.slug);
  return `<main class="flex-1" data-fx-entity="service:${attr(service.slug)}">
    <section class="relative overflow-hidden bg-light-surface py-14 lg:py-20">
      <div class="absolute inset-x-0 bottom-0 top-0 bg-arch-grid pointer-events-none"></div>
      <div class="max-w-7xl mx-auto px-6 relative z-10 fx-hero">
        <div class="fx-hero-copy">
          <nav aria-label="Breadcrumb" class="fx-crumbs font-mono text-label-sm uppercase"><a href="/services">Services</a><span aria-hidden="true">/</span><span>${esc(service.tag)}</span></nav>
          <span class="font-mono text-label-sm uppercase text-light-secondary block">${num(index+1)} · ${esc(service.tag)}</span>
          <h1 class="font-display text-display-lg-mobile lg:text-headline-lg text-light-primary text-balance">${esc(service.name)}</h1>
          <p class="text-body-lg text-light-on-surface-variant">${esc(service.intro)}</p>
          <div class="flex flex-wrap gap-3 pt-2" data-cta>
            <a href="/contact" class="rounded-full bg-light-secondary-container text-light-on-secondary-container px-7 py-3.5 text-label-lg font-bold hover:opacity-95">Get a Quote →</a>
            <a href="#approach" class="rounded-full border border-light-primary px-7 py-3.5 text-label-lg font-bold text-light-primary">See how we deploy</a>
          </div>
        </div>
        <aside class="fx-glance card-3d-dark rounded-3xl bg-light-primary text-light-on-primary p-7" aria-label="At a glance">
          <span class="font-mono text-label-sm uppercase text-light-secondary-container block">At a glance</span>
          <dl class="fx-glance-list">
            <div><dt>Go-live</dt><dd>Ready in 14 days</dd></div><div><dt>Engagement</dt><dd>Three ways to deploy</dd></div>
            <div><dt>Proposal</dt><dd>Within 24 hours</dd></div><div><dt>Security</dt><dd>Four-layer clean-room protection</dd></div>
          </dl>
        </aside>
      </div>
    </section>

    <section class="py-16 px-6 max-w-7xl mx-auto space-y-8">
      <div class="max-w-2xl space-y-2"><span class="font-mono text-label-sm uppercase text-light-secondary block">Scope of work</span><h2 class="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-primary">What this desk handles</h2></div>
      <ol class="fx-points fx-points-wide">${service.points.map(p=>`<li>${esc(p)}</li>`).join('')}</ol>
    </section>

    <section id="approach" class="bg-light-surface-container-low border-y border-light-outline-variant py-16 px-6">
      <div class="max-w-7xl mx-auto fx-split">
        <div class="space-y-3"><span class="font-mono text-label-sm uppercase text-light-secondary block">Deployment Protocol</span><h2 class="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-primary">From Brief to Live Floor in 14 Days</h2><p class="text-body-lg text-light-on-surface-variant">Four stages, each with a named owner and a signed-off deliverable.</p></div>
        <ol class="fx-timeline">${stages.map(([when,title,text,deliverable,owner])=>`<li><span class="font-mono text-label-sm uppercase">${esc(when)}</span><h3 class="font-title text-title-lg font-bold text-light-primary">${esc(title)}</h3><p class="text-body-md text-light-on-surface-variant">${esc(text)}</p><p class="fx-owner"><span class="fx-chip">${esc(deliverable)}</span><span class="font-mono text-label-sm">${esc(owner)}</span></p></li>`).join('')}</ol>
      </div>
    </section>

    <section class="py-16 px-6 max-w-7xl mx-auto space-y-8">
      <div class="text-center max-w-2xl mx-auto space-y-2"><span class="font-mono text-label-sm uppercase text-light-secondary block">Engagement Models</span><h2 class="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-primary">Three Ways to Deploy</h2></div>
      <div class="grid md:grid-cols-3 gap-6" data-swipe tabindex="0" role="region" aria-label="Cards: scroll sideways for more">
        ${models.map(([label,title,text,dark])=>dark?`<div class="card-3d-dark rounded-3xl bg-light-primary text-light-on-primary p-7 space-y-3"><span class="font-mono text-label-sm text-light-secondary-container uppercase">${esc(label)}</span><h3 class="font-title text-title-lg font-bold text-light-on-primary">${esc(title)}</h3><p class="text-body-md text-light-on-primary-container">${esc(text)}</p></div>`:`<div class="card-3d rounded-3xl bg-light-surface-container-low border border-light-outline-variant p-7 space-y-3"><span class="font-mono text-label-sm text-light-secondary uppercase">${esc(label)}</span><h3 class="font-title text-title-lg font-bold text-light-primary">${esc(title)}</h3><p class="text-body-md text-light-on-surface-variant">${esc(text)}</p></div>`).join('')}
      </div>
    </section>
${project?`
    <section class="bg-light-surface-container-low border-y border-light-outline-variant py-16 px-6">
      <div class="max-w-7xl mx-auto fx-project">
        <img src="${attr(imageUrl(project.image,cloud(),1200))}" alt="" class="fx-project-img card-3d rounded-3xl object-cover border border-light-outline-variant" loading="lazy">
        <div class="space-y-4">
          <span class="font-mono text-label-sm uppercase text-light-secondary block">Recent deployment</span>
          <h2 class="font-headline text-headline-md text-light-primary">${esc(project.title)}</h2>
          <p class="text-body-md text-light-on-surface-variant"><strong>Scope</strong> · ${esc(project.scope)}</p>
          <p class="text-body-md text-light-on-surface-variant"><strong>Mode</strong> · ${esc(project.mode)}</p>
          <a href="/projects/${encodeURIComponent(project.slug)}" class="inline-block font-title font-bold text-light-secondary">View the project →</a>
        </div>
      </div>
    </section>`:''}

    <section class="py-16 px-6 max-w-7xl mx-auto space-y-8">
      <div class="text-center max-w-2xl mx-auto space-y-2"><span class="font-mono text-label-sm uppercase text-light-secondary block">Security &amp; Governance</span><h2 class="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-primary">Four-Layer Clean-Room Protection</h2></div>
      <div class="grid sm:grid-cols-2 lg:grid-cols-4 gap-5" data-swipe tabindex="0" role="region" aria-label="Cards: scroll sideways for more">
        ${layers.map(([label,title,text],i)=>`<div class="card-3d rounded-2xl bg-light-surface-container-low border border-light-outline-variant border-t-4 ${i%2?'border-t-light-secondary-container':'border-t-light-primary'} p-6 space-y-2"><span class="font-mono text-label-sm text-light-secondary font-bold">${esc(label.toUpperCase())}</span><h3 class="font-title text-title-md font-bold text-light-primary">${esc(title)}</h3><p class="text-body-md text-light-on-surface-variant">${esc(text)}</p></div>`).join('')}
      </div>
    </section>

    <section class="py-12 px-6 max-w-4xl mx-auto space-y-8">
      <div class="text-center space-y-2"><span class="font-mono text-label-sm uppercase text-light-secondary block">Procurement &amp; SLA FAQs</span><h2 class="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-primary">Common Questions from Leadership</h2></div>
      <div class="fx-faqs">${faqs.map(([q,a],i)=>`<details class="fx-faq card-3d rounded-2xl bg-light-surface-container-low border border-light-outline-variant"${i===0?' open':''}><summary class="font-title text-title-md font-bold text-light-primary"><span>${esc(q)}</span><span class="fx-faq-icon" aria-hidden="true"></span></summary><p class="text-body-md text-light-on-surface-variant">${esc(a)}</p></details>`).join('')}</div>
    </section>
${others.length?`
    <section class="py-12 px-6 max-w-7xl mx-auto space-y-8">
      <div class="max-w-2xl space-y-2"><span class="font-mono text-label-sm uppercase text-light-secondary block">More practices</span><h2 class="font-headline text-headline-md text-light-primary">Other operations desks</h2></div>
      <div class="fx-others">${others.map(o=>`<a href="/services/${encodeURIComponent(o.slug)}" class="fx-other card-3d rounded-2xl bg-light-surface-container-low border border-light-outline-variant p-6"><span class="font-mono text-label-sm uppercase text-light-secondary">${num(services.findIndex(s=>s.slug===o.slug)+1)} · ${esc(o.tag)}</span><span class="font-title text-title-md font-bold text-light-primary">${esc(o.name)}</span><span class="fx-more font-title font-bold text-light-secondary">Explore →</span></a>`).join('')}</div>
    </section>`:''}

    ${ctaBanner('Get a Custom SLA &amp; Seat Proposal','Receive seat pricing, SOP timelines, and candidate voice samples within 24 hours.')}
  </main>`;
}

/** Full <main> for a project. */
export function projectMain(project:ProjectDoc,projects:ProjectDoc[],services:ServiceDoc[]){
  const service=services.find(s=>s.slug===project.serviceSlug);
  const others=projects.filter(p=>p.slug!==project.slug).slice(0,3);
  const timeline=project.ramp.length?project.ramp.map(r=>[r.when,r.title,r.text]):stages.map(([w,t,x])=>[w.replace(/^Stage \d+ · /,''),t,x]);
  const hasRamp=project.ramp.length>0;
  return `<main class="flex-1" data-fx-entity="project:${attr(project.slug)}">
    <section class="relative overflow-hidden bg-light-surface py-14 lg:py-20">
      <div class="absolute inset-x-0 bottom-0 top-0 bg-arch-grid pointer-events-none"></div>
      <div class="max-w-7xl mx-auto px-6 relative z-10 fx-hero">
        <div class="fx-hero-copy">
          <nav aria-label="Breadcrumb" class="fx-crumbs font-mono text-label-sm uppercase"><a href="/projects">Projects</a><span aria-hidden="true">/</span><span>${esc(project.tag)}</span></nav>
          <span class="rounded-full bg-light-secondary-container text-light-on-secondary-container font-mono text-label-sm px-3.5 py-1 font-bold inline-block fx-pill" data-fit>${esc((project.featured?'FEATURED CASE · ':'')+project.tag.toUpperCase())}</span>
          <h1 class="font-display text-display-lg-mobile lg:text-headline-lg text-light-primary text-balance">${esc(project.title)}</h1>
          <p class="text-body-lg text-light-on-surface-variant">${esc(project.summary)}</p>
          <div class="flex flex-wrap gap-3 pt-2" data-cta>
            <a href="/contact" class="rounded-full bg-light-secondary-container text-light-on-secondary-container px-7 py-3.5 text-label-lg font-bold hover:opacity-95">Start a similar project →</a>
            ${service?`<a href="/services/${encodeURIComponent(service.slug)}" class="rounded-full border border-light-primary px-7 py-3.5 text-label-lg font-bold text-light-primary">View the practice</a>`:''}
          </div>
        </div>
        <figure class="fx-hero-figure"><img src="${attr(imageUrl(project.image,cloud(),1200))}" alt="" class="card-3d rounded-3xl object-cover border border-light-outline-variant" width="900" height="600"></figure>
      </div>
    </section>

    <section class="py-14 px-6 max-w-7xl mx-auto fx-brief">
      <div class="space-y-3"><span class="font-mono text-label-sm uppercase text-light-secondary block">Project brief</span><h2 class="font-headline text-headline-md text-light-primary">At a glance</h2></div>
      <dl class="fx-spec">
        <div><dt>Sector</dt><dd>${esc(project.tag)}</dd></div><div><dt>Scope</dt><dd>${esc(project.scope)}</dd></div><div><dt>Delivery mode</dt><dd>${esc(project.mode)}</dd></div>
        ${service?`<div><dt>Practice</dt><dd><a href="/services/${encodeURIComponent(service.slug)}">${esc(service.name)} →</a></dd></div>`:''}
      </dl>
    </section>
${project.facts.length?`
    <section class="fx-figures-wrap px-6"><div class="max-w-7xl mx-auto fx-figures" style="grid-template-columns:repeat(${project.facts.length},minmax(0,1fr))">${project.facts.map(f=>`<div><b>${esc(f.value)}</b><span class="font-mono text-label-sm uppercase">${esc(f.label)}</span></div>`).join('')}</div></section>`:''}
${project.telemetry.length?`
    <section class="py-16 px-6 max-w-7xl mx-auto space-y-8">
      <div class="max-w-2xl space-y-2"><span class="font-mono text-label-sm uppercase text-light-secondary block">Audited Telemetry</span><h2 class="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-primary">Before vs. Day-30 A&amp;H Pod</h2></div>
      <div class="fx-results">${project.telemetry.map(t=>`<div><span class="font-mono text-label-sm uppercase text-light-secondary">${esc(t.label)}</span><b>${esc(t.value)}</b><p class="text-body-md text-light-on-surface-variant">${esc(t.text)}</p></div>`).join('')}</div>
    </section>`:''}

    <section class="bg-light-surface-container-low border-y border-light-outline-variant py-16 px-6">
      <div class="max-w-7xl mx-auto fx-split">
        <div class="space-y-3"><span class="font-mono text-label-sm uppercase text-light-secondary block">${hasRamp?'Deployment Anatomy':'Deployment Protocol'}</span><h2 class="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-primary">${hasRamp?'How the deployment scaled':'How a deployment like this runs'}</h2><p class="text-body-lg text-light-on-surface-variant">${hasRamp?'From first audit to steady state, every week had a signed-off checkpoint.':'Every pod follows the same four-stage protocol, from brief to live floor in 14 days.'}</p></div>
        <ol class="fx-timeline">${timeline.map(([when,title,text])=>`<li><span class="font-mono text-label-sm uppercase">${esc(String(when))}</span><h3 class="font-title text-title-lg font-bold text-light-primary">${esc(String(title))}</h3><p class="text-body-md text-light-on-surface-variant">${esc(String(text))}</p></li>`).join('')}</ol>
      </div>
    </section>

    <section class="py-16 px-6 max-w-7xl mx-auto fx-split">
      <div class="space-y-3"><span class="font-mono text-label-sm uppercase text-light-secondary block">Verification Standard</span><h2 class="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-primary">How We Sustain 99.4% Audit Accuracy</h2><p class="text-body-lg text-light-on-surface-variant">Every pod operates with an independent Floor QA Desk that reports directly to client compliance leads—never hiding exceptions.</p></div>
      <ol class="fx-timeline fx-plain">
        <li><span class="font-mono text-label-sm uppercase">01 · Blind dual-scoring</span><h3 class="font-title text-title-lg font-bold text-light-primary">25% Random Sample</h3><p class="text-body-md text-light-on-surface-variant">One in four completed tickets or calls is re-verified independently by a Floor QA Supervisor.</p></li>
        <li><span class="font-mono text-label-sm uppercase">02 · Same-shift coaching</span><h3 class="font-title text-title-lg font-bold text-light-primary">Zero-Drift Feedback</h3><p class="text-body-md text-light-on-surface-variant">Error patterns trigger immediate 15-minute floor huddles before the next shift block begins.</p></li>
      </ol>
    </section>
${others.length?`
    <section class="py-12 px-6 max-w-7xl mx-auto space-y-8">
      <div class="max-w-2xl space-y-2"><span class="font-mono text-label-sm uppercase text-light-secondary block">More work</span><h2 class="font-headline text-headline-md text-light-primary">Other deployments</h2></div>
      <div class="fx-others">${others.map(o=>`<a href="/projects/${encodeURIComponent(o.slug)}" class="fx-other card-3d rounded-2xl bg-light-surface-container-low border border-light-outline-variant p-6"><span class="font-mono text-label-sm uppercase text-light-secondary">${esc(o.tag)}</span><span class="font-title text-title-md font-bold text-light-primary">${esc(o.title)}</span><span class="fx-more font-title font-bold text-light-secondary">View project →</span></a>`).join('')}</div>
    </section>`:''}

    ${ctaBanner('Launch Your Own Verified Pod','Request a tailored SLA benchmark and pilot timeline for your operations team.')}
  </main>`;
}
export {serviceLabel};
