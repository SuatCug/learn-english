# Yük testi

Backend'in gerçek kodu, bu makinede RAM'de çalışan geçici bir MongoDB ile çalıştırılır.
`guard.js` 127.0.0.1 dışındaki her bağlantıyı reddeder; canlı Atlas DB'ye hiçbir şey yazılmaz.
Mail, Cloudinary ve Anthropic anahtarları boşaltılır.

```bash
cd backend/loadtest
npm install
node server.js --users 600 --classes 10 --students 30 --progress 120   # 1. terminal (--profile: CPU profili)
node httpLoad.js --stages 10,50,100,200 --duration 30                  # tek IP (okul Wi-Fi senaryosu)
node httpLoad.js --xff --stages 50,100,200 --duration 30               # her kullanıcı ayrı IP
node liveGameLoad.js --xff --classes 10 --students 30                  # canlı oyun (Socket.IO)
node analyzeProfile.js                                                 # --profile ile alınan profili özetler
node prodProbe.js                                                      # CANLI sunucuya hafif, salt-okunur GET ölçümü
```

`results/` içinde JSON raporları, `server-metrics.jsonl` (CPU, event loop gecikmesi, bellek) ve sunucu logu birikir.
Sunucuyu kapatmak için: `results/STOP` dosyası oluşturun (ya da Ctrl+C).
Rate limiter sayaçları bellekte tutulur; tek IP testinden sonra temiz ölçüm için sunucuyu yeniden başlatın.
