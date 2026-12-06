import {renderServicePage} from '../../../../../cms/site';
import {buildCtx} from '../../../../../cms/siteData';

export async function GET(request:Request,context:{params:Promise<{slug:string}>}){
  const {slug}=await context.params;
  const edit=new URL(request.url).searchParams.has('fx-edit');
  const html=renderServicePage(slug,await buildCtx(edit));
  if(!html)return Response.redirect(new URL('/services',request.url),302);
  return new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':edit?'no-store':'public, max-age=0, s-maxage=30, stale-while-revalidate=300'}});
}
