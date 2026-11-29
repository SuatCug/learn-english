// İlerleme taşıma yardımcısı (utils/progressStore.js): taşınırken sadece her alıştırmanın son denemesinin cevapları kalır.
const test = require('node:test');
const assert = require('node:assert/strict');
const { withoutOldAnswers } = require('../utils/progressStore');

const day = (n) => new Date(Date.UTC(2026, 0, n));
const ans = (v) => [{ questionId: 'q1', answer: v }];

test('withoutOldAnswers: her (konu, alıştırma) için yalnızca en son denemenin cevapları kalır', () => {
  const entries = [
    { topicId: 't1', exerciseGroup: 1, score: 60, completedAt: day(1), answers: ans('a') },
    { topicId: 't1', exerciseGroup: 1, score: 80, completedAt: day(3), answers: ans('b') },
    { topicId: 't1', exerciseGroup: 2, score: 90, completedAt: day(2), answers: ans('c') },
    { topicId: 't2', score: 70, completedAt: day(1), answers: ans('d') }, // exerciseGroup yok = 1
    { topicId: null, source: 'game', score: 50, completedAt: day(1), answers: ans('e') }, // canlı oyun: dokunulmaz
  ];
  const out = withoutOldAnswers(entries);
  assert.deepEqual(out.map((e) => e.answers), [[], ans('b'), ans('c'), ans('d'), ans('e')]);
  assert.deepEqual(out.map((e) => e.score), [60, 80, 90, 70, 50], 'puanlar ve satırlar korunur');
});

test('withoutOldAnswers: aynı tarihte dizide sonra gelen daha yeni sayılır', () => {
  const out = withoutOldAnswers([
    { topicId: 't1', exerciseGroup: 1, completedAt: day(1), answers: ans('a') },
    { topicId: 't1', exerciseGroup: 1, completedAt: day(1), answers: ans('b') },
  ]);
  assert.deepEqual(out.map((e) => e.answers), [[], ans('b')]);
});
