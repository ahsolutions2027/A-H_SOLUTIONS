'use client';
import {Turnstile} from '@marsidev/react-turnstile';
export function Challenge({action}:{action:'apply'|'inquiry'}){
 return <Turnstile siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY??''} options={{action,theme:'light'}}/>;
}
