import { rootDestination } from '../lib/config';
import handler from 'vinext/server/fetch-handler';
import { validAdmin } from '../lib/admin-auth';
import { collectVisitDetails } from '../lib/visit-details';
export default {
 async fetch(request: Request, env: Cloudflare.Env, ctx: ExecutionContext) {
  const path=new URL(request.url).pathname;
  if(path==='/' && ['GET','HEAD'].includes(request.method)) {
   return new Response(null,{status:302,headers:{
    Location:rootDestination(env.ROOT_REDIRECT_URL, request.url),
    'Cache-Control':'no-store','Referrer-Policy':'no-referrer',
   }});
  }
  const publicRedirect = /^\/r\/[a-f0-9]{16}$/.test(path) && ['GET','HEAD'].includes(request.method);
  if(!publicRedirect) {
   if(!env.ADMIN_PASSWORD || env.ADMIN_PASSWORD.length<20) return new Response('Admin access is not configured.',{status:503,headers:{'Cache-Control':'no-store'}});
   if(!await validAdmin(request.headers.get('authorization'),env.ADMIN_PASSWORD))
    return new Response('Admin sign-in required.',{status:401,headers:{'WWW-Authenticate':'Basic realm="Domain Link Tracker Admin", charset="UTF-8"','Cache-Control':'no-store'}});
  }
  // Never trust a caller-supplied metadata header. Only the edge supplies this data.
  const trustedHeaders=new Headers(request.headers);
  trustedHeaders.delete('x-tracker-visit-details');
  if(publicRedirect && request.method==='GET') trustedHeaders.set('x-tracker-visit-details',encodeURIComponent(JSON.stringify(collectVisitDetails(request,request.cf || {}))));
  const trustedRequest=new Request(request,{headers:trustedHeaders});
  const response=path.startsWith('/_next/static/') || path === '/favicon.svg' ? await env.ASSETS.fetch(request) : await handler.fetch(trustedRequest,env,ctx);
  const safe=new Response(response.body,response);
  if(!publicRedirect) safe.headers.set('Cache-Control','no-store');
  safe.headers.set('X-Content-Type-Options','nosniff');
  safe.headers.set('X-Frame-Options','DENY');
  return safe;
 }
};

