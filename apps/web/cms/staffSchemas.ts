import {z} from 'zod';

export const slug=z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(100);
const short=z.string().trim().min(1).max(150);
export const role=z.object({
  slug,title:short,location:short,summary:z.string().trim().min(1).max(1200),
  responsibilities:z.string().trim().min(1).max(5000),requirements:z.string().trim().min(1).max(5000),
  closesAt:z.string().datetime(),published:z.boolean(),
  category:z.enum(['ops','qa']).default('ops'),badge:z.string().trim().max(60).default('')
});
const siteKey=z.string().regex(/^[a-z]{1,12}-[a-z0-9]{1,12}(?:-\d{1,3})?$/);
export const siteEdit=z.object({
  values:z.record(siteKey,z.string().max(2000).nullable()).refine(v=>Object.keys(v).length>0&&Object.keys(v).length<=300)
});
export const queue=z.enum(['inquiries','applications']);
export const review=z.object({collection:queue,id:z.string().uuid(),status:z.enum(['new','in-review','closed'])});

const url=z.string().trim().max(300).refine(v=>v===''||/^https:\/\/[^\s]+$/i.test(v),{message:'Use a full https:// address.'});
const link=z.string().trim().max(300).refine(v=>v===''||/^(\/(?!\/)|https:\/\/|mailto:|tel:)\S*$/i.test(v),{message:'Use a page like /contact, a full https:// address, mailto: or tel:.'});
export const bannerSchema=z.object({
  enabled:z.boolean(),label:z.string().trim().max(24),message:z.string().trim().max(180),linkText:z.string().trim().max(40),linkUrl:link
}).refine(b=>!b.enabled||b.message.length>0,{message:'Write the message, or switch the banner off.'});
export const settingsSchema=z.object({
  email:z.string().trim().email().max(200),careersEmail:z.string().trim().email().max(200),
  phoneDisplay:z.string().trim().regex(/^[0-9+()\s-]{7,25}$/),phoneTel:z.string().trim().regex(/^\+?[0-9]{7,15}$/),
  address:z.string().trim().min(5).max(160),
  banner:bannerSchema,
  social:z.object({linkedin:url,facebook:url,instagram:url,x:url,youtube:url,whatsapp:url.or(z.string().trim().max(20).refine(v=>/^\+?[0-9\s-]+$/.test(v)&&/^\d{7,15}$/.test(v.replace(/\D/g,'')),{message:'Use a number with country code or a full https:// address.'}))})
});
export const publicId=z.string().regex(/^(ah-solutions|ah)\/[A-Za-z0-9_\-/]{1,160}$/);
