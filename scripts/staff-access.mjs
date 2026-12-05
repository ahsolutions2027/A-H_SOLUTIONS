// Gives a Firebase user the admin or editor role (or lists users).
//   node scripts/staff-access.mjs list
//   node scripts/staff-access.mjs grant someone@example.com admin
//   node scripts/staff-access.mjs revoke someone@example.com
// Reads the service-account key from FIREBASE_SERVICE_ACCOUNT_FILE (or FIREBASE_SERVICE_ACCOUNT as JSON). Never prints it.
import {readFileSync} from 'node:fs';
import {importPKCS8,SignJWT} from 'jose';

const [command,email,role='admin']=process.argv.slice(2);
const env=Object.fromEntries(readFileSync(new URL('../apps/web/.env',import.meta.url),'utf8').split('\n').filter(l=>/^[A-Z_]+=/.test(l)).map(l=>[l.slice(0,l.indexOf('=')),l.slice(l.indexOf('=')+1)]));
const raw=process.env.FIREBASE_SERVICE_ACCOUNT||readFileSync(process.env.FIREBASE_SERVICE_ACCOUNT_FILE||env.FIREBASE_SERVICE_ACCOUNT_FILE,'utf8');
const sa=JSON.parse(raw);
const key=await importPKCS8(sa.private_key,'RS256');
const assertion=await new SignJWT({scope:'https://www.googleapis.com/auth/cloud-platform'}).setProtectedHeader({alg:'RS256',typ:'JWT'})
  .setIssuer(sa.client_email).setSubject(sa.client_email).setAudience('https://oauth2.googleapis.com/token').setIssuedAt().setExpirationTime('1h').sign(key);
const {access_token}=await (await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},
  body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion})})).json();
const api='https://identitytoolkit.googleapis.com/v1/projects/'+sa.project_id;
const call=async(path,body)=>{
  const res=await fetch(api+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+access_token,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
  const data=await res.json();
  if(!res.ok)throw new Error(path+' failed: '+(data.error?.message??res.status));
  return data;
};
if(command==='list'){
  const {users=[]}=await call('/accounts:batchGet?maxResults=50');
  for(const u of users)console.log(u.email??u.localId,'|',u.customAttributes??'(no role)');
  if(!users.length)console.log('No users yet. Add one in Firebase console → Authentication → Users.');
}else if(command==='grant'||command==='revoke'){
  if(!email)throw new Error('Give an email address.');
  if(command==='grant'&&!['admin','editor'].includes(role))throw new Error('Role must be admin or editor.');
  const {users=[]}=await call('/accounts:lookup',{email:[email]});
  if(!users[0])throw new Error('No Firebase user with that email.');
  await call('/accounts:update',{localId:users[0].localId,customAttributes:JSON.stringify(command==='grant'?{[role]:true}:{})});
  console.log(command==='grant'?email+' is now '+role+'. They must sign out and back in.':email+' no longer has staff access.');
}else console.log('Usage: list | grant <email> [admin|editor] | revoke <email>');
