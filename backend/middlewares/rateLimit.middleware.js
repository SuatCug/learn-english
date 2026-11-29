const { rateLimit } = require('express-rate-limit');
const ApiError = require('../utils/apiError');

// İstek sınırları (rate limiting): kaba kuvvetle şifre denemeyi ve mail gönderen uçların kötüye
// kullanılmasını (Brevo kotası, spam şikâyeti) engeller. Hesap bazlı korumalar (kod deneme sayısı,
// 60 sn tekrar gönderme beklemesi) auth.controller.js'te ayrıca var; bunlar IP bazlı ek katman.
//
// Sınıf senaryosu: bir okulda tüm öğrenciler aynı IP'den gelebilir. Bu yüzden login sınırı IP + e-posta
// çiftine göre konur ve sadece başarısız denemeler sayılır; IP genelindeki sınırlar da cömert tutulur.
//
// Not: Canlıda backend bir proxy arkasındaysa (Render, Railway, Fly.io...) gerçek IP'yi okumak için
// index.js'teki 'trust proxy' ayarı gerekir; yoksa herkes aynı IP'den geliyor görünür.

const MINUTE = 60 * 1000;

const emailOf = (req) => String(req.body?.email ?? '').trim().toLowerCase();

const limiter = ({ windowMs, limit, message, key, skipSuccessfulRequests = false }) =>
  rateLimit({
    windowMs,
    limit,
    skipSuccessfulRequests,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    ...(key && { keyGenerator: key }),
    // Hata, uygulamanın normal hata formatında ({ success: false, message }) döner.
    handler: (req, res, next) => next(new ApiError(429, message)),
  });

const tooMany = (minutes) => `Çok fazla deneme yaptın. Lütfen ${minutes} dakika sonra tekrar dene.`;

// Sadece hatalı şifreleri (401) sayan sınır. express-rate-limit'in skipSuccessfulRequests'i her isteği
// gelir gelmez sayıp başarılı olunca geri aldığı için, aynı anda giren kalabalık bir sınıf (aynı okul IP'si)
// henüz cevabı dönmemiş istekler yüzünden 429 alıyor, 429 cevapları da "hatalı" sayılıp IP 15 dk kilitleniyordu
// (yük testi bulgusu). Burada sayaç yalnızca cevap 401 olunca artar; 429 ve diğer cevaplar sayılmaz.
const failureLimiter = ({ windowMs, limit, key, message }) => {
  const hits = new Map(); // anahtar -> { count, resetAt }
  setInterval(() => {
    const now = Date.now();
    for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
  }, windowMs).unref();

  return (req, res, next) => {
    const k = key(req);
    const now = Date.now();
    const entry = hits.get(k);
    if (entry && entry.resetAt > now && entry.count >= limit) {
      res.setHeader('Retry-After', Math.ceil((entry.resetAt - now) / 1000));
      return next(new ApiError(429, message));
    }
    res.on('finish', () => {
      if (res.statusCode !== 401) return;
      const t = Date.now();
      const cur = hits.get(k);
      if (!cur || cur.resetAt <= t) hits.set(k, { count: 1, resetAt: t + windowMs });
      else cur.count += 1;
    });
    next();
  };
};

// Login: aynı hesap için aynı IP'den 15 dakikada 10 hatalı deneme; IP genelinde 50 hatalı deneme.
const loginPerAccount = failureLimiter({
  windowMs: 15 * MINUTE,
  limit: 10,
  key: (req) => `${req.ip}|${emailOf(req)}`,
  message: tooMany(15),
});
const loginPerIp = failureLimiter({ windowMs: 15 * MINUTE, limit: 50, key: (req) => req.ip, message: tooMany(15) });

// Kayıt: her kayıt doğrulama maili gönderir. Aynı IP'den saatte 30 kayıt (bir sınıfın topluca kaydı sığar).
const register = limiter({ windowMs: 60 * MINUTE, limit: 30, message: tooMany(60) });

// Mail gönderen diğer uçlar (doğrulama mailini tekrar gönder, şifremi unuttum):
// aynı adres için saatte 5, aynı IP'den saatte 30.
const mailPerAccount = limiter({
  windowMs: 60 * MINUTE,
  limit: 5,
  key: (req) => `${req.ip}|${emailOf(req)}`,
  message: tooMany(60),
});
const mailPerIp = limiter({ windowMs: 60 * MINUTE, limit: 30, message: tooMany(60) });

// Kod/link doğrulama ve şifre sıfırlama: 15 dakikada 30 istek (hesap başına deneme sınırı ayrıca var).
const codeCheck = limiter({ windowMs: 15 * MINUTE, limit: 30, message: tooMany(15) });

// Google ile giriş: 15 dakikada 30 istek.
const google = limiter({ windowMs: 15 * MINUTE, limit: 30, message: tooMany(15) });

// AI ses üretimi (Talking, Piper TTS — sunucu CPU'su kullanır): kullanıcı başına 10 dakikada 100 istek.
const tts = limiter({
  windowMs: 10 * MINUTE,
  limit: 100,
  key: (req) => `user:${req.user?.id ?? req.ip}`,
  message: 'Çok fazla ses isteği gönderildi. Birkaç dakika sonra tekrar dene.',
});

module.exports = {
  login: [loginPerIp, loginPerAccount],
  register,
  mail: [mailPerIp, mailPerAccount],
  codeCheck,
  google,
  tts,
};
