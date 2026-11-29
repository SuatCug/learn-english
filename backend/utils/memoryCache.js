// Basit bellek-içi önbellek (tek sunucu örneği için). Nadiren değişen ve çok sık istenen veriler
// (konu listeleri, ders soruları, haftalık sıralama) her istekte veritabanına sorulmasın diye.
// Değerler istekler arasında paylaşılır: çağıranlar dönen nesneleri DEĞİŞTİRMEMELİ.
const store = new Map(); // key -> { at, ttl, value }
const inflight = new Map(); // key -> Promise (aynı anda gelen istekler tek sorgu bekler)

const cached = async (key, ttlMs, loader) => {
  const hit = store.get(key);
  if (hit && Date.now() - hit.at < hit.ttl) return hit.value;
  if (inflight.has(key)) return inflight.get(key);
  const p = (async () => {
    try {
      const value = await loader();
      // Bulunamayan kayıtlar (null) saklanmaz: rastgele kimliklerle önbellek şişirilemesin.
      if (value != null) store.set(key, { at: Date.now(), ttl: ttlMs, value });
      return value;
    } finally {
      inflight.delete(key);
    }
  })();
  inflight.set(key, p);
  return p;
};

// prefix verilirse sadece o önekle başlayan anahtarlar silinir (ör. 'content:').
const clearCache = (prefix = '') => {
  for (const key of store.keys()) if (key.startsWith(prefix)) store.delete(key);
};

// Süresi dolan kayıtlar arada bir temizlenir (bellek şişmesin).
setInterval(() => {
  const now = Date.now();
  for (const [key, v] of store) if (now - v.at >= v.ttl) store.delete(key);
}, 10 * 60 * 1000).unref();

module.exports = { cached, clearCache };
