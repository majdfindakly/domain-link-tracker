import { z } from 'zod';
import { getAdminUser } from '../../admin-auth';
import { getDb } from '../../../db';
import { links, visits } from '../../../db/schema';
import { and, eq, desc, lt, inArray } from 'drizzle-orm';
import { reportedTraffic } from '../../../lib/traffic';
import { readVisitDetails } from '../../../lib/visit-details';
const json = (v: unknown, status = 200) => Response.json(v, {status, headers: {'Cache-Control':'no-store'}});
export async function GET() {
 const user = await getAdminUser(); if (!user) return json({error:'Sign in required.'},401);
 const db = getDb();
 const mine = await db.select().from(links).where(eq(links.owner,user.userId)).orderBy(desc(links.created));
 if (!mine.length) return json({links:[], visits:[]});
 const ids = db.select({id:links.id}).from(links).where(eq(links.owner,user.userId));
 await db.delete(visits).where(and(inArray(visits.linkId,ids),lt(visits.time,Date.now()-30*86400000)));
 const history = await db.select().from(visits).where(inArray(visits.linkId,ids)).orderBy(desc(visits.time)).limit(2000);
 return json({links:mine.map(({owner,...l})=>l),visits:history.map(v=>({...v,traffic:reportedTraffic(v.traffic,v.agent),details:readVisitDetails(v.details)}))});
}
export async function POST(request: Request) {
 const user = await getAdminUser(); if (!user) return json({error:'Sign in required.'},401);
 if (request.headers.get('origin') !== new URL(request.url).origin) return json({error:'Invalid origin.'},403);
 let body; try { body = z.object({title:z.string().trim().min(1).max(100),destination:z.string().url().max(2048)}).parse(await request.json()); } catch {return json({error:'Enter a title and valid destination URL.'},400);}
 if (typeof body.title !== 'string' || !body.title.trim() || body.title.length>100) return json({error:'Enter a title of 1–100 characters.'},400);
 let url; try {url = new URL(body.destination);} catch {return json({error:'Enter a valid destination URL.'},400);}
 if (url.protocol !== 'https:' || url.username || url.password || url.hostname === new URL(request.url).hostname) return json({error:'Use an external HTTPS destination without credentials.'},400);
 const link = {id:crypto.randomUUID().replaceAll('-','').slice(0,16),owner:user.userId,title:body.title.trim(),destination:url.href,created:Date.now()};
 await getDb().insert(links).values(link); return json({id:link.id},201);
}
export async function DELETE(request: Request) {
 const user = await getAdminUser(); if (!user) return json({error:'Sign in required.'},401);
 if (request.headers.get('origin') !== new URL(request.url).origin) return json({error:'Invalid origin.'},403);
 const id = new URL(request.url).searchParams.get('id') || '';
 const db=getDb(); const found=await db.select().from(links).where(and(eq(links.id,id),eq(links.owner,user.userId))).get();
 if (!found) return json({error:'Link not found.'},404);
 await db.batch([db.delete(visits).where(eq(visits.linkId,id)),db.delete(links).where(and(eq(links.id,id),eq(links.owner,user.userId)))]);
 return json({ok:true});
}
