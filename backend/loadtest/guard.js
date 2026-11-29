// GÜVENLİK KİLİDİ: mongoose sadece bu makinedeki bellek-içi test veritabanına bağlanabilir.
// .env'deki canlı Atlas adresine bağlanma denemesi anında hata fırlatır.
const mongoose = require('../node_modules/mongoose');

const SAFE = /^mongodb:\/\/127\.0\.0\.1:\d+\//;
const assertSafe = (uri) => {
  if (!SAFE.test(String(uri))) throw new Error(`GUARD: güvensiz MONGO_URI reddedildi (${String(uri).slice(0, 20)}...)`);
};
assertSafe(process.env.MONGO_URI);
const origConnect = mongoose.connect.bind(mongoose);
mongoose.connect = (uri, ...rest) => {
  assertSafe(uri);
  return origConnect(uri, ...rest);
};
const origCreate = mongoose.createConnection.bind(mongoose);
mongoose.createConnection = (uri, ...rest) => {
  assertSafe(uri);
  return origCreate(uri, ...rest);
};

// .env'deki gerçek anahtarların hiçbiri kullanılmasın (mail, Cloudinary, Anthropic).
// dotenv zaten tanımlı değişkenleri ezmez; boş değer vermek yeterli.
Object.assign(process.env, {
  NODE_ENV: process.env.NODE_ENV || 'production',
  JWT_SECRET: 'loadtest-secret',
  JWT_EXPIRES_IN: '1d',
  CLIENT_URL: '*',
  BREVO_API_KEY: '',
  BREVO_SENDER_EMAIL: '',
  GMAIL_USER: '',
  GMAIL_APP_PASSWORD: '',
  CLOUDINARY_CLOUD_NAME: '',
  CLOUDINARY_API_KEY: '',
  CLOUDINARY_API_SECRET: '',
  ANTHROPIC_API_KEY: '',
  STREAK_REMINDERS: 'off',
  PIPER_DIR: 'C:\\__no_piper__',
});

module.exports = { assertSafe };
