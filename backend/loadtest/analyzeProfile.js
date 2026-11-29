// CPU profilini özetler: en çok CPU yiyen fonksiyonlar (self) ve backend dosyalarına göre toplam (inclusive).
const fs = require('fs');
const path = require('path');
const p = JSON.parse(fs.readFileSync(path.join(__dirname, 'results', 'server.cpuprofile'), 'utf8'));
const byId = new Map(p.nodes.map((n) => [n.id, n]));
const parent = new Map();
p.nodes.forEach((n) => (n.children || []).forEach((c) => parent.set(c, n.id)));
const dt = new Map();
for (let i = 0; i < p.samples.length; i++) dt.set(p.samples[i], (dt.get(p.samples[i]) || 0) + (p.timeDeltas[i] || 0));
const total = [...dt.values()].reduce((a, b) => a + b, 0);
const label = (n) => {
  const f = n.callFrame;
  const file = f.url.replace(/^file:\/\/\//, '').split(/[\/]/).slice(-2).join('/');
  return `${f.functionName || '(anon)'} ${file}:${f.lineNumber + 1}`;
};
const self = new Map();
const pkg = new Map();
const appIncl = new Map();
for (const [id, t] of dt) {
  const n = byId.get(id);
  self.set(label(n), (self.get(label(n)) || 0) + t);
  const m = n.callFrame.url.match(/node_modules[\/](@[^\/]+[\/][^\/]+|[^\/]+)/);
  const k = m ? m[1] : n.callFrame.url ? (n.callFrame.url.includes('backend') ? 'backend kodu' : 'node iç') : n.callFrame.functionName;
  pkg.set(k, (pkg.get(k) || 0) + t);
  const seen = new Set();
  for (let cur = id; cur; cur = parent.get(cur)) {
    const c = byId.get(cur);
    if (/backend[\/](controllers|utils|middlewares|services|sockets)[\/]/.test(c.callFrame.url) && c.callFrame.functionName) {
      const l = label(c);
      if (!seen.has(l)) { seen.add(l); appIncl.set(l, (appIncl.get(l) || 0) + t); }
    }
  }
}
const show = (title, m, n = 15) => {
  console.log(`\n${title}`);
  [...m].sort((a, b) => b[1] - a[1]).slice(0, n).forEach(([k, v]) => console.log(`${((v / total) * 100).toFixed(1).padStart(5)}%  ${k}`));
};
show('Pakete göre CPU (self)', pkg, 12);
show('En çok CPU yiyen fonksiyonlar (self)', self, 15);
show('Backend fonksiyonları (kendisi + çağırdıkları)', appIncl, 15);
