import { z } from 'zod';
export const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(100);
const short = z.string().trim().min(1).max(150);
export const role = z.object({
  slug, title: short, location: short, summary: z.string().trim().min(1).max(1200),
  responsibilities: z.string().trim().min(1).max(5000), requirements: z.string().trim().min(1).max(5000),
  closesAt: z.string().datetime(), published: z.boolean(),
  category: z.enum(['ops','qa']).default('ops'), badge: z.string().trim().max(60).default('')
});
const siteKey = z.string().regex(/^[a-z]{1,12}-[a-z0-9]{1,12}(?:-\d{1,3})?$/);
export const siteEdit = z.object({
  values: z.record(siteKey, z.string().max(2000).nullable()).refine(v => Object.keys(v).length > 0 && Object.keys(v).length <= 300)
});
export const inquiry = z.object({
  key:z.string().uuid(), name:short, company:short, email:z.string().email().max(254),
  phone:z.string().regex(/^[+0-9() -]{7,25}$/), service:short, size:short, timeline:short,
  brief:z.string().trim().min(5).max(4000), consent:z.literal('yes'), kind:z.enum(['quote','contact'])
});
export const candidate = z.object({
  key:z.string().uuid(), name:short, email:z.string().email().max(254), role:slug,
  consent:z.literal(true), pdf:z.string().min(8).max(4194304)
});
export const queue = z.enum(['inquiries','applications']);
export const review = z.object({ collection:queue, id:z.string().uuid(), status:z.enum(['new','in-review','closed']) });
export function pdfBytes(value) {
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(value)) return null;
  const bytes = Buffer.from(value,'base64');
  return bytes.length <= 3*1024*1024 && bytes.subarray(0,5).toString()==='%PDF-' &&
    bytes.subarray(-1024).includes(Buffer.from('%%EOF')) ? bytes : null;
}
