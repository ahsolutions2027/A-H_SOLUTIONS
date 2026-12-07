import {z} from 'zod';

const study=z.object({
  result:z.string().trim().min(5).max(100),
  context:z.string().trim().min(10).max(240),
  measuredOn:z.string().date(),
  reviewOn:z.string().date(),
  image:z.string().regex(/^(?:ah-solutions|ah)\/[A-Za-z0-9_/-]{1,160}$/),
  photoAlt:z.string().trim().min(3).max(140),
  photoCaption:z.string().trim().min(3).max(100),
  evidence:z.string().trim().min(3).max(180)
});
export const homepageResultInput=study.extend({confirmed:z.literal(true)});
export const storedHomepageResult=study.extend({publishedBy:z.string().min(1),publishedAt:z.string().datetime()});
export type HomepageResultDraft=z.infer<typeof study>;
export type HomepageResult=z.infer<typeof storedHomepageResult>;
export type PublicHomepageResult=Pick<HomepageResult,'result'|'context'|'measuredOn'|'image'|'photoAlt'|'photoCaption'>;

export function currentResultDates(result:Pick<HomepageResult,'measuredOn'|'reviewOn'>,now=new Date()){
  const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
  return result.measuredOn<=today&&result.reviewOn>today;
}

export function publicHomepageResult(settings:Record<string,unknown>|null|undefined,now=new Date()):PublicHomepageResult|null{
  if(settings?.homepageResultHidden!==false)return null;
  const parsed=storedHomepageResult.safeParse(settings.homepageResult);
  if(!parsed.success||Date.parse(parsed.data.publishedAt)>+now||!currentResultDates(parsed.data,now))return null;
  const {result,context,measuredOn,image,photoAlt,photoCaption}=parsed.data;
  return {result,context,measuredOn,image,photoAlt,photoCaption};
}
