// Teacher pages: stock photos never stand in for a person, and a business is never called by a first name.
// Run: npx tsx --test tests/teachers.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { teacherFirstName, teacherPhoto } from '../lib/config/teachers';

test('a stock photo is never shown as the teacher', () => {
  const stock = 'https://images.unsplash.com/photo-1';
  assert.equal(teacherPhoto([stock]), null);
  assert.equal(teacherPhoto([stock, 'https://a.co/me.jpg']), 'https://a.co/me.jpg');
  assert.equal(teacherPhoto(null), null);
});

test('first names for people only', () => {
  assert.equal(teacherFirstName('Susan Horning'), 'Susan');
  assert.equal(teacherFirstName('Jyoti Kunwar'), 'Jyoti');
  for (const name of ['Fyra Yoga', 'Karma Me', 'Taichi Walking', 'Rishikesh Yogis Yogshala', 'Ana (anayoga.ca)',
    'The Healing Mat – Affordable Online Yoga Classes at Just ₹10 Per Day!', "Live Like A Lotus- Children's Yoga & Mindfulness",
    'Yoga with Dina (@yogakurchatov)', 'Heartway Yoga - Ana Brites', 'pokharayogaschoolandretreatcenter']) {
    assert.equal(teacherFirstName(name), null, name);
  }
});
