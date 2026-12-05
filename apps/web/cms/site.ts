import {siteTemplates,siteDefaults,assetVersion} from './generated/site-templates.generated';

/** Public URL path -> template id. The templates are the designed pages with every text turned into an editable slot. */
export const sitePages:Record<string,string>={'/':'home','/services':'services','/projects':'projects','/about':'about','/careers':'careers','/contact':'contact','/legal':'legal'};

export type SiteRole={slug:string;title:string;location:string;summary:string;responsibilities:string;requirements:string;closesAt:string;category?:string|undefined;badge?:string|undefined};

const escapeText=(value:string)=>value.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const escapeAttr=(value:string)=>escapeText(value).replace(/"/g,'&quot;');
const CONTACT_EMAIL='careers@aandhsolutions.in';

const scripts=['gsap.min.js','ScrollTrigger.min.js','SplitText.min.js','lenis.min.js'].map(name=>`<script src="/fx/vendor/${name}?v=${assetVersion}" defer></script>`).join('')+`<script src="/fx/motion.js?v=${assetVersion}" defer></script>`;
const styles=`<link rel="icon" type="image/png" sizes="32x32" href="/brand/favicon-32.png"><link rel="apple-touch-icon" href="/brand/apple-touch-icon.png"><link rel="stylesheet" href="/fx/motion.css?v=${assetVersion}"><meta name="theme-color" content="#0E2235">`;

function fill(html:string,overrides:Record<string,string>){
  return html.replace(/\{\{cms(a?):([a-z0-9-]+)\}\}/g,(_,attr:string,key:string)=>{
    const custom=overrides[key];
    if(typeof custom==='string'&&custom.trim())return attr?escapeAttr(custom.trim()):escapeText(custom.trim());
    return siteDefaults[key]??'';
  });
}
const origin=()=>(process.env.PUBLIC_ORIGIN??'').replace(/\/+$/,'');
const attr=(value:string)=>value.replace(/"/g,'&quot;');
/** Canonical URL, social previews and (on the homepage) organisation data, so search and chat apps show the page properly. */
function seoTags(html:string,path:string){
  const base=origin();
  if(!base)return '';
  const title=attr(/<title>([\s\S]*?)<\/title>/.exec(html)?.[1]?.trim()??'A&amp;H Solutions');
  const description=/<meta name="description" content="([^"]*)"/.exec(html)?.[1]??'';
  const url=base+path;
  const tags=[`<link rel="canonical" href="${attr(url)}">`,`<meta property="og:type" content="website">`,`<meta property="og:site_name" content="A&amp;H Solutions">`,
    `<meta property="og:title" content="${title}">`,`<meta property="og:description" content="${description}">`,`<meta property="og:url" content="${attr(url)}">`,
    `<meta property="og:image" content="${base}/brand/og-image.png">`,`<meta property="og:locale" content="en_IN">`,`<meta name="twitter:card" content="summary_large_image">`];
  if(path==='/'){
    const data={'@context':'https://schema.org','@type':'Organization',name:'A&H Solutions',url:base,logo:base+'/brand/icon-512.png',email:'hello@aandhsolutions.in',telephone:'+91-9103547706',
      address:{'@type':'PostalAddress',streetAddress:'Karan Nagar',addressLocality:'Srinagar',addressRegion:'Jammu & Kashmir',postalCode:'190001',addressCountry:'IN'}};
    tags.push(`<script type="application/ld+json">${JSON.stringify(data).replace(/</g,'\\u003c')}</script>`);
  }
  return tags.join('');
}
function dress(html:string,path:string){
  return html.replace(/<script src="\/homepage\/motion\.js" defer><\/script>/,'').replace('</head>',styles+seoTags(html,path)+'</head>').replace('</body>',scripts+'</body>');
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
          <p class="text-body-md text-light-on-surface-variant">New roles are published here first. You can also send your résumé to <a class="underline" href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>.</p>
        </div>`;
  return roles.map(roleCard).join('\n        ');
}

export function renderSitePage(page:string,overrides:Record<string,string>,roles:SiteRole[]|null){
  const template=siteTemplates[page];
  if(!template)return null;
  let html=fill(template,overrides);
  if(page==='careers'&&roles){
    html=html.replace(/(<div class="space-y-4" data-cms-roles>)[\s\S]*?(<\/div>\s*<\/section>)/,(_m,open:string,close:string)=>open+'\n        '+rolesBlock(roles)+'\n      '+close);
  }
  return dress(html,Object.entries(sitePages).find(([,id])=>id===page)?.[0]??'/');
}

function paragraphs(text:string){return text.split(/\n+/).map(line=>line.trim()).filter(Boolean)}
function bullets(text:string){return paragraphs(text).map(line=>`<li class="fx-li"><span aria-hidden="true">▸</span><span>${escapeText(line.replace(/^[-•*▸]\s*/,''))}</span></li>`).join('')}

export function renderRolePage(role:SiteRole,overrides:Record<string,string>){
  const template=siteTemplates.careers;
  if(!template)return null;
  const base=fill(template,overrides);
  const headEnd=base.indexOf('</header>');
  const footStart=base.indexOf('<footer');
  if(headEnd<0||footStart<0)return null;
  const closes=new Date(role.closesAt);
  const closing=Number.isNaN(+closes)?'':closes.toLocaleDateString('en-IN',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
  const subject=encodeURIComponent('Application for '+role.title);
  const main=`
  <main>
    <section class="relative overflow-hidden bg-light-surface py-14 px-6">
      <div class="absolute inset-x-0 bottom-0 top-0 bg-arch-grid pointer-events-none"></div>
      <div class="max-w-4xl mx-auto relative z-10 fx-role">
        <a href="/careers" class="font-mono text-label-sm uppercase text-light-secondary">← All openings</a>
        <span class="font-mono text-label-sm uppercase text-light-secondary block fx-gap">${escapeText(role.badge||'OPEN ROLE')}</span>
        <h1 class="font-display text-display-lg-mobile lg:text-headline-lg text-light-primary text-balance">${escapeText(role.title)}</h1>
        <p class="text-body-lg text-light-on-surface-variant fx-gap">${escapeText(role.location)}${closing?' · Applications close '+closing:''}</p>
      </div>
    </section>
    <section class="py-12 px-6 max-w-4xl mx-auto fx-role">
      <div class="card-3d rounded-3xl bg-light-surface-container-low border border-light-outline-variant p-6 sm:p-8">
        <h2 class="font-title text-title-lg font-bold text-light-primary">About the role</h2>
        ${paragraphs(role.summary).map(p=>`<p class="text-body-md text-light-on-surface-variant fx-gap">${escapeText(p)}</p>`).join('')}
      </div>
      <div class="fx-two">
        <div class="card-3d rounded-3xl bg-light-surface-container-low border border-light-outline-variant p-6 sm:p-8">
          <h2 class="font-title text-title-lg font-bold text-light-primary">What you will do</h2>
          <ul class="fx-list">${bullets(role.responsibilities)}</ul>
        </div>
        <div class="card-3d rounded-3xl bg-light-surface-container-low border border-light-outline-variant p-6 sm:p-8">
          <h2 class="font-title text-title-lg font-bold text-light-primary">What we look for</h2>
          <ul class="fx-list">${bullets(role.requirements)}</ul>
        </div>
      </div>
      <div class="card-3d-dark rounded-3xl bg-light-primary text-light-on-primary p-6 sm:p-8 fx-apply">
        <div>
          <span class="font-mono text-label-sm uppercase text-light-secondary-container block">Apply</span>
          <h2 class="font-title text-title-lg font-bold">Send your résumé to the Srinagar hiring desk</h2>
          <p class="text-body-md fx-gap" style="opacity:.8">Mention the role title in your email. Shortlisted candidates are called by the operations team.</p>
        </div>
        <a href="mailto:${CONTACT_EMAIL}?subject=${subject}" class="shrink-0 rounded-full bg-light-secondary-container text-light-on-secondary-container px-6 py-3 text-label-lg font-bold hover:opacity-95 text-center">Apply by Email →</a>
      </div>
    </section>
  </main>
  <style>
    .fx-gap{margin-top:.75rem}.fx-two{display:grid;gap:1.5rem;margin-top:1.5rem}.fx-list{list-style:none;padding:0;margin:1rem 0 0;display:grid;gap:.75rem}
    .fx-li{display:flex;gap:.75rem;color:#3b4b5c;font-size:15px;line-height:24px}.fx-li>span:first-child{color:#C83E1D;flex:none}
    .fx-apply{display:flex;flex-direction:column;gap:1.25rem;margin-top:1.5rem}.fx-role h1{margin-top:.75rem}
    @media(min-width:768px){.fx-two{grid-template-columns:1fr 1fr}.fx-apply{flex-direction:row;align-items:center;justify-content:space-between}}
  </style>
  `;
  let html=base.slice(0,headEnd+9)+main+base.slice(footStart);
  html=html.replace(/<title>[\s\S]*?<\/title>/,`<title>${escapeText(role.title)} · Careers · A&amp;H Solutions</title>`)
    .replace(/(<meta name="description" content=")[^"]*(")/,`$1${escapeAttr(role.summary.slice(0,155))}$2`);
  return dress(html,'/careers/'+encodeURIComponent(role.slug));
}
