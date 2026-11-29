// HTTP yük testi: N sanal kullanıcı (VU) aynı anda giriş yapar, sonra mobil uygulamadaki gibi gezinir.
//
// Senaryo (her VU):
//   1) Giriş fırtınası: tüm VU'lar aynı anda POST /auth/login (ders başında herkesin uygulamayı açması)
//   2) Döngü (düşünme süresiyle):
//      GET /users/me -> GET /topics?category&level -> GET /topics/:id/questions -> POST /topics/:id/check
//      -> POST /users/progress -> POST /games/results -> GET /games/results/me -> GET /games/leaderboard
//
// Kademeler: --stages 10,50,100,200 (eşzamanlı kullanıcı), her kademe --duration sn.
// Kullanım: node httpLoad.js [--base http://localhost:5055/api] [--stages 10,50,100,200] [--duration 30] [--think 1000]
const fs = require('fs');
const path = require('path');
const { performance } = require('perf_hooks');

const argv = (name, def) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : def;
};
const BASE = argv('base', 'http://localhost:5055/api');
const STAGES = argv('stages', '10,50,100,200').split(',').map(Number);
const DURATION_S = Number(argv('duration', 30));
const THINK_MS = Number(argv('think', 1000));
const XFF = process.argv.includes('--xff'); // her VU farklı IP (ayrı telefonlar); yoksa hepsi tek IP (okul Wi-Fi)
const RESULTS = path.join(__dirname, 'results');
const fixtures = JSON.parse(fs.readFileSync(path.join(RESULTS, 'fixtures.json'), 'utf8'));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// Ölçüm deposu: kademe -> uç -> süreler
let current;
const record = (name, ms, ok, status) => {
  const e = (current.endpoints[name] ??= { times: [], errors: 0, statuses: {} });
  e.times.push(ms);
  if (!ok) e.errors += 1;
  e.statuses[status] = (e.statuses[status] ?? 0) + 1;
};

const call = async (name, method, url, { token, body, ip } = {}) => {
  const t0 = performance.now();
  let status = 0;
  let json = null;
  try {
    const res = await fetch(`${BASE}${url}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'Accept-Language': 'tr',
        ...(token && { Authorization: `Bearer ${token}` }),
        ...(XFF && ip && { 'X-Forwarded-For': ip }),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(30000),
    });
    status = res.status;
    json = await res.json().catch(() => null);
  } catch (err) {
    status = err.name === 'TimeoutError' ? 'timeout' : 'neterr';
  }
  const ms = performance.now() - t0;
  const ok = typeof status === 'number' && status < 400;
  record(name, ms, ok, status);
  return { ok, status, json, ms };
};

const think = () => sleep(THINK_MS * (0.5 + Math.random()));

const userLoop = async (user, token, until) => {
  const cat = pick(['grammar', 'vocabulary', 'reading']);
  while (performance.now() < until) {
    await call('GET /users/me', 'GET', '/users/me?answers=0', { token });
    await think();
    const list = await call('GET /topics (liste)', 'GET', `/topics?category=${cat}&level=${user.level}`);
    const topics = list.json?.data?.topics ?? [];
    await think();
    if (!topics.length) continue;
    const topic = pick(topics);
    const q = await call('GET /topics/:id/questions', 'GET', `/topics/${topic._id}/questions`);
    const questions = (q.json?.data?.questions ?? []).filter((x) => (x.exerciseGroup ?? 1) === 1);
    await sleep(THINK_MS * 3); // dersi çözme süresi
    if (questions.length) {
      const answers = questions.map((x) => ({ questionId: x.id, answer: x.options?.[0] ?? 'test' }));
      const chk = await call('POST /topics/:id/check', 'POST', `/topics/${topic._id}/check`, { body: { answers } });
      await call('POST /users/progress', 'POST', '/users/progress', {
        token,
        body: { topicId: topic._id, score: chk.json?.data?.score ?? 50, exerciseGroup: 1, answers },
      });
    }
    await think();
    const total = 10;
    const correct = Math.floor(Math.random() * 11);
    await call('POST /games/results', 'POST', '/games/results', {
      token,
      body: {
        clientId: `lt-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
        type: pick(['quiz', 'match', 'builder', 'truefalse']),
        section: pick(['grammar', 'vocabulary', 'mixed']),
        level: user.level,
        total,
        correct,
        score: correct * 100,
        durationMs: 60000,
      },
    });
    await call('GET /games/results/me', 'GET', '/games/results/me', { token });
    await call('GET /games/leaderboard', 'GET', '/games/leaderboard?period=week', { token });
    await think();
  }
};

const pct = (sorted, p) => (sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))] : 0);

const readServerMetrics = (from, to) => {
  const file = path.join(RESULTS, 'server-metrics.jsonl');
  if (!fs.existsSync(file)) return null;
  const rows = fs
    .readFileSync(file, 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((l) => JSON.parse(l))
    .filter((r) => r.t >= from && r.t <= to);
  if (!rows.length) return null;
  const avg = (k) => Math.round(rows.reduce((s, r) => s + r[k], 0) / rows.length);
  const max = (k) => Math.max(...rows.map((r) => r[k]));
  return { cpuAvgPct: avg('cpuPct'), cpuMaxPct: max('cpuPct'), lagP99MaxMs: max('lagP99'), lagMaxMs: max('lagMax'), rssMaxMB: max('rssMB') };
};

const summarize = (stage) => {
  const rows = Object.entries(stage.endpoints).map(([name, e]) => {
    const s = [...e.times].sort((a, b) => a - b);
    return {
      uç: name,
      istek: s.length,
      hata: e.errors,
      p50: Math.round(pct(s, 50)),
      p95: Math.round(pct(s, 95)),
      p99: Math.round(pct(s, 99)),
      maks: Math.round(s[s.length - 1] ?? 0),
      durumlar: Object.entries(e.statuses).map(([k, v]) => `${k}:${v}`).join(' '),
    };
  });
  const total = rows.reduce((n, r) => n + r.istek, 0);
  return { rows, rps: +(total / stage.loopSeconds).toFixed(1) };
};

(async () => {
  const report = { base: BASE, think: THINK_MS, duration: DURATION_S, startedAt: new Date().toISOString(), stages: [] };
  const all = fixtures.users;
  for (const vus of STAGES) {
    if (vus > all.length) {
      console.log(`Atlandı: ${vus} VU > ${all.length} test kullanıcısı`);
      continue;
    }
    current = { vus, endpoints: {} };
    const users = all.slice(0, vus);
    console.log(`\n=== ${vus} eşzamanlı kullanıcı ===`);

    // 1) Giriş fırtınası: herkes aynı anda
    const t0 = Date.now();
    const loginStart = performance.now();
    const logins = await Promise.all(
      users.map((u) => call('POST /auth/login', 'POST', '/auth/login', { body: { email: u.email, password: fixtures.password }, ip: `10.0.${Math.floor(all.indexOf(u) / 250)}.${(all.indexOf(u) % 250) + 1}` }))
    );
    const loginWall = Math.round(performance.now() - loginStart);
    const tokens = logins.map((l) => l.json?.data?.token);
    console.log(`Giriş fırtınası: ${vus} giriş ${loginWall} ms'de bitti (başarılı: ${tokens.filter(Boolean).length})`);

    // 2) Kullanım döngüsü
    const loopStart = performance.now();
    const until = loopStart + DURATION_S * 1000;
    await Promise.all(users.map((u, i) => (tokens[i] ? sleep(Math.random() * THINK_MS).then(() => userLoop(u, tokens[i], until)) : null)));
    current.loopSeconds = Math.max(1, (performance.now() - loopStart) / 1000);
    const t1 = Date.now();

    const sum = summarize(current);
    const server = readServerMetrics(t0, t1);
    console.table(sum.rows);
    console.log(`Toplam ~${sum.rps} istek/sn | sunucu:`, server);
    report.stages.push({ vus, loginStormMs: loginWall, rps: sum.rps, server, endpoints: sum.rows });
    await sleep(3000); // kademe arası soğuma
  }
  const out = path.join(RESULTS, `http-${Date.now()}.json`);
  fs.writeFileSync(out, JSON.stringify(report, null, 2));
  console.log(`\nRapor: ${out}`);
})();
