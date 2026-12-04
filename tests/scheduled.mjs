// Test the built Worker with an isolated, in-memory D1 database.
// Avoid Wrangler's local static-asset router: it does not forward scheduled events.
import { Miniflare } from 'miniflare';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
const password=crypto.randomUUID();
const runtime=new Miniflare({
 modules:['index.js',...readdirSync('dist/server',{recursive:true}).filter(f=>f.endsWith('.js') && f!=='index.js')].map(file=>({type:'ESModule',path:resolve('dist/server',file)})),modulesRoot:resolve('dist/server'),
 compatibilityDate:'2026-05-15',compatibilityFlags:['nodejs_compat'],
 d1Databases:{DB:'scheduled-test'},
 bindings:{ADMIN_PASSWORD:password},
 serviceBindings:{ASSETS:async()=>new Response('Not used by scheduled events')},
 unsafeTriggerHandlers:true,cf:false,
});
try {
 const db=await runtime.getD1Database('DB');
 for(const file of readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort()) {
  for(const statement of readFileSync('drizzle/'+file,'utf8').split(';').map(s=>s.replaceAll('--> statement-breakpoint','').trim()).filter(Boolean))await db.prepare(statement).run();
 }
 const request=()=>runtime.dispatchFetch('https://tracker.example.org/api/links',{method:'POST',headers:{Authorization:'Basic '+btoa('admin:'+password),Origin:'https://tracker.example.org','Content-Type':'application/json'},body:JSON.stringify({title:'Race test',slug:'race-test',destination:'https://example.org/'})});
 const duplicates=await Promise.all([request(),request()]);
 assert.deepEqual(duplicates.map(r=>r.status).sort(),[201,409],'Concurrent duplicate names must return a conflict');
 await db.prepare("DELETE FROM links WHERE id='race-test'").run();
 const now=Date.now();
 await db.prepare('INSERT INTO links (id,owner,title,destination,created) VALUES (?,?,?,?,?)').bind('sample-link','owner','Sample','https://example.org',now).run();
 for(const [id,age] of [['expired',31],['recent',29],['today',0]])await db.prepare('INSERT INTO visits (id,link_id,time,traffic) VALUES (?,?,?,?)').bind(id,'sample-link',now-age*86400000,'unknown').run();
 const result=await runtime.dispatchFetch('http://localhost/cdn-cgi/handler/scheduled?cron=0+3+*+*+*');
 assert.equal(result.status,200,await result.text());
 const rows=await db.prepare('SELECT id FROM visits ORDER BY id').all();
 assert.deepEqual(rows.results.map(r=>r.id),['recent','today']);
 assert.equal((await db.prepare('SELECT count(*) AS count FROM links').first()).count,1);
 assert.equal((await runtime.dispatchFetch('http://localhost/cdn-cgi/handler/scheduled')).status,200,'Cleanup is repeatable');
 console.log('Built Worker scheduled cleanup passed: expired visits removed, recent visits and links preserved.');
} finally {await runtime.dispose();}
