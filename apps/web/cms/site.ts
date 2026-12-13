import {siteTemplates,siteDefaults,assetVersion} from './generated/site-templates.generated';
import {applyBanner,applySettings,normalizeEmailDomain,settingDefaults,socialRow,type Settings} from './settings';
import {imageUrl} from './images';
import type {PublicHomepageResult} from './homepageResult';
import {projectCard,projectMain,serviceCard,serviceMain} from './detail';
import type {ProjectDoc,ServiceDoc} from './catalog';

/** Public URL path -> template id. The templates are the designed pages with every text and photo turned into an editable slot. */
export const sitePages:Record<string,string>={'/':'home','/services':'services','/projects':'projects','/about':'about','/careers':'careers','/contact':'contact','/legal':'legal'};

export type SiteRole={slug:string;title:string;location:string;summary:string;responsibilities:string;requirements:string;closesAt:string;category?:string|undefined;badge?:string|undefined;updatedAt?:string|undefined};
/** Everything a render needs: saved text/photo edits, company settings, the catalog and whether this is the editor preview. */
export type Ctx={overrides:Record<string,string>;settings:Settings;homepageResult?:PublicHomepageResult|null;edit:boolean;services:ServiceDoc[];projects:ProjectDoc[]};

const escapeText=(value:string)=>value.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const escapeAttr=(value:string)=>escapeText(value).replace(/"/g,'&quot;');

const scripts=['gsap.min.js','ScrollTrigger.min.js','SplitText.min.js','lenis.min.js'].map(name=>`<script src="/fx/vendor/${name}?v=${assetVersion}" defer></script>`).join('')+`<script src="/fx/motion.js?v=${assetVersion}" defer></script>`;
const styles=`<link rel="icon" type="image/png" sizes="32x32" href="/brand/favicon-32.png"><link rel="apple-touch-icon" href="/brand/apple-touch-icon.png"><link rel="stylesheet" href="/fx/motion.css?v=${assetVersion}"><meta name="theme-color" content="#0E2235">`;

function fill(html:string,ctx:Ctx){
  const cloud=process.env.CLOUDINARY_CLOUD_NAME||undefined;
  const custom=(key:string)=>{const value=ctx.overrides[key];return typeof value==='string'&&value.trim()?value.trim():undefined};
  // The page title is plain text: never wrap it in editor markup.
  const withTitle=html.replace(/<title>([\s\S]*?)<\/title>/,(_m,inner:string)=>'<title>'+inner.replace(/\{\{cms:([a-z0-9-]+)\}\}/g,(_,key:string)=>{const v=custom(key);return v?escapeText(v):siteDefaults[key]??''})+'</title>');
  return withTitle.replace(/\{\{cms([ai])?:([a-z0-9-]+)\}\}/g,(_,kind:string|undefined,key:string)=>{
    const value=custom(key);
    if(kind==='i'){
      const url=value?imageUrl(value,cloud,1400):'';
      const src=url?escapeAttr(url):siteDefaults[key]??'';
      return ctx.edit?src+'" data-fx-i="'+key:src;
    }
    if(kind==='a')return value?escapeAttr(value):siteDefaults[key]??'';
    const text=value?escapeText(value):siteDefaults[key]??'';
    return ctx.edit?`<span data-fx-k="${key}">${text}</span>`:text;
  });
}
const origin=()=>(process.env.PUBLIC_ORIGIN??'').replace(/\/+$/,'');
const attr=(value:string)=>value.replace(/"/g,'&quot;');
/** Canonical URL, social previews and (on the homepage) organisation data, so search and chat apps show the page properly. */
function seoTags(html:string,path:string,settings:Settings){
  const base=origin();
  if(!base)return '';
  const title=attr(/<title>([\s\S]*?)<\/title>/.exec(html)?.[1]?.trim()??'A&amp;H Solutions');
  const description=/<meta name="description" content="([^"]*)"/.exec(html)?.[1]??'';
  const url=base+path;
  const tags=[`<link rel="canonical" href="${attr(url)}">`,`<meta property="og:type" content="website">`,`<meta property="og:site_name" content="A&amp;H Solutions">`,
    `<meta property="og:title" content="${title}">`,`<meta property="og:description" content="${description}">`,`<meta property="og:url" content="${attr(url)}">`,
    `<meta property="og:image" content="${base}/brand/og-image.png">`,`<meta property="og:locale" content="en_IN">`,`<meta name="twitter:card" content="summary_large_image">`];
  if(path==='/'){
    const data={'@context':'https://schema.org','@type':'Organization',name:'A&H Solutions',url:base,logo:base+'/brand/icon-512.png',email:settings.email,telephone:settings.phoneTel,
      address:{'@type':'PostalAddress',streetAddress:'Karan Nagar',addressLocality:'Srinagar',addressRegion:'Jammu & Kashmir',postalCode:'190001',addressCountry:'IN'}};
    tags.push(`<script type="application/ld+json">${JSON.stringify(data).replace(/</g,'\\u003c')}</script>`);
  }
  return tags.join('');
}
function dress(html:string,path:string,ctx:Ctx,extra:{head?:string;scripts?:string}={}){
  const plain=html.replace(/<script src="\/homepage\/motion\.js" defer><\/script>/,'');
  if(ctx.edit){
    return plain.replace('</head>',styles+`<meta name="robots" content="noindex,nofollow"><link rel="stylesheet" href="/fx/editor.css?v=${assetVersion}"></head>`)
      .replace('</body>',`<script src="/fx/editor.js?v=${assetVersion}"></script></body>`);
  }
  // Only the logo and the first photo are needed straight away; the rest load as the visitor scrolls (saves bandwidth on phones).
  let seen=0;
  const lazy=plain.replace(/<img\b([^>]*?)(\/?)>/g,(tag,attrs:string,close:string)=>++seen<=2||/\bloading=/.test(attrs)?tag:`<img${attrs} loading="lazy" decoding="async"${close}>`);
  // Optional Cloudflare Web Analytics (free, no cookies). Set CF_ANALYTICS_TOKEN to switch it on.
  const token=(process.env.CF_ANALYTICS_TOKEN??'').trim();
  const analytics=/^[a-f0-9]{32}$/i.test(token)?`<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token":"${token}"}'></script>`:'';
  return lazy.replace('</head>',styles+seoTags(html,path,ctx.settings)+(extra.head??'')+'</head>').replace('</body>',scripts+(extra.scripts??'')+analytics+'</body>');
}
/** Company settings, the social row and the final page furniture. */
function finish(html:string,ctx:Ctx,path:string,extra:{head?:string;scripts?:string}={}){
  let out=applyBanner(applySettings(html,ctx.settings),ctx.settings.banner);
  const row=socialRow(ctx.settings);
  if(row)out=out.replace(/<footer\b[\s\S]*?<\/footer>/,footer=>
    footer.replace(/<div class="md:col-span-2 space-y-3">[\s\S]*?<\/p>/,brand=>brand+row));
  const branded=normalizeEmailDomain(out).replace(/\bA and H Solutions\b/gi,'A&amp;H Solutions');
  return dress(branded,path,ctx,extra);
}
function roleCard(role:SiteRole){
  const detail=escapeText(role.location)+' · '+escapeText(role.summary.length>130?role.summary.slice(0,127).trimEnd()+'…':role.summary);
  return `<div data-rcat="${role.category==='qa'?'qa':'ops'}" class="role-card card-3d rounded-3xl bg-light-surface-container-low border border-light-outline-variant p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div class="space-y-1">
            <span class="font-mono text-label-sm uppercase text-light-secondary">${escapeText(role.badge||'OPEN ROLE')}</span>
            <h3 class="font-title text-title-lg font-bold text-light-primary">${escapeText(role.title)}</h3>
            <p class="text-body-md text-light-on-surface-variant">${detail}</p>
          </div>
          <a href="/careers/${encodeURIComponent(role.slug)}" class="shrink-0 rounded-full bg-light-secondary-container text-light-on-secondary-container px-6 py-3 text-label-lg font-bold hover:opacity-95 text-center">View &amp; Apply →</a>
        </div>`;
}
function rolesBlock(roles:SiteRole[]){
  if(!roles.length)return `<div class="card-3d rounded-3xl bg-light-surface-container-low border border-light-outline-variant p-6 space-y-2">
          <h3 class="font-title text-title-lg font-bold text-light-primary">No openings right now</h3>
          <p class="text-body-md text-light-on-surface-variant">New roles are published here first. You can also send your résumé to <a class="underline" href="mailto:${settingDefaults.careersEmail}">${settingDefaults.careersEmail}</a>.</p>
        </div>`;
  return roles.map(roleCard).join('\n        ');
}

function homepageResultCard(entry:PublicHomepageResult|null|undefined){
  if(!entry)return '';
  const url=imageUrl(entry.image,process.env.CLOUDINARY_CLOUD_NAME,900);
  if(!url)return '';
  const date=new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(entry.measuredOn));
  return `<article class="homepage-result" aria-labelledby="homepage-result-heading">
    <div class="homepage-result-copy">
      <p class="homepage-result-meta"><span>Case study</span><time datetime="${escapeAttr(entry.measuredOn)}">${date}</time></p>
      <h2 id="homepage-result-heading">${escapeText(entry.result)}</h2>
      <p class="homepage-result-context">${escapeText(entry.context)}</p>
    </div>
    <figure>
      <img src="${escapeAttr(url)}" alt="${escapeAttr(entry.photoAlt)}" width="900" height="560" loading="lazy" decoding="async">
      <figcaption>${escapeText(entry.photoCaption)}</figcaption>
    </figure>
  </article>`;
}

export function renderSitePage(page:string,ctx:Ctx,roles:SiteRole[]|null){
  const template=siteTemplates[page];
  if(!template)return null;
  let html=fill(template,ctx);
  if(page==='home'){
    html=html.replace('<!-- homepage-result -->',()=>homepageResultCard(ctx.homepageResult));
    // The 4K source is reserved for high pixel densities. Studio replacements keep their own source.
    html=html.replace(/(<img data-hero-photo(?: data-hero-alternate)? src="\/homepage\/photo-hero-([a-z-]+)\.webp")/g,
      (tag:string,_source:string,name:string)=>tag+' srcset="/homepage/photo-hero-'+name+'.webp 900w, /homepage/hero-'+name+'-4k.webp 2160w" sizes="(max-width: 1023px) 48vw, 300px"');
  }
  if(page==='careers'&&roles){
    html=html.replace(/(<div class="space-y-4" data-cms-roles>)[\s\S]*?(<\/div>\s*<\/section>)/,(_m,open:string,close:string)=>open+'\n        '+rolesBlock(roles)+'\n      '+close);
  }
  if(page==='services'){
    html=html.replace(/(<div class="grid md:grid-cols-2 gap-8" id="svc-grid" data-cms-skip>)[\s\S]*?(<\/div>\s*<\/section>)/,(_m,open:string,close:string)=>open+'\n        '+ctx.services.map((s,i)=>serviceCard(s,i)).join('\n\n        ')+'\n      '+close);
  }
  if(page==='projects'){
    html=html.replace(/(<div class="grid md:grid-cols-2 gap-6" data-cms-skip>)[\s\S]*?(<\/div>\s*<\/div>\s*<\/section>)/,(_m,open:string,close:string)=>open+'\n          '+ctx.projects.map(projectCard).join('\n\n          ')+'\n        '+close);
  }
  return finish(html,ctx,Object.entries(sitePages).find(([,id])=>id===page)?.[0]??'/');
}

function swapMain(shell:string,main:string,title:string,description:string){
  const open=shell.indexOf('<main'),close=shell.indexOf('</main>')+'</main>'.length;
  if(open<0||close<7)return null;
  return (shell.slice(0,open)+main+shell.slice(close))
    .replace(/<title>[\s\S]*?<\/title>/,`<title>${escapeText(title)} — A&amp;H Solutions</title>`)
    .replace(/(<meta name="description" content=")[^"]*(")/,`$1${escapeAttr(description.slice(0,155))}$2`);
}
export function renderServicePage(slug:string,ctx:Ctx){
  const service=ctx.services.find(s=>s.slug===slug);
  const template=siteTemplates.services;
  if(!service||!template)return null;
  const html=swapMain(fill(template,ctx),serviceMain(service,ctx.services,ctx.projects),service.name,service.intro);
  return html&&finish(html,ctx,'/services/'+encodeURIComponent(slug));
}
export function renderProjectPage(slug:string,ctx:Ctx){
  const project=ctx.projects.find(p=>p.slug===slug);
  const template=siteTemplates.projects;
  if(!project||!template)return null;
  const html=swapMain(fill(template,ctx),projectMain(project,ctx.projects,ctx.services),project.title,project.summary);
  return html&&finish(html,ctx,'/projects/'+encodeURIComponent(slug));
}

const paragraphs=(text:string)=>text.split(/\n+/).map(line=>line.trim()).filter(Boolean);
const clean=(line:string)=>line.replace(/^[-•*▸]\s*/,'');
const tick='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const dateFmt=(date:Date)=>date.toLocaleDateString('en-IN',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});

export type RolePageOptions={others:SiteRole[];applyOpen:boolean;turnstileKey?:string|undefined};

function applyBlock(role:SiteRole,options:RolePageOptions,subject:string){
  if(!options.applyOpen){
    return `<div class="fx-form-card fx-apply-closed">
      <span class="font-mono text-label-sm uppercase text-light-secondary block">Apply</span>
      <h2 class="font-headline text-headline-md text-light-primary">Send your résumé to the Srinagar hiring desk</h2>
      <p class="text-body-md text-light-on-surface-variant">Mention the role title in your email. Shortlisted candidates are called by the operations team.</p>
      <a href="mailto:${settingDefaults.careersEmail}?subject=${subject}" class="rounded-full bg-light-secondary-container text-light-on-secondary-container px-7 py-3.5 text-label-lg font-bold hover:opacity-95">Apply by Email →</a>
    </div>`;
  }
  const field=(id:string,label:string,control:string,hint='')=>`<div class="fx-field"><label for="${id}">${label}</label>${control}${hint?`<small>${hint}</small>`:''}<span class="fx-error" id="${id}-error" role="alert"></span></div>`;
  return `<div class="fx-form-card" id="fx-apply-card">
    <form id="fx-apply" class="fx-form" novalidate data-role="${escapeAttr(role.slug)}">
      <div class="fx-form-head">
        <span class="font-mono text-label-sm uppercase text-light-secondary block">Apply</span>
        <h2 class="font-headline text-headline-md text-light-primary">Apply for ${escapeText(role.title)}</h2>
        <p class="text-body-md text-light-on-surface-variant">It takes about two minutes. Our Srinagar hiring desk reads every application.</p>
      </div>
      <div class="fx-grid2">
        ${field('fx-name','Full name *','<input class="fx-input" id="fx-name" name="name" type="text" autocomplete="name" required maxlength="120" placeholder="e.g. Aaliya Mir">')}
        ${field('fx-email','Email *','<input class="fx-input" id="fx-email" name="email" type="email" autocomplete="email" required maxlength="200" placeholder="name@email.com">')}
        ${field('fx-phone','Phone / WhatsApp *','<input class="fx-input" id="fx-phone" name="phone" type="tel" autocomplete="tel" required maxlength="25" placeholder="+91 98XXX XXXXX" inputmode="tel">')}
        ${field('fx-exp','Experience','<select class="fx-input" id="fx-exp" name="experience"><option value="">Select</option><option>Fresher</option><option>Under 1 year</option><option>1–3 years</option><option>3–5 years</option><option>5+ years</option></select>')}
      </div>
      ${field('fx-message','Anything we should know? <em>(optional)</em>','<textarea class="fx-input" id="fx-message" name="message" rows="4" maxlength="1200" placeholder="Languages you speak, shift preference, a short note about your experience…"></textarea>','<span id="fx-count">0</span> / 1200')}
      <div class="fx-field">
        <label for="fx-resume">Résumé <em>(PDF, up to 600 KB, optional)</em></label>
        <div class="fx-drop" id="fx-drop">
          <input id="fx-resume" name="resume" type="file" accept="application/pdf,.pdf">
          <span class="fx-drop-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4m0 0L7 9m5-5 5 5M5 20h14"/></svg></span>
          <span class="fx-drop-text"><b id="fx-file-name">Choose a PDF</b><small id="fx-file-hint">or drag it here</small></span>
          <button type="button" class="fx-drop-clear" id="fx-file-clear" hidden aria-label="Remove file">×</button>
        </div>
        <span class="fx-error" id="fx-resume-error" role="alert"></span>
      </div>
      <div class="fx-trap" aria-hidden="true"><label>Website <input type="text" name="company_website" tabindex="-1" autocomplete="off"></label></div>
      ${options.turnstileKey?`<div class="cf-turnstile" data-sitekey="${escapeAttr(options.turnstileKey)}" data-action="apply"></div>`:''}
      <label class="fx-consent"><input type="checkbox" id="fx-consent" name="consent" required><span>I agree to A&amp;H Solutions storing these details to process my application for ${escapeText(role.title)}. Applications are deleted automatically after 30 days.</span></label>
      <span class="fx-error" id="fx-consent-error" role="alert"></span>
      <button type="submit" class="fx-submit" id="fx-submit"><span class="fx-submit-label">Submit application</span><span class="fx-spinner" aria-hidden="true"></span></button>
      <div class="fx-progress-bar" aria-hidden="true"><span></span></div>
      <p class="fx-status" id="fx-status" role="status" aria-live="polite"></p>
    </form>
    <div class="fx-success" id="fx-success" hidden tabindex="-1">
      <svg class="fx-check" viewBox="0 0 80 80" aria-hidden="true"><circle class="fx-check-ring" cx="40" cy="40" r="34" fill="none" stroke-width="4"/><path class="fx-check-mark" d="M24 41.5l11 11L57 29" fill="none" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>
      <h2 class="font-headline text-headline-md text-light-primary">Application received</h2>
      <p class="text-body-md text-light-on-surface-variant">Thank you, <b id="fx-s-name"></b>. We have your application for <b>${escapeText(role.title)}</b>. The operations team will call you if you are shortlisted.</p>
      <div class="fx-ref"><span class="font-mono text-label-sm uppercase">Reference</span><b id="fx-s-ref"></b></div>
      <div class="fx-success-actions" data-cta><a href="/careers" class="rounded-full bg-light-secondary-container text-light-on-secondary-container px-7 py-3.5 text-label-lg font-bold hover:opacity-95">See other roles</a><a href="/" class="rounded-full border border-light-primary px-7 py-3.5 text-label-lg font-bold text-light-primary">Back to homepage</a></div>
    </div>
  </div>`;
}

export function renderRolePage(role:SiteRole,ctx:Ctx,options:RolePageOptions){
  const template=siteTemplates.careers;
  if(!template)return null;
  const base=fill(template,ctx);
  const headEnd=base.indexOf('</header>');
  const footStart=base.indexOf('<footer');
  if(headEnd<0||footStart<0)return null;
  const closes=new Date(role.closesAt);
  const valid=!Number.isNaN(+closes);
  const daysLeft=valid?Math.max(0,Math.ceil((+closes-Date.now())/86400000)):0;
  const closing=valid?dateFmt(closes):'';
  const subject=encodeURIComponent('Application for '+role.title);
  const group=role.category==='qa'?'Quality & Training':'Operations';
  const others=options.others.filter(item=>item.slug!==role.slug).slice(0,3);
  const duties=paragraphs(role.responsibilities).map(clean);
  const needs=paragraphs(role.requirements).map(clean);
  const main=`
  <main class="flex-1 fx-job">
    <section class="relative overflow-hidden bg-light-surface py-12 lg:py-16">
      <div class="absolute inset-x-0 bottom-0 top-0 bg-arch-grid pointer-events-none"></div>
      <div class="max-w-7xl mx-auto px-6 relative z-10 fx-hero">
        <div class="fx-hero-copy">
          <nav aria-label="Breadcrumb" class="fx-crumbs font-mono text-label-sm uppercase"><a href="/careers">Careers</a><span aria-hidden="true">/</span><span>${escapeText(role.title)}</span></nav>
          <span class="font-mono text-label-sm uppercase text-light-secondary block">${escapeText(role.badge||'Open role')}</span>
          <h1 class="font-display text-display-lg-mobile lg:text-headline-lg text-light-primary text-balance">${escapeText(role.title)}</h1>
          <ul class="fx-meta" aria-label="Role summary">
            <li><span class="fx-dot" aria-hidden="true"></span>${daysLeft>0?'Open · '+daysLeft+(daysLeft===1?' day':' days')+' left':'Closing today'}</li>
            <li>${escapeText(role.location)}</li>
            <li>${group}</li>
          </ul>
          <div class="flex flex-wrap gap-3 pt-2" data-cta>
            <a href="#apply" class="rounded-full bg-light-secondary-container text-light-on-secondary-container px-7 py-3.5 text-label-lg font-bold hover:opacity-95" id="fx-hero-apply">Apply now →</a>
            <button type="button" class="fx-share rounded-full border border-light-primary px-7 py-3.5 text-label-lg font-bold text-light-primary" id="fx-share" data-title="${escapeAttr(role.title)}">Share this role</button>
          </div>
        </div>
        <aside class="fx-glance card-3d-dark rounded-3xl bg-light-primary text-light-on-primary p-7" aria-label="Role at a glance">
          <span class="font-mono text-label-sm uppercase text-light-secondary-container block">Role at a glance</span>
          <dl class="fx-glance-list">
            <div><dt>Location</dt><dd>${escapeText(role.location)}</dd></div>
            <div><dt>Team</dt><dd>${group}</dd></div>
            ${closing?`<div><dt>Applications close</dt><dd>${closing}</dd></div>`:''}
            <div><dt>Process</dt><dd>Hiring in about 7 days</dd></div>
          </dl>
        </aside>
      </div>
    </section>

    <section class="py-14 px-6 max-w-7xl mx-auto fx-job-body">
      <div class="fx-job-main">
        <div class="space-y-3">
          <span class="font-mono text-label-sm uppercase text-light-secondary block">The role</span>
          <h2 class="font-headline text-headline-md text-light-primary">About this role</h2>
          ${paragraphs(role.summary).map((p,i)=>`<p class="${i===0?'fx-lead':'text-body-md text-light-on-surface-variant'}">${escapeText(p)}</p>`).join('')}
        </div>
        <div class="fx-two">
          <div class="space-y-4">
            <span class="font-mono text-label-sm uppercase text-light-secondary block">Day to day</span>
            <h2 class="font-headline text-headline-md text-light-primary">What you will do</h2>
            <ol class="fx-points">${duties.map(line=>`<li>${escapeText(line)}</li>`).join('')}</ol>
          </div>
          <div class="space-y-4">
            <span class="font-mono text-label-sm uppercase text-light-secondary block">Requirements</span>
            <h2 class="font-headline text-headline-md text-light-primary">What we look for</h2>
            <ol class="fx-points">${needs.map(line=>`<li>${escapeText(line)}</li>`).join('')}</ol>
          </div>
        </div>
      </div>
      <aside class="fx-job-side" aria-label="Apply">
        <div class="card-3d rounded-3xl bg-light-surface-container-low border border-light-outline-variant p-6 space-y-4">
          <span class="font-mono text-label-sm uppercase text-light-secondary block">Ready to apply?</span>
          <h3 class="font-title text-title-lg font-bold text-light-primary">${escapeText(role.title)}</h3>
          <p class="text-body-md text-light-on-surface-variant">${escapeText(role.location)}${closing?' · closes '+closing:''}</p>
          <div data-cta><a href="#apply" class="rounded-full bg-light-secondary-container text-light-on-secondary-container px-7 py-3.5 text-label-lg font-bold hover:opacity-95">Apply now →</a></div>
        </div>
      </aside>
    </section>

    <section class="bg-light-surface-container-low border-y border-light-outline-variant py-16 px-6">
      <div class="max-w-7xl mx-auto space-y-10">
        <div class="text-center max-w-2xl mx-auto space-y-2">
          <span class="font-mono text-label-sm uppercase text-light-secondary block">Hiring Process</span>
          <h2 class="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-primary">From Application to Floor in 7 Days</h2>
        </div>
        <div class="grid md:grid-cols-3 gap-6" data-swipe tabindex="0" role="region" aria-label="Cards: scroll sideways for more">
          <div class="card-3d rounded-3xl bg-light-surface border border-light-outline-variant p-7 space-y-2"><span class="font-mono text-label-sm text-light-secondary uppercase">Stage 01 · Day 1</span><h3 class="font-title text-title-lg font-bold text-light-primary">Voice &amp; Aptitude Screen</h3><p class="text-body-md text-light-on-surface-variant">15-minute clarity, typing accuracy, and scenario-triage assessment at our Karan Nagar hub.</p></div>
          <div class="card-3d rounded-3xl bg-light-surface border border-light-outline-variant p-7 space-y-2"><span class="font-mono text-label-sm text-light-secondary uppercase">Stage 02 · Days 2–4</span><h3 class="font-title text-title-lg font-bold text-light-primary">Paid 3-Day Calibration</h3><p class="text-body-md text-light-on-surface-variant">Hands-on SOP training and mock-queue drills led by our Floor QA Supervisors.</p></div>
          <div class="card-3d-dark rounded-3xl bg-light-primary text-light-on-primary p-7 space-y-2"><span class="font-mono text-label-sm text-light-secondary-container uppercase">Stage 03 · Day 7</span><h3 class="font-title text-title-lg font-bold text-light-on-primary">Live Pod Placement</h3><p class="text-body-md text-light-on-primary-container">Full-time onboarding with PF/ESIC enrollment, NDA sign-off, and dedicated pod assignment.</p></div>
        </div>
      </div>
    </section>

    <section class="py-16 px-6 fx-narrow" id="apply">
      ${applyBlock(role,options,subject)}
    </section>

    ${others.length?`<section class="pb-16 px-6 max-w-7xl mx-auto space-y-6">
      <div class="space-y-2"><span class="font-mono text-label-sm uppercase text-light-secondary block">Keep exploring</span><h2 class="font-headline text-headline-md text-light-primary">Other open roles</h2></div>
      <div class="fx-others">${others.map(item=>`<a href="/careers/${encodeURIComponent(item.slug)}" class="fx-other card-3d rounded-2xl bg-light-surface-container-low border border-light-outline-variant p-6"><span class="font-mono text-label-sm uppercase text-light-secondary">${escapeText(item.badge||'Open role')}</span><span class="font-title text-title-md font-bold text-light-primary">${escapeText(item.title)}</span><span class="text-body-md text-light-on-surface-variant">${escapeText(item.location)}</span><span class="fx-more font-title font-bold text-light-secondary">View role →</span></a>`).join('')}</div>
    </section>`:''}
  </main>
  <div class="fx-sticky-apply" id="fx-sticky" aria-hidden="true"><span><b>${escapeText(role.title)}</b>${closing?'<small>Closes '+closing+'</small>':''}</span><a href="#apply" class="rounded-full bg-light-secondary-container text-light-on-secondary-container px-6 py-3 text-label-lg font-bold" tabindex="-1">Apply now</a></div>
  `;
  let html=base.slice(0,headEnd+9)+main+base.slice(footStart);
  const description=escapeAttr(role.summary.replace(/\s+/g,' ').slice(0,155));
  html=html.replace(/<title>[\s\S]*?<\/title>/,`<title>${escapeText(role.title)} · Careers · A&amp;H Solutions</title>`)
    .replace(/(<meta name="description" content=")[^"]*(")/,`$1${description}$2`);
  const site=origin();
  const posting=site&&valid?`<script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@type':'JobPosting',title:role.title,description:paragraphs(role.summary).join(' ')+' Responsibilities: '+duties.join('; ')+'. Requirements: '+needs.join('; ')+'.',
    datePosted:(role.updatedAt?new Date(role.updatedAt):new Date()).toISOString().slice(0,10),validThrough:closes.toISOString(),employmentType:'FULL_TIME',
    hiringOrganization:{'@type':'Organization',name:'A&H Solutions',sameAs:site,logo:site+'/brand/icon-512.png'},
    jobLocation:{'@type':'Place',address:{'@type':'PostalAddress',addressLocality:'Srinagar',addressRegion:'Jammu & Kashmir',postalCode:'190001',addressCountry:'IN'}},
    url:site+'/careers/'+encodeURIComponent(role.slug)}).replace(/</g,'\\u003c')}</script>`:'';
  const extraScripts=`<script src="/fx/apply.js?v=${assetVersion}" defer></script>`+(options.applyOpen&&options.turnstileKey?'<script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>':'');
  return finish(html,ctx,'/careers/'+encodeURIComponent(role.slug),{head:posting,scripts:extraScripts});
}
