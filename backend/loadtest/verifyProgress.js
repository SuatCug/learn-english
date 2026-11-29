// İlerleme geçmişinin Progress koleksiyonuna taşınmasını uçtan uca doğrular (test sunucusu açıkken).
// Test kullanıcıları server.js'te ESKİ biçimde (User.progress dizisi) oluşturulur; sunucu açılışında taşınırlar.
// Kullanım: node verifyProgress.js [--base http://localhost:5055/api]
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const i = process.argv.indexOf('--base');
const B = i > 0 ? process.argv[i + 1] : 'http://localhost:5055/api';
const fixtures = JSON.parse(fs.readFileSync(path.join(__dirname, 'results', 'fixtures.json'), 'utf8'));

const req = async (method, url, { token, body } = {}) => {
  const res = await fetch(B + url, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json();
  return { status: res.status, json, size: JSON.stringify(json).length };
};

(async () => {
  const login = await req('POST', '/auth/login', { body: { email: fixtures.users[5].email, password: fixtures.password } });
  assert.equal(login.status, 200);
  const token = login.json.data.token;
  assert.equal(login.json.data.user.progress, undefined, 'giriş yanıtı geçmişi taşımaz');

  const full = await req('GET', '/users/me', { token });
  const slim = await req('GET', '/users/me?answers=0', { token });
  const p = full.json.data.user.progress;
  console.log(`/users/me (eski istemciler, web): ${p.length} kayıt, ${full.size} bayt`);
  console.log(`/users/me?answers=0 (yeni mobil): ${slim.json.data.user.progress.length} kayıt, ${slim.size} bayt`);
  assert.equal(p.length, 120, 'eski 120 kayıt taşındı');
  assert.ok('answers' in p[0], 'tam yanıtta cevaplar var');
  assert.ok(!('answers' in slim.json.data.user.progress[0]), 'hafif yanıtta cevap yok');
  assert.ok(p[0].topicId?._id && p[0].topicId.title && p[0].topicId.category, 'topicId konu bilgisiyle dolu');
  assert.ok(new Date(p[0].completedAt) <= new Date(p[p.length - 1].completedAt), 'eskiden yeniye sıralı');
  console.log('seri:', full.json.data.streak, '| biten konu:', full.json.data.user.completedTopicIds.length, '| seviye:', JSON.stringify(full.json.data.levelProgress));

  // Aynı anda iki istek: taşıma çift kayıt üretmemeli (başka bir kullanıcı, henüz taşınmamışsa).
  const other = await req('POST', '/auth/login', { body: { email: fixtures.users[7].email, password: fixtures.password } });
  const [a, b] = await Promise.all([
    req('GET', '/users/me?answers=0', { token: other.json.data.token }),
    req('GET', '/users/me?answers=0', { token: other.json.data.token }),
  ]);
  assert.equal(a.json.data.user.progress.length, 120);
  assert.equal(b.json.data.user.progress.length, 120);

  const topicId = p[p.length - 1].topicId._id;
  const answers = [{ questionId: '64b000000000000000000001', answer: 'x' }];
  const add = await req('POST', '/users/progress', { token, body: { topicId, score: 77, exerciseGroup: 2, answers } });
  assert.equal(add.status, 200);
  const latest = await req('GET', `/users/progress/latest?topicId=${topicId}&exerciseGroup=2`, { token });
  assert.equal(latest.json.data.entry.score, 77);
  assert.deepEqual(latest.json.data.entry.answers, answers);
  const after = await req('GET', '/users/me?answers=0', { token });
  assert.equal(after.json.data.user.progress.length, 121);

  // Sınıf ekranı (öğretmen): öğrenci listesi ve ödev sonuçları Progress'ten.
  const cls = fixtures.classes[0];
  if (cls) {
    const t = await req('POST', '/auth/login', { body: { email: cls.teacher, password: fixtures.password } });
    const room = await req('GET', `/classrooms/${cls.id}`, { token: t.json.data.token });
    assert.equal(room.status, 200);
    const s0 = room.json.data.classroom.students[0];
    assert.ok(s0.avgScore !== null && s0.lastActiveAt, 'öğrenci ortalaması ve son aktivite dolu');
    console.log(`sınıf: ${room.json.data.classroom.students.length} öğrenci, ilk öğrenci ort. ${s0.avgScore}`);
  }
  console.log('✅ Tüm kontroller geçti.');
})().catch((e) => {
  console.error('❌', e.message);
  process.exit(1);
});
