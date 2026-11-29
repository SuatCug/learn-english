// Backend'i olduğu gibi çalıştırır ama veritabanı bu makinedeki geçici bir MongoDB'dir (RAM'de).
// Sırası: bellek DB başlat -> müfredatı yükle -> test kullanıcıları/sınıflar oluştur -> index.js.
// Kullanım: node server.js [--users 600] [--classes 10] [--students 30] [--progress 120] [--port 5055]
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');
const { monitorEventLoopDelay } = require('perf_hooks');
const { MongoMemoryServer } = require('mongodb-memory-server');

const arg = (name, def) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? Number(process.argv[i + 1]) : def;
};
const USERS = arg('users', 600);
const CLASSES = arg('classes', 10);
const STUDENTS = arg('students', 30);
const PROGRESS = arg('progress', 120); // kullanıcı başına mevcut ilerleme kaydı (dokümanı büyütür)
const PORT = arg('port', 5055);
const RESULTS = path.join(__dirname, 'results');
fs.mkdirSync(RESULTS, { recursive: true });

(async () => {
  const mem = await MongoMemoryServer.create({ instance: { ip: '127.0.0.1' } });
  const uri = mem.getUri('learn_english_loadtest');
  process.env.MONGO_URI = uri;
  process.env.PORT = String(PORT);
  const { assertSafe } = require('./guard');
  assertSafe(uri);
  console.log('Bellek DB:', uri);

  console.log('Müfredat yükleniyor (utils/seed.js -> bellek DB)...');
  const seeded = spawnSync(process.execPath, [path.join(__dirname, 'seedChild.js')], {
    env: { ...process.env, MONGO_URI: uri },
    stdio: ['ignore', 'pipe', 'pipe'],
    encoding: 'utf8',
  });
  const seedOut = `${seeded.stdout}\n${seeded.stderr}`.split('\n').filter((l) => /✅|❌|GUARD|Error/.test(l));
  console.log(seedOut.slice(-3).join('\n'));
  if (seeded.status !== 0) throw new Error('seed başarısız');

  // Test kullanıcıları doğrudan DB'ye yazılır (kayıt maili gitmesin). Hepsinin şifresi aynı.
  const bcrypt = require('../node_modules/bcryptjs');
  const mongoose = require('../node_modules/mongoose');
  await mongoose.connect(uri);
  const db = mongoose.connection.db;
  const hash = await bcrypt.hash('Test1234!', 10);
  const topics = await db
    .collection('topics')
    .find({}, { projection: { _id: 1, title: 1, category: 1, level: 1 } })
    .toArray();
  const levels = ['A1', 'A2', 'B1', 'B2'];
  const fakeProgress = (n) =>
    Array.from({ length: n }, (_, i) => {
      const t = topics[(i * 7) % topics.length];
      return {
        topicId: t._id,
        topicTitle: t.title,
        score: 60 + (i % 41),
        source: 'lesson',
        category: t.category,
        exerciseGroup: (i % 3) + 1,
        answers: [],
        assignmentId: null,
        completedAt: new Date(Date.now() - (n - i) * 3600 * 1000),
      };
    });
  const mkUser = (email, name, level) => ({
    _id: new mongoose.Types.ObjectId(),
    name,
    email,
    password: hash,
    hasPassword: true,
    role: 'user',
    level,
    emailVerified: true,
    badges: [],
    progress: fakeProgress(PROGRESS),
    examResults: [],
    language: 'tr',
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  const users = Array.from({ length: USERS }, (_, i) => mkUser(`lt${i}@loadtest.local`, `Yuk Test ${i}`, levels[i % 4]));
  const teachers = Array.from({ length: CLASSES }, (_, i) => mkUser(`lt-teacher${i}@loadtest.local`, `Ogretmen ${i}`, 'B2'));
  await db.collection('users').insertMany([...users, ...teachers]);
  const classes = teachers.map((t, c) => ({
    _id: new mongoose.Types.ObjectId(),
    name: `Sinif ${c}`,
    teacherId: t._id,
    joinCode: `LT${String(c).padStart(4, '0')}`,
    students: users.slice(c * STUDENTS, (c + 1) * STUDENTS).map((u) => u._id),
    createdAt: new Date(),
  }));
  if (CLASSES) await db.collection('classrooms').insertMany(classes);
  await mongoose.disconnect();

  fs.writeFileSync(
    path.join(RESULTS, 'fixtures.json'),
    JSON.stringify({
      password: 'Test1234!',
      users: users.map((u) => ({ email: u.email, level: u.level })),
      classes: classes.map((c, i) => ({
        id: String(c._id),
        teacher: teachers[i].email,
        students: users.slice(i * STUDENTS, (i + 1) * STUDENTS).map((u) => u.email),
      })),
      topics: topics.map((t) => ({ id: String(t._id), level: t.level, category: t.category })),
    })
  );
  console.log(`${USERS} kullanıcı (her birinde ${PROGRESS} ilerleme kaydı), ${CLASSES} sınıf x ${STUDENTS} öğrenci hazır.`);

  // Sunucu sağlığı: olay döngüsü gecikmesi (event loop lag), CPU, bellek; saniyede bir dosyaya.
  const h = monitorEventLoopDelay({ resolution: 10 });
  h.enable();
  let lastCpu = process.cpuUsage();
  let lastT = process.hrtime.bigint();
  const metricsFile = path.join(RESULTS, 'server-metrics.jsonl');
  fs.writeFileSync(metricsFile, '');
  setInterval(() => {
    const cpu = process.cpuUsage(lastCpu);
    const now = process.hrtime.bigint();
    const wallUs = Number(now - lastT) / 1000;
    lastCpu = process.cpuUsage();
    lastT = now;
    fs.appendFileSync(
      metricsFile,
      `${JSON.stringify({
        t: Date.now(),
        cpuPct: Math.round(((cpu.user + cpu.system) / wallUs) * 100),
        lagP50: +(h.percentile(50) / 1e6).toFixed(1),
        lagP99: +(h.percentile(99) / 1e6).toFixed(1),
        lagMax: +(h.max / 1e6).toFixed(1),
        rssMB: Math.round(process.memoryUsage().rss / 1048576),
      })}\n`
    );
    h.reset();
  }, 1000).unref();

  // morgan her isteği konsola yazar; ekranı boğmasın diye dosyaya yönlendirilir.
  const log = fs.createWriteStream(path.join(RESULTS, 'server.log'));
  const origWrite = process.stdout.write.bind(process.stdout);
  process.stdout.write = (chunk, ...rest) => {
    if (/🚀|GUARD|MongoDB/.test(String(chunk))) origWrite(chunk, ...rest);
    return log.write(chunk, ...rest);
  };
  require('../index.js');

  // --profile: CPU profili alınır; results/STOP dosyası oluşturulunca profil yazılıp sunucu kapanır
  // (Windows'ta dışarıdan SIGINT gönderilemediği için).
  let profiler = null;
  if (process.argv.includes('--profile')) {
    const inspector = require('inspector');
    profiler = new inspector.Session();
    profiler.connect();
    profiler.post('Profiler.enable', () => profiler.post('Profiler.start'));
  }
  const stopFile = path.join(RESULTS, 'STOP');
  if (fs.existsSync(stopFile)) fs.unlinkSync(stopFile);
  const stop = async () => {
    if (profiler) {
      await new Promise((resolve) =>
        profiler.post('Profiler.stop', (err, { profile }) => {
          if (!err) fs.writeFileSync(path.join(RESULTS, 'server.cpuprofile'), JSON.stringify(profile));
          resolve();
        })
      );
    }
    await mem.stop();
    process.exit(0);
  };
  setInterval(() => {
    if (fs.existsSync(stopFile)) {
      fs.unlinkSync(stopFile);
      stop();
    }
  }, 1000).unref();
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
