import {readdirSync,readFileSync} from 'node:fs';
const root='packages/domain';
for(const file of readdirSync(root,{recursive:true})){
 if(!/\.(?:mjs|tsx?)$/.test(file))continue;
 const source=readFileSync(root+'/'+file,'utf8');
 for(const match of source.matchAll(/(?:from\s+|import\s*\(\s*|require\s*\(\s*)['"]([^'"]+)['"]/g)){
  const name=match[1];
  if(name!=='zod'&&!(name.startsWith('./')&&!name.includes('..')))throw Error(file+' imports '+name);
 }
}
console.log('Domain imports stay inside the domain or the validation library.');
