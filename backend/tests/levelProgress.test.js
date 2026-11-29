// Sınavla seviye atlama (utils/levelProgress.util.js#levelUpAfterExam) ve sınav kilidi hedefi.
const test = require('node:test');
const assert = require('node:assert/strict');
const { Topic } = require('../models');
const { levelUpAfterExam, getRequiredTopicCount, LEVEL_UP_TOPICS_REQUIRED } = require('../utils/levelProgress.util');

test('kendi seviyesinin sınavını geçen bir üst seviyeye geçer', () => {
  const user = { level: 'A1' };
  assert.equal(levelUpAfterExam(user, 'A1', true), 'A2');
  assert.equal(user.level, 'A2');
});

test('sınavı geçemeyen seviyesinde kalır', () => {
  const user = { level: 'A1' };
  assert.equal(levelUpAfterExam(user, 'A1', false), null);
  assert.equal(user.level, 'A1');
});

test('alt seviyenin sınavını geçmek seviyeyi düşürmez', () => {
  const user = { level: 'B1' };
  assert.equal(levelUpAfterExam(user, 'A1', true), null);
  assert.equal(user.level, 'B1');
});

test('üst seviyenin sınavını geçen o sınavın bir üstüne geçer; seviyesi olmayan da geçer', () => {
  const user = { level: 'A1' };
  assert.equal(levelUpAfterExam(user, 'A2', true), 'B1');
  const noLevel = { level: null };
  assert.equal(levelUpAfterExam(noLevel, 'A1', true), 'A2');
});

test('B2 en üst seviye: geçilse de atlama olmaz', () => {
  const user = { level: 'B2' };
  assert.equal(levelUpAfterExam(user, 'B2', true), null);
  assert.equal(user.level, 'B2');
});

test('sınav kilidi hedefi 50 konu; seviyede daha az konu varsa o sayıya iner', async (t) => {
  t.mock.method(Topic, 'countDocuments', async () => 120);
  assert.equal(await getRequiredTopicCount('A1'), LEVEL_UP_TOPICS_REQUIRED);
  t.mock.restoreAll();
  t.mock.method(Topic, 'countDocuments', async () => 40);
  assert.equal(await getRequiredTopicCount('B1'), 40);
});
