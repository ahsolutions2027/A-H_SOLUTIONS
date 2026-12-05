import {getApps,initializeApp} from 'firebase/app';
import {connectFunctionsEmulator,getFunctions,httpsCallable} from 'firebase/functions';
import {connectAuthEmulator,getAuth} from 'firebase/auth';
import {initializeAppCheck,ReCaptchaEnterpriseProvider} from 'firebase/app-check';

export const configured=Boolean(process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID && process.env.NEXT_PUBLIC_FIREBASE_API_KEY && process.env.NEXT_PUBLIC_FIREBASE_APP_ID);
function setup(){
  if(!configured)throw new Error('Firebase configuration is required.');
  const app=getApps()[0]??initializeApp({apiKey:process.env.NEXT_PUBLIC_FIREBASE_API_KEY??'',
    authDomain:process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN??'',projectId:process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID??'',appId:process.env.NEXT_PUBLIC_FIREBASE_APP_ID??''});
  const auth=getAuth(app);
  const functions=getFunctions(app,'us-central1');
  if(process.env.NEXT_PUBLIC_FIREBASE_EMULATORS==='1' && ['localhost','127.0.0.1'].includes(location.hostname)){
    connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});
    connectFunctionsEmulator(functions,'127.0.0.1',5001);
  }else{
    const siteKey=process.env.NEXT_PUBLIC_APP_CHECK_SITE_KEY;
    if(!siteKey)throw new Error('App Check configuration is required.');
    initializeAppCheck(app,{provider:new ReCaptchaEnterpriseProvider(siteKey),isTokenAutoRefreshEnabled:true});
  }
  return {auth,functions};
}
let instance:ReturnType<typeof setup>|undefined;
export function firebaseClient(){return instance??=setup()}
export async function callFirebase<T>(name:string,data:unknown){
  const call=httpsCallable<unknown,T>(firebaseClient().functions,name);
  return (await call(data)).data;
}
