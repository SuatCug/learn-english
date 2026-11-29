const mongoose = require('mongoose');
const { progressEntryDefinition } = require('./user.model');

// Kullanıcının ilerleme geçmişi: her tamamlanan alıştırma / canlı oyun bir kayıt.
// Önceden User.progress dizisinde tutuluyordu; dizi büyüdükçe her istekte tüm kullanıcı dokümanı
// okunup yazıldığı için (yük testi) ayrı koleksiyona taşındı. Alanlar eski diziyle birebir aynı.
const progressSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  ...progressEntryDefinition,
});

progressSchema.index({ userId: 1, completedAt: 1 });
progressSchema.index({ userId: 1, topicId: 1, exerciseGroup: 1, completedAt: -1 });
// Seri hatırlatma: dün/bugün çalışan kullanıcıları bulmak için.
progressSchema.index({ completedAt: 1 });

module.exports = mongoose.model('Progress', progressSchema);
