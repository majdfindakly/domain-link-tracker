import test from 'node:test';
import assert from 'node:assert/strict';
import { createLinkInput, editLinkInput, destinationUrl, linkIdPattern } from '../lib/link-input.ts';
import { cleanupVisits, retentionMs } from '../lib/retention.ts';

test('custom names are normalized, bounded, and compatible with old IDs',()=>{
 const input={title:'Campaign',destination:'https://example.org/'};
 assert.equal(createLinkInput.parse({...input,slug:' Spring-Sale '}).slug,'spring-sale');
 assert.equal(createLinkInput.parse({...input,slug:''}).slug,'');
 assert.equal(linkIdPattern.test('0123456789abcdef'),true);
 for(const slug of ['ab','-sale','sale-','with space','a/b','a?b','a#b','a'.repeat(65),'café']) {
  assert.equal(createLinkInput.safeParse({...input,slug}).success,false,slug);
 }
 assert.equal(editLinkInput.safeParse({...input,slug:'changed'}).success,false);
});
test('create and edit use the same HTTPS destination restrictions',()=>{
 const origin='https://links.example.org/admin';
 assert.equal(destinationUrl('https://example.org/new?campaign=test',origin),'https://example.org/new?campaign=test');
 for(const url of ['http://example.org','javascript:alert(1)','https://user:pass@example.org','https://LINKS.example.org/r/abc'])assert.throws(()=>destinationUrl(url,origin));
});
test('scheduled cleanup binds a 30-day cutoff and propagates database errors',async()=>{
 let query,cutoff,ran=false;
 const db={prepare(sql){query=sql;return {bind(value){cutoff=value;return {async run(){ran=true;}};}};}};
 await cleanupVisits(db,1800000000000);
 assert.equal(query,'DELETE FROM visits WHERE time < ?');
 assert.equal(cutoff,1800000000000-retentionMs);
 assert.equal(ran,true);
 await assert.rejects(cleanupVisits(undefined));
 await assert.rejects(cleanupVisits({prepare(){throw new Error('DB unavailable');}}));
});
