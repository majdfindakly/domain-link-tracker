// Run against `npm run preview` only. Uses a disposable link and local secret.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const base = 'http://127.0.0.1:8787';
const raw = readFileSync('.dev.vars','utf8').match(/^ADMIN_PASSWORD\s*=\s*(.+)$/m)?.[1]?.trim();
assert.ok(raw, 'Configure .dev.vars first');
const password = raw.replace(/^['"]|['"]$/g,'');
const auth = {Authorization:'Basic '+Buffer.from('admin:'+password).toString('base64'),Origin:base};
const call = (path, options={}) => fetch(base+path,{redirect:'manual',...options});
assert.equal((await call('/')).headers.get('location'), JSON.parse(readFileSync('wrangler.jsonc','utf8')).vars.ROOT_REDIRECT_URL);
assert.equal((await call('/admin')).status,401);
assert.equal((await call('/admin',{headers:auth})).status,200);
assert.equal((await call('/api/links',{method:'POST',headers:{Authorization:auth.Authorization}})).status,403);
const created = await call('/api/links',{method:'POST',headers:{...auth,'Content-Type':'application/json'},body:JSON.stringify({title:'Local smoke test',destination:'https://example.org/test'})});
assert.equal(created.status,201);
const {id} = await created.json();
try {
  assert.equal((await call('/r/'+id,{method:'HEAD'})).status,302);
  const headers={'user-agent':'Mozilla/5.0 Firefox/130.0','x-tracker-visit-details':encodeURIComponent('{"city":"forged"}')};
  const visit=await call('/r/'+id,{headers});
  assert.equal(visit.status,302);
  assert.equal(visit.headers.get('location'),'https://example.org/test');
  await call('/r/'+id,{headers:{'user-agent':'Discordbot/2.0'}});
  const data=await (await call('/api/links',{headers:auth})).json();
  const rows=data.visits.filter(v=>v.linkId===id);
  assert.equal(rows.length,2);
  assert.equal(rows.find(v=>v.traffic==='automated').ip,null);
  assert.notEqual(rows.find(v=>v.traffic==='likely_browser').details?.city,'forged');
  const updated=await call('/api/links?id='+id,{method:'PATCH',headers:{...auth,'Content-Type':'application/json'},body:JSON.stringify({title:'Updated title',destination:'https://example.org/updated'})});
  assert.equal(updated.status,200);
  assert.equal((await call('/r/'+id,{method:'HEAD'})).headers.get('location'),'https://example.org/updated');
  const after=await (await call('/api/links',{headers:auth})).json();
  assert.equal(after.visits.filter(v=>v.linkId===id).length,2,'Editing preserves existing analytics');
  assert.equal((await call('/api/links?id='+id,{method:'PATCH',headers:{Authorization:auth.Authorization,'Content-Type':'application/json'},body:JSON.stringify({title:'Bad origin',destination:'https://example.org/'})})).status,403);
  assert.equal((await call('/api/links?id='+id,{method:'PATCH',headers:{...auth,'Content-Type':'application/json'},body:JSON.stringify({title:'Unsafe',destination:'javascript:alert(1)'})})).status,400);
} finally {
  assert.equal((await call('/api/links?id='+id,{method:'DELETE',headers:auth})).status,200);
}
const slug='smoke-'+crypto.randomUUID().slice(0,8);
const createCustom=()=>call('/api/links',{method:'POST',headers:{...auth,'Content-Type':'application/json'},body:JSON.stringify({title:'Custom name',slug,destination:'https://example.org/custom'})});
try {
 const attempts=await Promise.all([createCustom(),createCustom()]);
 const replies=await Promise.all(attempts.map(async r=>{
 let body=await r.text();
 // Wrangler's local proxy may restart a concurrent request; retry only this infrastructure error.
 if(r.status===503 && body.includes('Your worker restarted mid-request')){r=await createCustom();body=await r.text();}
 return {status:r.status,body};
 }));
 assert.deepEqual(replies.map(r=>r.status).sort(),[201,409],JSON.stringify(replies));
 assert.equal((await call('/r/'+slug,{method:'HEAD'})).headers.get('location'),'https://example.org/custom');
 assert.equal((await call('/r/missing-custom-name',{method:'HEAD'})).status,404);
 assert.equal((await call('/api/links?id=missing-custom-name',{method:'PATCH',headers:{...auth,'Content-Type':'application/json'},body:JSON.stringify({title:'Missing',destination:'https://example.org/'})})).status,404);

} finally {
 await call('/api/links?id='+slug,{method:'DELETE',headers:auth});
}
console.log('Local smoke test passed: legacy/custom redirects, duplicate collisions, editing, auth/CSRF, and analytics preservation.');
