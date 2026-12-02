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
} finally {
  assert.equal((await call('/api/links?id='+id,{method:'DELETE',headers:auth})).status,200);
}
console.log('Local smoke test passed: authentication, CSRF, redirects, HEAD, bot classification, trusted metadata, and deletion.');
