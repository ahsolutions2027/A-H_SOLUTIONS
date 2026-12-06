import {renderRolePage} from '../../../../../cms/site';
import {buildCtx,siteRoles} from '../../../../../cms/siteData';

export async function GET(request:Request,context:{params:Promise<{slug:string}>}){
  const {slug}=await context.params;
  const edit=new URL(request.url).searchParams.has('fx-edit');
  const [ctx,roles]=await Promise.all([buildCtx(edit),siteRoles()]);
  const role=roles?.find(item=>item.slug===slug);
  const html=role&&renderRolePage(role,ctx,{others:roles??[],applyOpen:process.env.APPLICATIONS_ENABLED==='1',turnstileKey:process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY||undefined});
  if(!html)return Response.redirect(new URL('/careers',request.url),302);
  return new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':edit?'no-store':'public, max-age=0, s-maxage=30, stale-while-revalidate=300'}});
}
