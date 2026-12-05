import type {ReactNode} from 'react';
import './admin/admin.css';

export const metadata={title:'Staff dashboard · A&H Solutions',robots:{index:false,follow:false},icons:{icon:'/brand/favicon-32.png',apple:'/brand/apple-touch-icon.png'}};

export default function AdminLayout({children}:{children:ReactNode}){
  return <html lang="en"><head><meta name="viewport" content="width=device-width, initial-scale=1"/><meta name="theme-color" content="#0E2235"/></head><body>{children}</body></html>;
}
