// The request form's checks. Run: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HONEYPOT, parseListingRequest, requestEmail } from '../lib/listing-request';

const good = { name: 'Test Studio', type: 'studio', city: 'Vancouver', country: 'Canada', link: 'example.com', email: 'a@example.com' };

test('a complete request passes, description optional', () => {
  const r = parseListingRequest(good);
  assert.ok(r.ok && !r.bot && r.request.description === '');
});

test('a filled honeypot is a bot', () => {
  const r = parseListingRequest({ [HONEYPOT]: '123' });
  assert.ok(r.ok && r.bot);
});

test('bad input is refused', () => {
  for (const bad of [null, [], {}, { ...good, type: 'spa' }, { ...good, email: 'nope' }, { ...good, name: 'x'.repeat(121) }, { ...good, description: 'x'.repeat(1001) }]) {
    assert.equal(parseListingRequest(bad).ok, false, JSON.stringify(bad));
  }
});

test('line breaks cannot reach the subject', () => {
  const r = parseListingRequest({ ...good, name: 'Test\r\nBcc: x@example.com' });
  assert.ok(r.ok && !r.bot && !/[\r\n]/.test(requestEmail(r.request).subject));
});
