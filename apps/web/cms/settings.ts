/** Company details shown across the site. Each default is the wording already in the designed pages; the saved value replaces it everywhere. */
export type SocialKey='linkedin'|'facebook'|'instagram'|'x'|'youtube'|'whatsapp';
/** The strip above the header. Defaults are the designed wording. */
export type Banner={enabled:boolean;label:string;message:string;linkText:string;linkUrl:string};
export type Settings={email:string;careersEmail:string;phoneDisplay:string;phoneTel:string;address:string;social:Record<SocialKey,string>;banner:Banner};
export const bannerDefaults:Banner={enabled:true,label:'NEW:',message:'Field teams, telecalling desks, and hub operations across India.',linkText:'Book a live walkthrough.',linkUrl:'/contact?inquiry=walkthrough'};
export const settingDefaults:Settings={email:'hello@ahsolutions.in',careersEmail:'careers@ahsolutions.in',phoneDisplay:'91035 47706',phoneTel:'+919103547706',address:'Karan Nagar, Srinagar 190001',
  social:{linkedin:'https://www.linkedin.com/',whatsapp:'https://www.whatsapp.com/',facebook:'https://www.facebook.com/',instagram:'https://www.instagram.com/',x:'',youtube:''},banner:bannerDefaults};
export const socialKeys:SocialKey[]=['linkedin','whatsapp','facebook','instagram','x','youtube'];

export function normalizeEmailDomain(text:string){
  return text.replace(/@aandhsolutions\.in(?![a-z0-9-]|\.[a-z0-9-])/gi,'@ahsolutions.in');
}

export function normalizeSettings(raw:unknown):Settings{
  const source=(raw&&typeof raw==='object'?raw:{}) as Record<string,unknown>;
  const text=(key:Exclude<keyof Settings,'social'|'banner'>)=>typeof source[key]==='string'&&(source[key] as string).trim()?(source[key] as string).trim():settingDefaults[key];
  const social=(source.social&&typeof source.social==='object'?source.social:{}) as Record<string,unknown>;
  // Legacy settings often stored blank profiles. Once saved here, blank fields intentionally hide icons.
  const profile=(key:SocialKey)=>{
    const value=typeof social[key]==='string'?social[key].trim():'';
    return source.socialLinksConfigured===true?value:value||settingDefaults.social[key];
  };
  return {email:normalizeEmailDomain(text('email')),careersEmail:normalizeEmailDomain(text('careersEmail')),phoneDisplay:text('phoneDisplay'),phoneTel:text('phoneTel'),address:text('address'),
    social:Object.fromEntries(socialKeys.map(key=>[key,profile(key)])) as Record<SocialKey,string>,
    banner:normalizeBanner(source.banner)};
}
export function normalizeBanner(raw:unknown):Banner{
  const b=(raw&&typeof raw==='object'?raw:{}) as Record<string,unknown>;
  const str=(key:keyof Omit<Banner,'enabled'>)=>typeof b[key]==='string'?(b[key] as string).trim():bannerDefaults[key];
  const linkText=str('linkText'),linkUrl=str('linkUrl');
  // Retarget previously saved copies of the default walkthrough link.
  const legacyWalkthrough=linkText===bannerDefaults.linkText&&linkUrl==='/contact';
  return {enabled:typeof b.enabled==='boolean'?b.enabled:true,label:str('label'),message:str('message'),linkText,linkUrl:legacyWalkthrough?bannerDefaults.linkUrl:linkUrl};
}
const escape=(value:string)=>value.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

/** Swap the default company details for the saved ones, in text and in links. */
export function applySettings(html:string,settings:Settings){
  let out=normalizeEmailDomain(html);
  for(const key of ['email','careersEmail','phoneDisplay','phoneTel','address'] as const){
    if(settings[key]!==settingDefaults[key])out=out.split(settingDefaults[key]).join(escape(settings[key]));
  }
  return out;
}
const icons:Record<SocialKey,string>={
  linkedin:'<path d="M6.94 8.5H3.56V20h3.38V8.5zM5.25 3C4.17 3 3.3 3.88 3.3 4.96s.87 1.96 1.95 1.96 1.95-.88 1.95-1.96S6.33 3 5.25 3zM20.7 13.4c0-3.1-1.65-4.7-3.86-4.7-1.78 0-2.58.98-3.02 1.67V8.5h-3.37c.04.95 0 11.5 0 11.5h3.37v-6.42c0-.34.02-.68.13-.93.27-.68.88-1.38 1.92-1.38 1.36 0 1.9 1.04 1.9 2.57V20h3.38l-.45-6.6z"/>',
  facebook:'<path d="M13.5 21v-7.6h2.55l.4-3h-2.95V8.5c0-.86.24-1.45 1.48-1.45h1.58V4.37A21 21 0 0 0 14.27 4c-2.28 0-3.84 1.39-3.84 3.95v2.45H7.86v3h2.57V21h3.07z"/>',
  instagram:'<path d="M12 7.4A4.6 4.6 0 1 0 12 16.6 4.6 4.6 0 0 0 12 7.4zm0 7.6a3 3 0 1 1 0-6 3 3 0 0 1 0 6zM17.2 6.1a1.08 1.08 0 1 0 0 2.16 1.08 1.08 0 0 0 0-2.16zM12 3c-2.44 0-2.75.01-3.7.05-.96.04-1.62.2-2.19.42a4.4 4.4 0 0 0-1.6 1.04A4.4 4.4 0 0 0 3.47 6.1c-.22.57-.38 1.23-.42 2.19C3.01 9.25 3 9.56 3 12s.01 2.75.05 3.7c.04.96.2 1.62.42 2.19.23.6.54 1.1 1.04 1.6.5.5 1 .81 1.6 1.04.57.22 1.23.38 2.19.42.95.04 1.26.05 3.7.05s2.75-.01 3.7-.05c.96-.04 1.62-.2 2.19-.42a4.4 4.4 0 0 0 1.6-1.04c.5-.5.81-1 1.04-1.6.22-.57.38-1.23.42-2.19.04-.95.05-1.26.05-3.7s-.01-2.75-.05-3.7c-.04-.96-.2-1.62-.42-2.19a4.4 4.4 0 0 0-1.04-1.6 4.4 4.4 0 0 0-1.6-1.04c-.57-.22-1.23-.38-2.19-.42C14.75 3.01 14.44 3 12 3zm0 1.62c2.4 0 2.69.01 3.63.05.88.04 1.35.19 1.67.31.42.16.72.36 1.03.67.31.31.51.61.67 1.03.12.32.27.8.31 1.67.04.94.05 1.23.05 3.63s-.01 2.69-.05 3.63c-.04.88-.19 1.35-.31 1.67-.16.42-.36.72-.67 1.03-.31.31-.61.51-1.03.67-.32.12-.8.27-1.67.31-.94.04-1.23.05-3.63.05s-2.69-.01-3.63-.05c-.88-.04-1.35-.19-1.67-.31a2.78 2.78 0 0 1-1.03-.67 2.78 2.78 0 0 1-.67-1.03c-.12-.32-.27-.8-.31-1.67-.04-.94-.05-1.23-.05-3.63s.01-2.69.05-3.63c.04-.88.19-1.35.31-1.67.16-.42.36-.72.67-1.03.31-.31.61-.51 1.03-.67.32-.12.8-.27 1.67-.31.94-.04 1.23-.05 3.63-.05z"/>',
  x:'<path d="M17.53 3h3.07l-6.7 7.66L21.8 21h-6.17l-4.83-6.32L5.27 21H2.2l7.17-8.2L1.8 3h6.33l4.37 5.78L17.53 3zm-1.08 16.16h1.7L7.2 4.74H5.38l11.07 14.42z"/>',
  youtube:'<path d="M21.6 7.2a2.5 2.5 0 0 0-1.76-1.77C18.28 5 12 5 12 5s-6.28 0-7.84.43A2.5 2.5 0 0 0 2.4 7.2C2 8.76 2 12 2 12s0 3.24.4 4.8a2.5 2.5 0 0 0 1.76 1.77C5.72 19 12 19 12 19s6.28 0 7.84-.43a2.5 2.5 0 0 0 1.76-1.77C22 15.24 22 12 22 12s0-3.24-.4-4.8zM10 15V9l5.2 3L10 15z"/>',
  whatsapp:'<path d="M12.04 2a9.9 9.9 0 0 0-8.45 15.05L2 22l5.1-1.55A9.9 9.9 0 1 0 12.04 2zm0 1.8a8.1 8.1 0 1 1-4.37 14.9l-.3-.19-3 .91.93-2.93-.2-.31A8.1 8.1 0 0 1 12.04 3.8zm-3.2 3.9c-.2 0-.5.07-.77.37-.26.3-1 1-1 2.4s1.03 2.8 1.17 2.99c.15.2 2 3.2 4.95 4.35 2.45.96 2.95.77 3.48.72.54-.05 1.72-.7 1.96-1.38.24-.68.24-1.26.17-1.38-.07-.12-.27-.2-.57-.35-.3-.15-1.72-.85-1.99-.95-.27-.1-.47-.15-.67.15-.2.3-.77.95-.94 1.15-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.4-1.48-.88-.8-1.48-1.78-1.65-2.08-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.2-.24-.56-.49-.5-.67-.5z"/>'
};
const labels:Record<SocialKey,string>={linkedin:'LinkedIn',facebook:'Facebook',instagram:'Instagram',x:'X',youtube:'YouTube',whatsapp:'WhatsApp'};
export function socialLink(key:SocialKey,value:string){
  if(!value)return '';
  if(/^https?:\/\//i.test(value))return value;
  if(key==='whatsapp'&&/^\+?[0-9\s-]{7,20}$/.test(value)){
    const digits=value.replace(/\D/g,'');
    return /^\d{7,15}$/.test(digits)?'https://wa.me/'+digits:'';
  }
  return '';
}
/** A row of icon links for the footer, or nothing when no profile has been set. */
export function socialRow(settings:Settings){
  const items=socialKeys.flatMap(key=>{
    const href=socialLink(key,settings.social[key]);
    return href?[`<a href="${escape(href)}" target="_blank" rel="noopener noreferrer" aria-label="${labels[key]}" class="fx-soc"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">${icons[key]}</svg></a>`]:[];
  });
  return items.length?`<nav class="fx-socials" aria-label="Social media">${items.join('')}</nav>`:'';
}

/** Rebuilds (or removes) the announcement strip from the saved settings. The markup and classes are exactly the designed ones. */
export function applyBanner(html:string,banner:Banner){
  const strip=/<div id="top-banner"[^>]*>[\s\S]*?<button id="close-banner"[\s\S]*?<\/button>\s*<\/div>/;
  if(!strip.test(html))return html;
  if(!banner.enabled||!banner.message)return html.replace(strip,'');
  const label=banner.label?`<span class="font-mono text-label-sm font-bold text-light-secondary-container uppercase">${escape(banner.label)}</span>`:'';
  const link=banner.linkText&&banner.linkUrl?`<a href="${escape(banner.linkUrl)}" class="underline font-semibold hover:text-light-secondary-container transition-colors">${escape(banner.linkText)}</a>`:'';
  const external=/^https?:\/\//i.test(banner.linkUrl);
  const anchor=external?link.replace('<a ','<a target="_blank" rel="noopener noreferrer" '):link;
  return html.replace(strip,()=>`<div id="top-banner" class="bg-light-primary text-light-on-primary px-6 py-2.5 text-label-lg relative">
    <div class="max-w-7xl mx-auto flex items-center justify-center gap-2 text-center pr-8">
      ${label}
      <span>${escape(banner.message)}</span>
      ${anchor}
    </div>
    <button id="close-banner" type="button" class="absolute right-4 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-light-on-primary/10 text-light-on-primary text-label-sm flex items-center justify-center hover:bg-light-on-primary/20" aria-label="Dismiss announcement">×</button>
  </div>`);
}
