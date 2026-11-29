const mongoose = require('mongoose');
const { User, Progress } = require('../models');

// İlerleme geçmişi Progress koleksiyonunda tutulur (eskiden User.progress dizisi).
// Eski kayıtlar silinmeden, kullanıcı başına bir kez kopyalanır:
//  - kullanıcıya ait ilerleme ilk okunduğunda/yazıldığında (ensureMigrated),
//  - ayrıca sunucu açılınca arka planda tüm kullanıcılar için (migrateAllInBackground).
// User.progress dizisi geri dönüş için şimdilik yerinde bırakılır (select: false, hiç yüklenmez).

// Rozet/istatistik hesapları ve /users/me?answers=0 için gereken alanlar (cevaplar hariç).
const LIGHT_FIELDS = 'topicId topicTitle score source category exerciseGroup assignmentId completedAt';

// Taşınırken: her (konu, alıştırma) için yalnızca EN SON denemenin cevapları tutulur, eskilerinki boşaltılır
// ("Cevapları gör" sadece son denemeyi kullanır). Eşit tarihte dizideki sonraki kayıt daha yeni sayılır.
const withoutOldAnswers = (entries) => {
  const latest = new Map(); // "konu|alıştırma" -> dizideki indeks
  entries.forEach((p, i) => {
    if (!p.topicId) return;
    const key = `${p.topicId}|${p.exerciseGroup ?? 1}`;
    const prev = latest.get(key);
    if (prev === undefined || new Date(p.completedAt) >= new Date(entries[prev].completedAt)) latest.set(key, i);
  });
  const keep = new Set(latest.values());
  return entries.map((p, i) => (p.topicId && !keep.has(i) && p.answers?.length ? { ...p, answers: [] } : p));
};

const toObjectId = (id) => (id instanceof mongoose.Types.ObjectId ? id : new mongoose.Types.ObjectId(String(id)));

// Kullanıcının eski dizisini Progress'e kopyalar. findOneAndUpdate ile "sahiplenme" atomiktir:
// aynı anda gelen iki istekten yalnızca biri kopyalar (çift kayıt oluşmaz).
// Bu süreçte taşındığı bilinen kullanıcılar: her istekte veritabanına sorulmasın.
const migratedIds = new Set();

// Aynı kullanıcı için aynı anda gelen istekler, süren taşımanın bitmesini bekler (yarım geçmiş görmesin).
const inflight = new Map();

const ensureMigrated = (userId) => {
  const key = String(userId);
  if (migratedIds.has(key)) return Promise.resolve(false);
  if (!inflight.has(key)) inflight.set(key, migrateOne(userId, key).finally(() => inflight.delete(key)));
  return inflight.get(key);
};

const migrateOne = async (userId, key) => {
  const _id = toObjectId(userId);
  const claimed = await User.findOneAndUpdate(
    { _id, progressMigratedAt: { $exists: false } },
    { $set: { progressMigratedAt: new Date() } },
    { projection: { progress: 1 }, returnDocument: 'before' }
  ).lean();
  if (!claimed) {
    migratedIds.add(key); // zaten taşınmış (ya da kullanıcı yok)
    return false;
  }
  const legacy = claimed.progress ?? [];
  if (!legacy.length) {
    migratedIds.add(key);
    return true;
  }
  try {
    // Eski kayıtlar olduğu gibi (doğrulama/dönüştürme olmadan) kopyalanır: eksik alanlı eski bir satır yüzünden
    // kullanıcının geçmişi taşınamaz hâle gelmesin.
    await Progress.collection.insertMany(withoutOldAnswers(legacy).map((p) => ({ ...p, userId: _id })));
  } catch (err) {
    // Kopyalama yarıda kaldıysa: eklenenler silinir, işaret kaldırılır; bir sonraki istekte yeniden denenir.
    await Progress.deleteMany({ userId: _id });
    await User.updateOne({ _id }, { $unset: { progressMigratedAt: 1 } });
    throw err;
  }
  migratedIds.add(key);
  return true;
};

// Birden çok kullanıcı (sınıf listesi gibi): sadece henüz taşınmamış olanlar için.
const ensureMigratedMany = async (userIds) => {
  if (!userIds.length) return;
  const pending = await User.find({ _id: { $in: userIds }, progressMigratedAt: { $exists: false } })
    .select('_id')
    .lean();
  for (const u of pending) await ensureMigrated(u._id);
};

// Kullanıcının tüm kayıtları, eski sıra korunarak (en eski önce).
// answers: false → her denemedeki cevaplar gönderilmez (liste ekranları için çok daha hafif).
const listForUser = async (userId, { answers = true, populateTopic = false } = {}) => {
  await ensureMigrated(userId);
  let query = Progress.find({ userId: toObjectId(userId) })
    .select(answers ? '-userId -__v' : `${LIGHT_FIELDS} -_id`)
    .sort({ completedAt: 1, _id: 1 });
  // image: mobildeki 'son çalışılan dersler' kartları konu resmini buradan alır (TopicCard).
  if (populateTopic) query = query.populate({ path: 'topicId', select: 'title titleTr category level image', options: { lean: true } });
  return query.lean();
};

// Rozet motoru için hafif liste (utils/badgeEngine.js).
const loadStatsEntries = async (user) => listForUser(user._id, { answers: false });

// Birden çok kullanıcının hafif kayıtları: userId -> kayıtlar (sınıf ekranları).
const listForUsers = async (userIds) => {
  await ensureMigratedMany(userIds);
  const rows = await Progress.find({ userId: { $in: userIds } })
    .select(`${LIGHT_FIELDS} userId -_id`)
    .sort({ completedAt: 1 })
    .lean();
  const byUser = new Map(userIds.map((id) => [String(id), []]));
  rows.forEach((r) => byUser.get(String(r.userId))?.push(r));
  return byUser;
};

// Bir konunun (ve isteğe bağlı alıştırmanın) en son denemesi, cevaplarıyla ("Cevapları gör").
const latestForTopic = async (userId, topicId, exerciseGroup) => {
  await ensureMigrated(userId);
  const filter = { userId: toObjectId(userId), topicId: toObjectId(topicId) };
  if (exerciseGroup) filter.exerciseGroup = exerciseGroup;
  return Progress.findOne(filter).sort({ completedAt: -1, _id: -1 }).select('-userId -__v').lean();
};

const addEntry = async (userId, entry) => {
  await ensureMigrated(userId);
  const created = await Progress.create({ ...entry, userId: toObjectId(userId) });
  // Aynı alıştırmanın önceki denemelerinin cevapları artık kullanılmaz ("Cevapları gör" yalnızca son denemeyi
  // gösterir): yer kaplamasın diye boşaltılır. Puan, tarih ve satırın kendisi kalır.
  if (created.topicId) {
    await Progress.updateMany(
      {
        userId: created.userId,
        topicId: created.topicId,
        exerciseGroup: created.exerciseGroup,
        _id: { $ne: created._id },
        'answers.0': { $exists: true },
      },
      { $set: { answers: [] } }
    );
  }
  return created;
};

const removeForUser = (userId) => Progress.deleteMany({ userId: toObjectId(userId) });

// Sunucu açılınca: taşınmamış kullanıcıları sırayla, yavaşça taşır (canlı trafiği boğmasın).
const migrateAllInBackground = async ({ pauseMs = 50 } = {}) => {
  let migrated = 0;
  const failed = [];
  for (;;) {
    const batch = await User.find({ progressMigratedAt: { $exists: false }, _id: { $nin: failed } })
      .select('_id')
      .limit(100)
      .lean();
    if (!batch.length) break;
    for (const u of batch) {
      try {
        await ensureMigrated(u._id);
        migrated += 1;
      } catch (err) {
        failed.push(u._id); // bu turda tekrar denenmez; kullanıcı istek yapınca yeniden denenir
        console.error('İlerleme taşıma hatası:', String(u._id), err.message);
      }
      await new Promise((r) => setTimeout(r, pauseMs));
    }
  }
  if (migrated) console.log(`📦 ${migrated} kullanıcının ilerleme geçmişi Progress koleksiyonuna taşındı.`);
  return migrated;
};

module.exports = {
  ensureMigrated,
  ensureMigratedMany,
  listForUser,
  listForUsers,
  loadStatsEntries,
  latestForTopic,
  addEntry,
  removeForUser,
  migrateAllInBackground,
  withoutOldAnswers,
};
