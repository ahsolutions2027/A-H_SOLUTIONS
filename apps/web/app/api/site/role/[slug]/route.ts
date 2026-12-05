import {renderRolePage} from '../../../../../cms/site';
import {siteOverrides,siteRoles} from '../../../../../cms/siteData';

export async function GET(_request:Request,context:{params:Promise<{slug:string}>}){
  const {slug}=await context.params;
  const [overrides,roles]=await Promise.all([siteOverrides(),siteRoles()]);
  const role=roles?.find(item=>item.slug===slug);
  const html=role&&renderRolePage(role,overrides);
  if(!html)return Response.redirect(new URL('/careers',_request.url),302);
  return new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'public, max-age=0, s-maxage=30, stale-while-revalidate=300'}});
}
