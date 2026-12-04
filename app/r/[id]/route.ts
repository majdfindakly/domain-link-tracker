import { getDb } from '../../../db';
import { links, visits } from '../../../db/schema';
import { and, eq, lt } from 'drizzle-orm';
import { classifyTraffic } from '../../../lib/traffic';
import { retentionMs } from '../../../lib/retention';

async function redirectLink(request: Request, context: {params:Promise<{id:string}>}, record:boolean) {
 const {id}=await context.params;
 const db=getDb();
 const link=await db.select().from(links).where(eq(links.id,id)).get();
 if(!link) return new Response('This link is no longer available.',{status:404,headers:{'Cache-Control':'no-store'}});
 if(record) {
  const agent=request.headers.get('user-agent')?.slice(0,500) || null;
  const traffic=classifyTraffic(agent,request.headers);
  const details=traffic==='likely_browser' && request.headers.has('x-tracker-visit-details')
   ? decodeURIComponent(request.headers.get('x-tracker-visit-details')!) : null;
  try {
   await db.batch([
    db.delete(visits).where(and(eq(visits.linkId,id),lt(visits.time,Date.now()-retentionMs))),
    db.insert(visits).values({id:crypto.randomUUID(),linkId:id,time:Date.now(),traffic,
     ip:traffic==='likely_browser' ? request.headers.get('cf-connecting-ip') : null,
     country:traffic==='likely_browser' ? request.headers.get('cf-ipcountry') : null,agent,details})
   ]);
  } catch { console.error('Visit recording failed; continuing redirect.'); }
 }
 return new Response(null,{status:302,headers:{Location:link.destination,'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex, nofollow'}});
}
export async function GET(request:Request,context:{params:Promise<{id:string}>}) { return redirectLink(request,context,true); }
export async function HEAD(request:Request,context:{params:Promise<{id:string}>}) { return redirectLink(request,context,false); }

