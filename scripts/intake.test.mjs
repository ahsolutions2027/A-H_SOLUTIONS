import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
const require=createRequire(import.meta.url);
const ts=require('typescript');
require.extensions['.ts']=(mod,path)=>mod._compile(ts.transpileModule(readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,path);
const {submitInquiry}=require('../packages/domain/leads.ts');
const {localInquiries}=require('../packages/adapters/local-inquiries.ts');
test('local acceptance validates, deduplicates and commits one notification intent',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ah-test-'));
 process.env.AH_LOCAL_INTAKE='1'; process.env.AH_LOCAL_DATABASE=join(dir,'test.sqlite');
 try{
 const input={key:randomUUID(),name:'Example',email:'editor@example.invalid',phone:'0000000000',company:'Example',service:'Banking',size:'Small team',timeline:'Discussion',brief:'Synthetic test only',consent:'yes'};
 assert.equal(submitInquiry({...input,email:''},localInquiries),'invalid');
 assert.equal(submitInquiry(input,localInquiries),'accepted');
 assert.equal(submitInquiry(input,localInquiries),'accepted');
 assert.equal(submitInquiry({...input,name:'Changed'},localInquiries),'conflict');
 const db=new (require('node:sqlite').DatabaseSync)(process.env.AH_LOCAL_DATABASE);
 try{for(const table of ['inquiries','outbox'])assert.equal(db.prepare('SELECT count(*) AS n FROM '+table).get().n,1)}finally{db.close()}
 }finally{rmSync(dir,{recursive:true,force:true})}
});
