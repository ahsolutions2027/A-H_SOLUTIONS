import fs from 'node:fs';
import path from 'node:path';
import {publishable} from '../packages/domain/claims.mjs';
const claims=JSON.parse(fs.readFileSync(new URL('../packages/content/claims.json',import.meta.url)));
for(const c of claims) if(c.published && !publishable(c)) throw Error('Unapproved publication: '+c.id);
for(const root of ['packages/ui','apps/web/app']){
 for(const f of fs.readdirSync(root,{recursive:true})) if(/\.tsx$/.test(f) && /\d+(?:\.\d+)?\s*(?:%|×|seats?\b|days?\b)/i.test(fs.readFileSync(path.join(root,f),'utf8'))) throw Error('Review literal metric in '+f);
}
console.log('Publication and component metric checks passed.');
