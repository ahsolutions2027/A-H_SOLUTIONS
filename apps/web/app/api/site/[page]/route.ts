import {renderSitePage} from '../../../../cms/site';
import {siteOverrides,siteRoles} from '../../../../cms/siteData';

const headers={'Content-Type':'text/html; charset=utf-8','Cache-Control':'public, max-age=0, s-maxage=30, stale-while-revalidate=300'};

export async function GET(_request:Request,context:{params:Promise<{page:string}>}){
  const {page}=await context.params;
  const [overrides,roles]=await Promise.all([siteOverrides(),page==='careers'?siteRoles():Promise.resolve(null)]);
  const html=renderSitePage(page,overrides,roles);
  if(!html)return new Response('Not found',{status:404});
  return new Response(html,{headers});
}
