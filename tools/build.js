const fs = require('fs');
const path = require('path');

const SRC = 'D:\\吕栋晟 25280243\\交互\\最后防线_素材';
const SRC_JS = path.join(SRC, '最后防线.js');
const IMG_ROOT = path.join(SRC, '最后防线_素材', 'Images');
const AUD_ROOT = path.join(SRC, '最后防线_素材', 'Audios');
const OUT = 'D:\\吕栋晟 25280243\\交互\\最后防线_游戏';

const code = fs.readFileSync(SRC_JS, 'utf8');

// metadata frames
const metaMatch = code.match(/lib\.ssMetadata\s*=\s*\[\s*\{name:"[^"]+",\s*frames:\s*(\[\[.*?\]\])\s*\}\s*\]/s);
const frames = eval(metaMatch[1]);

// sprites
const blocks = code.split(/\(lib\./).slice(1);
const sprites = [];
for (const b of blocks) {
  const nameM = b.match(/^([A-Za-z0-9_一-龥]+)\s*=/);
  if (!nameM) continue;
  const name = nameM[1];
  if (/new cjs\.Sprite\(\)/.test(b)) {
    const gm = b.match(/gotoAndStop\((\d+)\)/);
    sprites.push({ name, frame: gm ? +gm[1] : -1 });
  }
}

// index all pngs with dims
function pngDims(f) { const b = fs.readFileSync(f); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) }; }
const all = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walk(full);
    else if (/\.png$/i.test(e.name)) all.push({ full, rel: path.relative(IMG_ROOT, full), ...pngDims(full) });
  }
})(IMG_ROOT);

const norm = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const byName = new Map();
for (const f of all) {
  const k = norm(path.basename(f.full, '.png'));
  if (!byName.has(k)) byName.set(k, []);
  byName.get(k).push(f);
}

// manual symbol -> relative image path
const MANUAL = {
  'youLose': 'Interact\\gameLose.png',
  '游戏背景': 'Interact\\backgrounds\\秋野防线 Harvest Plains Defense.png',
  'youWin': 'Interact\\gameWin.png',
  'mainMenu': 'Interact\\backgrounds\\主界面.png',
  'cardMC': 'Interact\\卡片背景.png',
  'blockMC': 'Interact\\block.png',
  'Sun': 'Interact\\sun.png',
};

function zombieFolder(name) {
  const isPunk = /^(Attack|Dead|Run)/.test(name) ? !name.endsWith('_1')
    : /^Walk/.test(name) ? name.endsWith('_1') : null;
  return isPunk === null ? null : (isPunk ? 'Punk_Zombie' : 'Normal_Zombie');
}

function resolve(s) {
  if (MANUAL[s.name]) return all.find(f => f.rel === MANUAL[s.name]) || null;
  if (s.name === '阴影') return null; // runtime placeholder

  // strip trailing _1 zombie suffix
  let baseName = s.name;
  if (/_(1)$/.test(s.name) && /^(Attack|Dead|Walk|Run)/.test(s.name)) baseName = s.name.slice(0, -2);
  let key = norm(baseName);
  let cands = byName.get(key) || [];
  if (cands.length === 0) {
    // try splitting bomb layer number
    const m = baseName.match(/^(bomb_\d+)_Layer(\d+)$/);
    if (m) {
      const alt = norm(`${m[1]}-Layer${m[2]}`);
      cands = byName.get(alt) || [];
    }
  }
  if (cands.length === 0) return null;
  if (cands.length === 1) return cands[0];

  // zombie disambiguate by folder
  const folder = zombieFolder(s.name);
  if (folder) {
    const hit = cands.find(c => c.rel.includes(folder));
    if (hit) return hit;
  }
  // dimension match against metadata
  const [, , mw, mh] = frames[s.frame] || [];
  if (mw) {
    const hit = cands.find(c => Math.abs(c.w - mw) <= 2 && Math.abs(c.h - mh) <= 2);
    if (hit) return hit;
  }
  // bomb: prefer _2 folder
  const b2 = cands.find(c => c.rel.includes('Bomb_cropped_small_2'));
  return b2 || cands[0];
}

// prepare output images dir
const imgOut = path.join(OUT, 'images');
fs.rmSync(imgOut, { recursive: true, force: true });
fs.mkdirSync(imgOut, { recursive: true });

const manifest = {};
const unresolved = [];
const used = new Set();

for (const s of sprites) {
  const f = resolve(s);
  if (!f) { unresolved.push(s); continue; }
  const ext = path.extname(f.full);
  const outName = `f${String(s.frame).padStart(3, '0')}${ext}`;
  fs.copyFileSync(f.full, path.join(imgOut, outName));
  manifest[s.frame] = { src: 'images/' + outName, w: f.w, h: f.h };
  used.add(f.full);
}

// audios
const audOut = path.join(OUT, 'audios');
fs.rmSync(audOut, { recursive: true, force: true });
fs.mkdirSync(audOut, { recursive: true });
for (const e of fs.readdirSync(AUD_ROOT)) {
  if (!/\.ogg$/i.test(e)) continue;
  let out = e;
  if (e === 'zombieGrowl2.ogg') out = 'punkZombieGrowl.ogg';
  fs.copyFileSync(path.join(AUD_ROOT, e), path.join(audOut, out));
}

// assets/remove.png
const assetOut = path.join(OUT, 'assets');
fs.mkdirSync(assetOut, { recursive: true });
const removeSrc = all.find(f => f.rel.endsWith('remove.png'));
if (removeSrc) fs.copyFileSync(removeSrc.full, path.join(assetOut, 'remove.png'));

fs.writeFileSync(path.join(OUT, 'js', 'frame-manifest.js'),
  'window.FRAME_MANIFEST = ' + JSON.stringify(manifest, null, 2) + ';\n');

console.log('resolved:', Object.keys(manifest).length, '/', frames.length);
console.log('unresolved:');
for (const u of unresolved) console.log('  ', u.frame, u.name);
