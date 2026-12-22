// The content files hold what the pages need. Run: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import listings from '../data/listings.json';
import posts from '../data/posts.json';

test('slugs are unique and every listing has a known type', () => {
  for (const rows of [listings, posts]) assert.equal(new Set(rows.map((r) => r.slug)).size, rows.length);
  const types = ['studio', 'teacher', 'school', 'retreat', 'product', 'workshop'];
  for (const l of listings) assert.ok(types.includes(l.type), l.slug);
});

test('no private column is in the files', () => {
  for (const key of ['invite_token', 'owner_id', 'stripe_customer_id', 'founder_story', 'generated_by']) {
    assert.ok(!listings.some((l) => key in l) && !posts.some((p) => key in p), key);
  }
});
