import {z} from 'zod';
import {slug} from './validation.mjs';
export const sections=z.enum(['services','projects','pages','team']);
export const entry=z.object({
  section:sections,slug,title:z.string().trim().min(1).max(150),summary:z.string().trim().min(1).max(1200),
  body:z.string().trim().max(16000),published:z.boolean(),imageId:z.string().regex(/^ah-public\/[a-f0-9-]{36}$/).or(z.literal('')),
  alt:z.string().trim().max(240)
}).refine(value=>!value.imageId||value.alt.length>0,{message:'Add alternative text for the image.'});
