import type { MetadataRoute } from 'next';
export default function robots():MetadataRoute.Robots{
 const base=process.env.PUBLIC_ORIGIN;
 return {rules:{userAgent:'*',allow:'/',disallow:['/admin','/api/','/received','/careers/received']},...(base?{sitemap:new URL('/sitemap.xml',base).href}:{})};
}
