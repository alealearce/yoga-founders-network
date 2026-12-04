// Owner edit: what the schema lets through and what the checks refuse.
// Run: npx tsx --test tests/listing-edit.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ListingEditSchema, allowedImages, editReasons } from '../lib/listing-edit';

const listing = {
  name: 'Tarang Yoga Ashram & School',
  type: 'school',
  email: 'tarangyoga@gmail.com',
  website: 'https://tarangyogaschool.com',
  description: 'A traditional yoga school in Rishikesh offering 200 hour teacher training and retreats.',
  tagline: null,
};
const BASE = 'https://abc.supabase.co';
const own = (n: number) => `${BASE}/storage/v1/object/public/listing-images/submissions/${n}.jpg`;

test('schema strips fields an owner may not write', () => {
  const parsed = ListingEditSchema.parse({
    description: 'Hatha and vinyasa classes in a quiet studio.',
    name: 'Hijack', slug: 'x', type: 'studio', city: 'X', country: 'X', status: 'approved',
    owner_id: 'u', plan: 'premium', is_featured: true, is_verified: true,
    email: 'a@b.co', invite_token: 't',
  });
  assert.deepEqual(Object.keys(parsed), ['description']);
});

test('empty url becomes null; bad url is refused', () => {
  assert.equal(ListingEditSchema.parse({ website: '' }).website, null);
  assert.equal(ListingEditSchema.parse({ social_instagram: 'https://instagram.com/x' }).social_instagram, 'https://instagram.com/x');
  assert.equal(ListingEditSchema.safeParse({ website: 'javascript:alert(1)' }).success, false);
  assert.equal(ListingEditSchema.safeParse({ website: 'not a url' }).success, false);
  assert.equal(ListingEditSchema.safeParse({ website: 'https://a.co/' + 'x'.repeat(300) }).success, false);
});

test('yoga styles must be known labels', () => {
  assert.equal(ListingEditSchema.safeParse({ yoga_styles: ['Hatha'] }).success, true);
  assert.equal(ListingEditSchema.safeParse({ yoga_styles: ['Casino'] }).success, false);
});

test('allowedImages drops foreign urls, keeps order, dedupes, caps at 6', () => {
  const existing = ['https://old.example/a.jpg'];
  assert.deepEqual(
    allowedImages([own(2), 'https://evil.example/x.jpg', existing[0], own(2), own(1)], existing, BASE),
    [own(2), existing[0], own(1)]
  );
  const many = [1, 2, 3, 4, 5, 6, 7, 8].map(own);
  assert.equal(allowedImages(many, [], BASE).length, 6);
});

test('allowedImages tolerates a trailing newline in the base', () => {
  assert.deepEqual(allowedImages([own(1)], [], `${BASE}\n`), [own(1)]);
});

test('editReasons: normal description passes', () => {
  assert.deepEqual(
    editReasons(listing, ListingEditSchema.parse({ description: 'Small group hatha and yin classes for all levels, taught in English and Spanish.' })),
    []
  );
});

test('editReasons: two links and a spam word are refused', () => {
  const links = editReasons(listing, ListingEditSchema.parse({
    description: 'Yoga classes. See https://a.example and https://b.example for more about our studio.',
  }));
  assert.ok(links.some((r) => /more than one web link/.test(r)));
  const spam = editReasons(listing, ListingEditSchema.parse({
    description: 'Yoga studio that also offers cheap viagra and weight loss pills to every student.',
  }));
  assert.ok(spam.some((r) => /words a yoga listing should not need/.test(r)));
});

test('an emptied tagline, phone or address is stored as null, not an empty string', () => {
  const r = ListingEditSchema.parse({ tagline: '  ', phone: '', address: '' });
  assert.equal(r.tagline, null);
  assert.equal(r.phone, null);
  assert.equal(r.address, null);
});
