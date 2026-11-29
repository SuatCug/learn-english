// CANLI sunucuya hafif, SALT-OKUNUR ölçüm: sadece herkese açık GET uçları, kısa süre, düşük eşzamanlılık.
// Hiçbir hesap açmaz, hiçbir şey yazmaz.
// Kullanım: node prodProbe.js [--base https://learn-english-fra.onrender.com/api] [--conc 1,5,10,20] [--secs 10]
const { performance } = require('perf_hooks');

const argv = (n, d) => {
  const i = process.argv.indexOf(`--${n}`);
  return i > 0 ? process.argv[i + 1] : d;
};
const BASE = argv('base', 'https://learn-english-fra.onrender.com/api');
const CONC = argv('conc', '1,5,10,20').split(',').map(Number);
const SECS = Number(argv('secs', 10));
const pct = (a, p) => {
  const s = [...a].sort((x, y) => x - y);
  return Math.round(s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))] ?? 0);
};
const get = async (url) => {
  const t0 = performance.now();
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(90000) });
    const body = await r.json().catch(() => null);
    return { ms: performance.now() - t0, status: r.status, body };
  } catch (e) {
    return { ms: performance.now() - t0, status: e.name };
  }
};

(async () => {
  const wake = await get(`${BASE.replace(/\/api$/, '')}/`);
  console.log(`İlk istek (soğuk başlangıç olabilir): ${Math.round(wake.ms)} ms, durum ${wake.status}`);
  const list = await get(`${BASE}/topics?category=grammar&level=A1`);
  const topics = list.body?.data?.topics ?? [];
  console.log(`Konu listesi: ${Math.round(list.ms)} ms, ${topics.length} konu`);
  const urls = [`${BASE}/topics?category=grammar&level=A1`, ...topics.slice(0, 10).map((t) => `${BASE}/topics/${t._id}/questions`)];
  const rows = [];
  for (const c of CONC) {
    const times = [];
    const bad = {};
    const until = performance.now() + SECS * 1000;
    await Promise.all(
      Array.from({ length: c }, async () => {
        while (performance.now() < until) {
          const r = await get(urls[Math.floor(Math.random() * urls.length)]);
          times.push(r.ms);
          if (r.status !== 200) bad[r.status] = (bad[r.status] ?? 0) + 1;
        }
      })
    );
    rows.push({
      eşzamanlı: c,
      istek: times.length,
      'istek/sn': +(times.length / SECS).toFixed(1),
      p50: pct(times, 50),
      p95: pct(times, 95),
      maks: pct(times, 100),
      hatalar: JSON.stringify(bad),
    });
    await new Promise((r) => setTimeout(r, 2000));
  }
  console.table(rows);
})();
