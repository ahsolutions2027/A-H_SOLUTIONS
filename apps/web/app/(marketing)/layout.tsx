import type {ReactNode} from 'react';
import Link from 'next/link';
import {Header} from '../Header';
import '@fontsource-variable/plus-jakarta-sans/wght.css';
import '@fontsource/pt-sans/latin-700.css';
import '@fontsource/spline-sans-mono/latin-500.css';
import '../site.css';
export const metadata={title:{default:'A&H Solutions · Pan-India Operations',template:'%s · A&H Solutions'},description:'Pan-India merchant onboarding, telecalling, financial distribution and government project delivery, headquartered in Srinagar.'};
export default function Layout({children}:{children:ReactNode}){return <html lang="en"><body>
  <a className="skip" href="#main">Skip to content</a><Header/><main id="main">{children}</main>
  <footer><div><strong>A&amp;H Solutions</strong><p>Karan Nagar, Srinagar<br/>Jammu &amp; Kashmir 190001, India</p></div>
  <div><Link href="/contact">Contact</Link><Link href="/legal">Site directory</Link><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link></div></footer>
</body></html>}
