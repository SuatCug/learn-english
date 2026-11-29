// Bellek-içi önbellek (utils/memoryCache.js): süre, eşzamanlı istekler, null, önekle temizleme.
const test = require('node:test');
const assert = require('node:assert/strict');
const { cached, clearCache } = require('../utils/memoryCache');

test('cached: süre dolana kadar yükleyici tekrar çağrılmaz; aynı anda gelenler tek yükleme bekler', async () => {
  let calls = 0;
  const load = async () => { calls += 1; await new Promise((r) => setTimeout(r, 20)); return { n: calls }; };
  const [a, b] = await Promise.all([cached('t:a', 1000, load), cached('t:a', 1000, load)]);
  assert.equal(calls, 1);
  assert.equal(a, b);
  await cached('t:a', 1000, load);
  assert.equal(calls, 1);
});

test('cached: süresi dolunca yeniden yükler; null saklanmaz', async () => {
  let calls = 0;
  await cached('t:b', 10, async () => ++calls);
  await new Promise((r) => setTimeout(r, 20));
  await cached('t:b', 10, async () => ++calls);
  assert.equal(calls, 2);

  let nullCalls = 0;
  await cached('t:null', 1000, async () => { nullCalls += 1; return null; });
  await cached('t:null', 1000, async () => { nullCalls += 1; return null; });
  assert.equal(nullCalls, 2, 'bulunamayan kayıt önbelleğe alınmaz');
});

test('clearCache: sadece verilen önekle başlayanları siler; hata önbelleğe alınmaz', async () => {
  let x = 0;
  let y = 0;
  await cached('content:x', 1000, async () => ++x);
  await cached('other:y', 1000, async () => ++y);
  clearCache('content:');
  await cached('content:x', 1000, async () => ++x);
  await cached('other:y', 1000, async () => ++y);
  assert.deepEqual([x, y], [2, 1]);

  await assert.rejects(cached('t:err', 1000, async () => { throw new Error('db'); }));
  assert.equal(await cached('t:err', 1000, async () => 'ok'), 'ok');
});
