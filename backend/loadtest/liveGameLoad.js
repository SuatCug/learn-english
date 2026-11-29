// Canlı oyun (Socket.IO) yük testi: C sınıf aynı anda oyun oynar, her sınıfta S öğrenci.
// Ölçülenler: soket bağlanma süresi, game:join cevabı, game:question'ın öğrencilere ulaşma farkı
// (ilk ve son öğrenci arası), game:answer onay süresi, game:over'a ulaşma.
// Kullanım: node liveGameLoad.js [--url http://localhost:5055] [--classes 10] [--students 30] [--type quiz]
const fs = require('fs');
const path = require('path');
const { performance } = require('perf_hooks');
const { io } = require('socket.io-client');

const argv = (name, def) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : def;
};
const URL = argv('url', 'http://localhost:5055');
const CLASSES = Number(argv('classes', 10));
const STUDENTS = Number(argv('students', 30));
const TYPE = argv('type', 'quiz');
const RESULTS = path.join(__dirname, 'results');
const fixtures = JSON.parse(fs.readFileSync(path.join(RESULTS, 'fixtures.json'), 'utf8'));

const m = { login: [], connect: [], join: [], answerAck: [], questionSpread: [], questionLagFromFirst: [], overSpread: [], errors: [] };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const pct = (a, p) => {
  const s = [...a].sort((x, y) => x - y);
  return s.length ? Math.round(s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))]) : 0;
};

// --xff: her öğrenci farklı IP'den (ayrı telefon hattı); yoksa hepsi tek IP (okul Wi-Fi).
const XFF = process.argv.includes('--xff');
let ipSeq = 0;
const login = async (email) => {
  ipSeq += 1;
  const t0 = performance.now();
  const res = await fetch(`${URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(XFF && { 'X-Forwarded-For': `10.1.${Math.floor(ipSeq / 250)}.${(ipSeq % 250) + 1}` }) },
    body: JSON.stringify({ email, password: fixtures.password }),
  });
  m.login.push(performance.now() - t0);
  const json = await res.json();
  if (!json?.data?.token) throw new Error(`login ${res.status}`);
  return json.data.token;
};

const connect = (token) =>
  new Promise((resolve, reject) => {
    const t0 = performance.now();
    const s = io(URL, { auth: { token }, transports: ['websocket'], reconnection: false, timeout: 30000 });
    s.once('connect', () => {
      m.connect.push(performance.now() - t0);
      resolve(s);
    });
    s.once('connect_error', reject);
  });

const emit = (s, ev, payload) => new Promise((resolve) => s.timeout(30000).emit(ev, payload, (err, res) => resolve(err ? { ok: false, err: 'timeout' } : res)));

// Cevap gönderimi: seçmeli sorularda rastgele şık, Cümle Kur'da kelimeler sırasıyla, Eşleştir'de çiftler.
const answerFor = (q) => {
  if (q.kind === 'builder') return { answer: q.tokens ?? [] };
  if (q.kind === 'match') return { answer: (q.left ?? []).map((l, i) => [l, q.right?.[i]]) };
  return { optionIndex: Math.floor(Math.random() * (q.options?.length || 4)) };
};

const runClass = async (cls) => {
  const teacher = await connect(await login(cls.teacher));
  const created = await emit(teacher, 'game:create', { classroomId: cls.id, category: 'grammar', level: 'A1', gameType: TYPE });
  if (!created?.ok) throw new Error(`create: ${created?.message ?? created?.err}`);
  const { roomCode } = created;

  const students = await Promise.all(
    cls.students.slice(0, STUDENTS).map(async (email) => {
      const s = await connect(await login(email));
      const t0 = performance.now();
      const r = await emit(s, 'game:join', { roomCode, classroomId: cls.id });
      m.join.push(performance.now() - t0);
      if (!r?.ok) m.errors.push(`join: ${r?.message ?? r?.err}`);
      return s;
    })
  );

  // Her soru için: tüm öğrencilere ulaşma zamanları, sonra rastgele 1-6 sn içinde cevap.
  let questions = 0;
  const done = new Promise((resolve) => {
    let overCount = 0;
    let overFirst = 0;
    const arrivals = new Map(); // questionId -> [zamanlar]
    students.forEach((s) => {
      s.on('game:question', async (q) => {
        const now = performance.now();
        const list = arrivals.get(q.questionId) ?? [];
        list.push(now);
        arrivals.set(q.questionId, list);
        if (list.length === students.length) {
          m.questionSpread.push(Math.max(...list) - Math.min(...list));
          questions += 1;
        }
        await sleep(1000 + Math.random() * 5000);
        const t0 = performance.now();
        const r = await emit(s, 'game:answer', { roomCode, questionId: q.questionId, ...answerFor(q) });
        m.answerAck.push(performance.now() - t0);
        if (!r?.ok) m.errors.push(`answer: ${r?.err ?? 'not ok'}`);
      });
      s.on('game:over', () => {
        const now = performance.now();
        if (!overFirst) overFirst = now;
        overCount += 1;
        if (overCount === students.length) {
          m.overSpread.push(now - overFirst);
          resolve();
        }
      });
    });
  });

  const started = await emit(teacher, 'game:start', { roomCode });
  if (!started?.ok) throw new Error(`start: ${started?.message}`);
  await Promise.race([done, sleep(10 * 60 * 1000)]);
  [teacher, ...students].forEach((s) => s.close());
  return questions;
};

(async () => {
  const classes = fixtures.classes.slice(0, CLASSES);
  console.log(`${classes.length} sınıf x ${STUDENTS} öğrenci = ${classes.length * STUDENTS} oyuncu aynı anda, oyun: ${TYPE}`);
  const t0 = Date.now();
  const res = await Promise.allSettled(classes.map(runClass));
  const failed = res.filter((r) => r.status === 'rejected');
  failed.forEach((f) => m.errors.push(String(f.reason?.message ?? f.reason)));

  const row = (name, a) => ({ ölçüm: name, adet: a.length, p50: pct(a, 50), p95: pct(a, 95), p99: pct(a, 99), maks: pct(a, 100) });
  const table = [
    row('Giriş (login) ms', m.login),
    row('Soket bağlanma ms', m.connect),
    row('game:join cevabı ms', m.join),
    row('game:answer onayı ms', m.answerAck),
    row('Soru yayılımı (ilk-son öğrenci) ms', m.questionSpread),
    row('game:over yayılımı ms', m.overSpread),
  ];
  console.table(table);
  console.log(`Süre: ${Math.round((Date.now() - t0) / 1000)} sn, başarısız sınıf: ${failed.length}, hata: ${m.errors.length}`);
  if (m.errors.length) console.log('İlk hatalar:', [...new Set(m.errors)].slice(0, 5));
  const out = path.join(RESULTS, `live-${Date.now()}.json`);
  fs.writeFileSync(out, JSON.stringify({ classes: classes.length, students: STUDENTS, type: TYPE, table, errors: [...new Set(m.errors)] }, null, 2));
  console.log(`Rapor: ${out}`);
  process.exit(0);
})();
