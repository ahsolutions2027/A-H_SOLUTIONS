import {commit,getDoc,listDocs} from './firestore';

/**
 * Everything the public website needs, stored as ONE document (site/published).
 * Visitors read this single document instead of the text, settings, roles, services and projects separately,
 * so a page refresh costs 1 database read instead of 7 or more. The admin panel rebuilds it whenever something is saved.
 */
export type Published={
  version:1;builtAt:string;
  text:Record<string,string>;
  settings:Record<string,unknown>|null;
  roles:Record<string,unknown>[];
  services:Record<string,unknown>[]|null;
  projects:Record<string,unknown>[]|null;
};
export const PUBLISHED_PATH='site/published';
const MAX_BYTES=900_000; // a Firestore document may be 1 MiB

const strip=(rows:Record<string,unknown>[])=>rows.map(({_id,...rest})=>{void _id;return rest});

/** Reads the source documents and assembles the snapshot. Costs about 10 reads, so it only runs when content is saved. */
export async function buildPublished():Promise<Published>{
  const [text,settings,roles,flags]=await Promise.all([
    getDoc('site/text'),getDoc('site/settings'),
    listDocs({collection:'roles',where:{field:'published',op:'EQUAL',value:true},limit:100}),
    getDoc('site/catalog')
  ]);
  const [services,projects]=await Promise.all([
    flags?.servicesSaved===true?listDocs({collection:'services',limit:100}):Promise.resolve(null),
    flags?.projectsSaved===true?listDocs({collection:'projects',limit:100}):Promise.resolve(null)
  ]);
  const values=Object.fromEntries(Object.entries((text?.values??{}) as Record<string,unknown>).filter(([,v])=>typeof v==='string')) as Record<string,string>;
  return {version:1,builtAt:new Date().toISOString(),text:values,settings:settings??null,roles:strip(roles),services:services?strip(services):null,projects:projects?strip(projects):null};
}

/** Rebuilds and stores the snapshot (1 write). */
export async function savePublished():Promise<Published>{
  const snapshot=await buildPublished();
  if(JSON.stringify(snapshot).length>MAX_BYTES)throw new Error('The published snapshot is too large. Remove some content.');
  await commit([{kind:'set',path:PUBLISHED_PATH,data:snapshot as unknown as Record<string,unknown>}]);
  return snapshot;
}

export async function readPublished():Promise<Published|null>{
  const doc=await getDoc(PUBLISHED_PATH);
  return doc&&doc.version===1?doc as unknown as Published:null;
}
