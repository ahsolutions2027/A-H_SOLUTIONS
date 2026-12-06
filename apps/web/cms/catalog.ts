import defaults from './catalog-defaults.json';
import {z} from 'zod';

export const serviceCategories=['fintech','voice','bfsi','government'] as const;
export const projectCategories=['fintech','telecom','bfsi','government'] as const;

const slug=z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(80);
const line=z.string().trim().max(400);
const image=z.string().trim().max(300).refine(v=>v===''||v.startsWith('/')||/^https:\/\//.test(v)||/^(ah-solutions|ah)\/[A-Za-z0-9_\-/]+$/.test(v),{message:'Pick an image from the library.'});
export const serviceSchema=z.object({
  slug,order:z.number().int().min(0).max(999),published:z.boolean(),category:z.enum(serviceCategories),tag:z.string().trim().min(1).max(40),
  name:z.string().trim().min(2).max(120),intro:z.string().trim().min(10).max(600),points:z.array(line.min(2)).min(1).max(10)
});
export const projectSchema=z.object({
  slug,order:z.number().int().min(0).max(999),published:z.boolean(),category:z.enum(projectCategories),tag:z.string().trim().min(1).max(40),featured:z.boolean(),
  title:z.string().trim().min(5).max(180),summary:z.string().trim().min(10).max(600),scope:z.string().trim().min(5).max(500),mode:z.string().trim().min(3).max(200),
  image,serviceSlug:slug.or(z.literal('')),
  facts:z.array(z.object({label:z.string().trim().min(1).max(40),value:z.string().trim().min(1).max(40)})).max(3),
  telemetry:z.array(z.object({label:z.string().trim().min(1).max(60),value:z.string().trim().min(1).max(60),text:line})).max(3),
  ramp:z.array(z.object({when:z.string().trim().min(1).max(60),title:z.string().trim().min(1).max(100),text:line})).max(6)
});
export type ServiceDoc=z.infer<typeof serviceSchema>;
export type ProjectDoc=z.infer<typeof projectSchema>;
export const defaultServices=defaults.services as ServiceDoc[];
export const defaultProjects=defaults.projects as ProjectDoc[];
