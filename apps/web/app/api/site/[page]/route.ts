import {renderSitePage} from '../../../../cms/site';
import {buildCtx,siteRoles} from '../../../../cms/siteData';

export async function GET(request:Request,context:{params:Promise<{page:string}>}){
  const {page}=await context.params;
  const edit=new URL(request.url).searchParams.has('fx-edit');
  const [ctx,roles]=await Promise.all([buildCtx(edit),page==='careers'?siteRoles():Promise.resolve(null)]);
  const html=renderSitePage(page,ctx,roles);
  if(!html)return new Response('Not found',{status:404});
  return new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':edit?'no-store':'public, max-age=0, s-maxage=30, stale-while-revalidate=300'}});
}
