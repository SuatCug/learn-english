// data/listeningData.js'te olup veritabanında henüz olmayan Listening konularını ekler.
// seed.js'in aksine HİÇBİR ŞEYİ silmez veya güncellemez: aynı (başlık, kategori, seviye) konu varsa atlanır.
// Konu alanları ve sorular seed.js ile birebir aynı şekilde kurulur (transkript, ses ID'si, resim ID'si,
// Türkçe başlık, doğru cevabı dağıtılmış 5 çoktan seçmeli soru, exerciseGroup 1).
//
// Kullanım (backend klasöründen):
//   node scripts/addListeningTopics.js          -> prova: sadece ne ekleneceğini listeler, veritabanına yazmaz
//   node scripts/addListeningTopics.js --apply  -> eksik konuları gerçekten ekler
//
// Önce ses ve resimler yüklenmiş olmalı: npm run generate:listening ve node utils/uploadTopicImages.js listening
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const { Topic, Question } = require('../models');
const { LISTENING_DATA, listeningAudioId, buildTranscript, withSpreadAnswers } = require('../data/listeningData');
const { TOPIC_TITLES_TR } = require('../data/topicTitlesTr');
const { topicImageId } = require('../data/topicImages');

const apply = process.argv.includes('--apply');

const run = async () => {
  await connectDB();
  const plan = [];

  for (const [level, items] of Object.entries(LISTENING_DATA)) {
    for (const [index, item] of items.entries()) {
      // eslint-disable-next-line no-await-in-loop
      const exists = await Topic.exists({ title: item.title, category: 'listening', level });
      if (!exists) plan.push({ level, index, item });
    }
  }

  if (!plan.length) {
    console.log('Eklenecek yeni Listening konusu yok; veritabanı güncel.');
    return;
  }

  console.log(`${apply ? 'Ekleniyor' : 'PROVA — eklenecek'}: ${plan.length} konu`);
  plan.forEach(({ level, item }) => console.log(`  ${level}  ${item.title}  (${item.questions.length} soru)`));

  if (!apply) {
    console.log('\nVeritabanına bir şey yazılmadı. Eklemek için: node scripts/addListeningTopics.js --apply');
    return;
  }

  for (const { level, index, item } of plan) {
    // eslint-disable-next-line no-await-in-loop
    const topic = await Topic.create({
      title: item.title,
      titleTr: TOPIC_TITLES_TR[item.title] ?? null,
      category: 'listening',
      level,
      description: 'Listen to the recording and choose the correct answer for each question.',
      passage: buildTranscript(item),
      audio: listeningAudioId(level, item.slug),
      image: topicImageId('listening', level, index, item.title),
    });
    // eslint-disable-next-line no-await-in-loop
    await Question.insertMany(
      withSpreadAnswers(item.questions).map(([title, options, correctAnswer, explanation]) => ({
        topicId: topic._id,
        level,
        exerciseGroup: 1,
        type: 'multiple-choice',
        title,
        options,
        correctAnswer,
        explanation,
      }))
    );
    console.log(`  ✓ ${level}  ${item.title}`);
  }
  console.log(`Bitti: ${plan.length} konu eklendi.`);
};

run()
  .catch((err) => {
    console.error('Hata:', err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
