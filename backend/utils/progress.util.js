const { User } = require('../models');
const { evaluateBadges } = require('./badgeEngine');
const progressStore = require('./progressStore');

// Hem normal ders tamamlamada (user.controller.js#addProgress) hem de canlı oyun bitişinde
// (sockets/index.js) kullanılan ortak "ilerleme ekle + rozet değerlendir" adımı.
// Kayıt Progress koleksiyonuna eklenir; kullanıcı dokümanı yalnızca rozet kazanılırsa yazılır.
const appendProgressEntry = async (userId, entryFields) => {
  const user = await User.findById(userId);
  if (!user) return null;

  await progressStore.addEntry(user._id, {
    topicId: null,
    topicTitle: null,
    score: 0,
    exerciseGroup: 1,
    answers: [],
    assignmentId: null,
    source: 'lesson',
    category: null,
    completedAt: new Date(),
    ...entryFields,
  });

  const newlyAwardedBadges = await evaluateBadges(user);
  // Seviye atlama artık yalnızca seviye sınavıyla (exam.controller.js); alan eski istemciler için null kalır.
  return { user, newlyAwardedBadges, leveledUpTo: null };
};

module.exports = { appendProgressEntry };
