const { Topic } = require('../models');

const LEVEL_ORDER = ['A1', 'A2', 'B1', 'B2'];

// Seviye sınavının (istemcide) açılması için mevcut seviyede bitirilmesi gereken konu sayısı.
// Konular herhangi bir kategoriden sayılır (writing zorunlu değil; AI konuşmaları sayılmaz).
// Bir seviyede bundan daha az konu varsa hedef o seviyenin gerçek konu sayısına düşürülür.
const LEVEL_UP_TOPICS_REQUIRED = 50;

const getRequiredTopicCount = async (level) => {
  const totalAtLevel = await Topic.countDocuments({ level });
  return Math.min(LEVEL_UP_TOPICS_REQUIRED, totalAtLevel);
};

// Seviye atlama yalnızca seviye sınavıyla olur (exam.controller.js#submitExam).
// Geçilen sınav kullanıcının seviyesinde ya da üstündeyse, sınavın bir üst seviyesine geçirir.
// Kaydetmez — çağıran user.save() yapar. B2 en üst seviye: geçilse de atlama olmaz.
const levelUpAfterExam = (user, examLevel, passed) => {
  if (!passed) return null;
  const examIndex = LEVEL_ORDER.indexOf(examLevel);
  const nextLevel = LEVEL_ORDER[examIndex + 1];
  if (examIndex < 0 || !nextLevel) return null;
  if (LEVEL_ORDER.indexOf(user.level) > examIndex) return null;
  user.level = nextLevel;
  return nextLevel;
};

module.exports = { LEVEL_ORDER, LEVEL_UP_TOPICS_REQUIRED, getRequiredTopicCount, levelUpAfterExam };
