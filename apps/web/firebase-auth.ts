import {getApps,initializeApp} from 'firebase/app';
import {getAuth} from 'firebase/auth';

/** Staff sign-in only. All data goes through /api/staff, so the browser needs nothing but Firebase Auth. */
export const authConfigured=Boolean(process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID&&process.env.NEXT_PUBLIC_FIREBASE_API_KEY&&process.env.NEXT_PUBLIC_FIREBASE_APP_ID);
export function firebaseAuth(){
  if(!authConfigured)throw new Error('Firebase configuration is required.');
  const app=getApps()[0]??initializeApp({apiKey:process.env.NEXT_PUBLIC_FIREBASE_API_KEY??'',authDomain:process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN??'',
    projectId:process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID??'',appId:process.env.NEXT_PUBLIC_FIREBASE_APP_ID??''});
  return getAuth(app);
}
