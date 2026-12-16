// New listings: every answer the form asks for must be kept.
// Run: npx tsx --test tests/listing-submit.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EMPTY_SUBMISSION, SubmitSchema, submissionRow, submitErrorMessage } from '../lib/listing-submit';

const BASE = 'https://abc.supabase.co';
const photo = `${BASE}/storage/v1/object/public/listing-images/submissions/1.jpg`;
const full = {
  name: 'Mina Yoga', type: 'school', email: 'mina@example.com', website: 'minayoga.com',
  phone: '+1 604 555 0123', address: '1 Main St', city: 'Online', country: 'Canada',
  description: 'Hatha classes.', yoga_styles: ['Hatha'], experience_levels: ['200hr'],
  languages: ['English'], yoga_alliance_id: 'RYS 200', images: [photo], price_range: '$$',
  social_instagram: '@mina', social_facebook: 'facebook.com/mina', social_youtube: 'mina',
  social_tiktok: '@mina', notes: 'Please call me first.',
  founder_story: { origin: 'A bad back.' }, story_opt_out: true,
};

test('the sample fills in every field the form has', () => {
  assert.deepEqual(Object.keys(full).sort(), Object.keys(EMPTY_SUBMISSION).sort());
});

test('no answer is lost between the form and the database', () => {
  const parsed = SubmitSchema.parse(full);
  const row = submissionRow(parsed, 'mina', `${BASE}\n`) as Record<string, unknown>;
  for (const key of Object.keys(EMPTY_SUBMISSION)) {
    assert.ok(key in parsed, `${key} is dropped by the schema`);
    if (key === 'notes') continue; // emailed to the team, no column
    const value = row[key];
    assert.ok(Array.isArray(value) ? value.length : value, `${key} is not saved`);
  }
  assert.equal(parsed.notes, full.notes);
  assert.equal(row.website, 'https://minayoga.com');
  assert.equal(row.social_facebook, 'https://facebook.com/mina');
  assert.deepEqual(row.experience_levels, ['200hr']);
});

test('the untouched optional fields are accepted as they are', () => {
  const r = SubmitSchema.safeParse({ ...EMPTY_SUBMISSION, name: 'Mina', type: 'teacher', email: 'a@b.co', city: 'Lima', country: 'Peru' });
  assert.equal(r.success, true);
});

test('a new listing can never arrive live, featured, verified or owned', () => {
  const row = submissionRow(SubmitSchema.parse({ ...full, status: 'approved', is_verified: true, is_featured: true, owner_id: 'x' }), 's', BASE);
  assert.deepEqual([row.status, row.is_verified, row.is_featured, row.owner_id], ['pending', false, false, null]);
});

test('bad website schemes are refused, photos from elsewhere dropped', () => {
  for (const website of ['javascript:alert(1)', 'data:text/html,x', 'not a site']) {
    assert.equal(SubmitSchema.safeParse({ ...full, website }).success, false, website);
  }
  assert.deepEqual(submissionRow(SubmitSchema.parse({ ...full, images: ['https://evil.example/x.jpg'] }), 's', BASE).images, []);
});

test('errors are sentences, not field codes', () => {
  const r = SubmitSchema.safeParse({ ...full, email: 'nope' });
  assert.ok(!r.success && /email address/.test(submitErrorMessage(r.error)));
});
