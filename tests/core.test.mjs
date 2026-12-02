import test from 'node:test';
import assert from 'node:assert/strict';
import { validAdmin } from '../lib/admin-auth.ts';
import { classifyTraffic } from '../lib/traffic.ts';
import { collectVisitDetails, browserDetails } from '../lib/visit-details.ts';
import { rootDestination } from '../lib/config.ts';

const browser = 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_7 like Mac OS X) Version/16.6 Mobile/15E148 Safari/604.1';
test('admin access fails closed and requires matching credentials', async () => {
  const password = 'test-only-password-not-for-deployment';
  assert.equal(await validAdmin(null, password), false);
  assert.equal(await validAdmin('Basic !!!', password), false);
  assert.equal(await validAdmin('Basic ' + btoa('admin:' + password)), false);
  assert.equal(await validAdmin('Basic ' + btoa('admin:' + password), password), true);
  assert.equal(await validAdmin('Basic ' + btoa('other:' + password), password), false);
  assert.equal(await validAdmin('Basic ' + btoa('admin:wrong'), password), false);
});
test('preview bots and prefetch do not count as likely browsers', () => {
  assert.equal(classifyTraffic(browser), 'likely_browser');
  assert.equal(classifyTraffic(browser + ' Discordbot/2.0'), 'automated');
  assert.equal(classifyTraffic(browser, new Headers({'sec-purpose':'prefetch'})), 'automated');
  assert.equal(classifyTraffic(null), 'unknown');
  assert.equal(classifyTraffic('curl/8'), 'unknown');
});
test('metadata discards private referrer components and bounds edge fields', () => {
  const details = collectVisitDetails(new Request('https://links.example.com/r/test', {headers:{referer:'https://example.org/private?token=secret#private','accept-language':'en-GB,en;q=0.9','user-agent':browser}}), {city:'a'.repeat(500),asn:9009});
  assert.equal(details.referrer, 'example.org');
  assert.equal(details.language, 'en-GB');
  assert.equal(details.city.length, 200);
  assert.equal(details.asn, 9009);
  assert.equal(details.deviceName, 'iPhone');
  assert.equal(browserDetails(null).deviceName, 'Unknown device');
});
test('root redirect rejects unsafe or looping destinations', () => {
  assert.equal(rootDestination('https://example.org/path'), 'https://example.org/path');
  for (const value of ['http://example.org','javascript:alert(1)','https://user:pass@example.org','not a url']) assert.throws(() => rootDestination(value));
  assert.throws(() => rootDestination('https://links.example.com/', 'https://links.example.com/'));
});
