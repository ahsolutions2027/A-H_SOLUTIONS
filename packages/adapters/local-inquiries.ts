import {createHash} from 'node:crypto';
import {mkdirSync} from 'node:fs';
import {homedir} from 'node:os';
import {join} from 'node:path';
import type {InquiryStore} from '../domain/leads';
export const localInquiries:InquiryStore={accept(input){
 if(process.env.AH_LOCAL_INTAKE!=='1'||process.env.NODE_ENV==='production')throw Error('Local intake disabled');
 const dir=join(homedir(),'.local','share','ah-solutions');
 if(!process.env.AH_LOCAL_DATABASE) mkdirSync(dir,{recursive:true,mode:0o700});
 const {DatabaseSync}=process.getBuiltinModule('node:sqlite') as {DatabaseSync:new(path:string)=>{exec(sql:string):void;prepare(sql:string):{get(...values:string[]):{digest:string}|undefined;run(...values:string[]):unknown};close():void}};
 const db=new DatabaseSync(process.env.AH_LOCAL_DATABASE||join(dir,'inquiries.sqlite'));
 try{
  db.exec('PRAGMA busy_timeout=5000;CREATE TABLE IF NOT EXISTS inquiries(id TEXT PRIMARY KEY,digest TEXT NOT NULL,body TEXT NOT NULL);CREATE TABLE IF NOT EXISTS outbox(id TEXT PRIMARY KEY,status TEXT NOT NULL);BEGIN IMMEDIATE');
  const body=JSON.stringify(input), digest=createHash('sha256').update(body).digest('hex');
  const row=db.prepare('SELECT digest FROM inquiries WHERE id=?').get(input.key);
  if(row){db.exec('ROLLBACK');return row.digest===digest?'accepted':'conflict'}
  db.prepare('INSERT INTO inquiries VALUES(?,?,?)').run(input.key,digest,body);
  db.prepare('INSERT INTO outbox VALUES(?,?)').run(input.key,'pending');
  db.exec('COMMIT');return 'accepted';
 }finally{db.close()}
}};
