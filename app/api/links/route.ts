import { createLinkInput, editLinkInput, destinationUrl } from '../../../lib/link-input';
import { retentionMs } from '../../../lib/retention';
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
 await db.delete(visits).where(and(inArray(visits.linkId,ids),lt(visits.time,Date.now()-retentionMs)));
 const history = await db.select().from(visits).where(inArray(visits.linkId,ids)).orderBy(desc(visits.time)).limit(2000);
 return json({links:mine.map(({owner,...l})=>l),visits:history.map(v=>({...v,traffic:reportedTraffic(v.traffic,v.agent),details:readVisitDetails(v.details)}))});
}
export async function POST(request: Request) {
 const user = await getAdminUser(); if (!user) return json({error:'Sign in required.'},401);
 if (request.headers.get('origin') !== new URL(request.url).origin) return json({error:'Invalid origin.'},403);
 let body; try { body = createLinkInput.parse(await request.json()); } catch {return json({error:'Enter a title, HTTPS destination, and optional custom name (3–64 letters, numbers, or hyphens; no leading or trailing hyphen).'},400);}
 let destination; try { destination = destinationUrl(body.destination, request.url); } catch {return json({error:'Use an external HTTPS destination without credentials.'},400);}
 for (let attempt = 0; attempt < 3; attempt++) {
  const link = {id:body.slug || crypto.randomUUID().replaceAll('-','').slice(0,16),owner:user.userId,title:body.title,destination,created:Date.now()};
  const inserted = await getDb().insert(links).values(link).onConflictDoNothing().returning({id:links.id});
  if (inserted.length) return json({id:link.id},201);
  if (body.slug) return json({error:'That custom link name is already in use. Choose another.'},409);
 }
 return json({error:'Could not generate a unique link. Please retry.'},503);
}
export async function PATCH(request: Request) {
 const user = await getAdminUser(); if (!user) return json({error:'Sign in required.'},401);
 if (request.headers.get('origin') !== new URL(request.url).origin) return json({error:'Invalid origin.'},403);
 const id = new URL(request.url).searchParams.get('id') || '';
 let body; try { body = editLinkInput.parse(await request.json()); } catch {return json({error:'Enter a title and valid destination URL. The shared link name cannot be changed.'},400);}
 let destination; try { destination = destinationUrl(body.destination, request.url); } catch {return json({error:'Use an external HTTPS destination without credentials.'},400);}
 const updated = await getDb().update(links).set({title:body.title,destination}).where(and(eq(links.id,id),eq(links.owner,user.userId))).returning({id:links.id});
 return updated.length ? json({ok:true}) : json({error:'Link not found.'},404);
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
