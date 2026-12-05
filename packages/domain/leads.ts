import {z} from 'zod';
const short=z.string().trim().min(1).max(150);
export const inquiry=z.object({key:z.string().uuid(),name:short,company:short,email:z.string().trim().email().max(254),phone:z.string().trim().regex(/^[+0-9() -]{7,25}$/),service:short,size:short,timeline:short,brief:z.string().trim().min(5).max(4000),consent:z.literal('yes')});
export type Inquiry=z.infer<typeof inquiry>;
export interface InquiryStore {accept(input:Inquiry):'accepted'|'conflict'|Promise<'accepted'|'conflict'>}
export function submitInquiry(raw:unknown,store:InquiryStore){const parsed=inquiry.safeParse(raw);if(!parsed.success)return 'invalid';return store.accept(parsed.data)}
