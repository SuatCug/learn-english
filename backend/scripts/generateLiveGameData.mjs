// Canlı oyunun Cümle Kur / Kelime Eşleştir / Doğru-Yanlış verisini (data/liveGameData.json) üretir.
// Kaynak: mobil uygulamanın ders açıklamaları (Oyun Merkezi aynı veriyi kullanıyor: src/lib/gameData.js).
// Mobil dosyalar uzantısız ESM import kullandığı için önce geçici bir klasöre .mjs olarak kopyalanır.
//
// Kullanım: node scripts/generateLiveGameData.mjs "<mobil-app>/src/lib"
// Veritabanına dokunmaz; yalnızca data/liveGameData.json dosyasını yeniden yazar.
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const libDir = process.argv[2];
if (!libDir) {
  console.error('Kullanım: node scripts/generateLiveGameData.mjs "<mobil-app>/src/lib"');
  process.exit(1);
}

const FILES = ['gameData', 'vocabularyExplanations', 'vocabularyLessons', 'grammarExplanations', 'grammarExplanationsB1', 'grammarExplanationsB2'];
const tmp = mkdtempSync(path.join(tmpdir(), 'live-game-data-'));
FILES.forEach((name) => {
  const src = readFileSync(path.join(libDir, `${name}.js`), 'utf8').replace(/from '\.\/([A-Za-z0-9]+)'/g, "from './$1.mjs'");
  writeFileSync(path.join(tmp, `${name}.mjs`), src);
});

const { vocabPairs, grammarSentences } = await import(pathToFileURL(path.join(tmp, 'gameData.mjs')).href);
const out = { vocab: {}, sentences: {} };
['A1', 'A2', 'B1', 'B2'].forEach((lv) => {
  out.vocab[lv] = vocabPairs(lv).map(({ en, tr }) => ({ en, tr }));
  out.sentences[lv] = grammarSentences(lv);
  console.log(lv, 'çift:', out.vocab[lv].length, 'cümle:', out.sentences[lv].length);
});

const target = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'liveGameData.json');
writeFileSync(target, JSON.stringify(out));
console.log('Yazıldı:', target);
