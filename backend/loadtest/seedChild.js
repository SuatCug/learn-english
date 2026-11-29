// Repodaki müfredatı (utils/seed.js) BELLEK-İÇİ test veritabanına yükler. Kilit önce yüklenir:
// MONGO_URI 127.0.0.1 değilse hiçbir bağlantı kurulmaz.
require('./guard');
require('../utils/seed.js');
