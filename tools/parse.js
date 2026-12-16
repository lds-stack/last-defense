const fs = require('fs');
const path = require('path');

const SRC_JS = 'D:\\吕栋晟 25280243\\交互\\最后防线_素材\\最后防线.js';
const IMG_ROOT = 'D:\\吕栋晟 25280243\\交互\\最后防线_素材\\最后防线_素材\\Images';

const code = fs.readFileSync(SRC_JS, 'utf8');

// 1. metadata frames
const metaMatch = code.match(/lib\.ssMetadata\s*=\s*\[\s*\{name:"[^"]+",\s*frames:\s*(\[\[.*?\]\])\s*\}\s*\]/s);
if (!metaMatch) throw new Error('metadata not found');
const frames = eval(metaMatch[1]);
console.log('metadata frames:', frames.length);

// 2. split symbol blocks
const blocks = code.split(/\(lib\./).slice(1);
const sprites = []; // {name, frame}
const clips = [];
for (const b of blocks) {
  const nameM = b.match(/^([A-Za-z0-9_一-龥]+)\s*=/);
  if (!nameM) continue;
  const name = nameM[1];
  const isSprite = /new cjs\.Sprite\(\)/.test(b);
  const isClip = /new cjs\.MovieClip\(\)/.test(b);
  if (isSprite) {
    const gm = b.match(/gotoAndStop\((\d+)\)/);
    sprites.push({ name, frame: gm ? +gm[1] : -1 });
  } else if (isClip) {
    clips.push(name);
  }
}
console.log('direct sprites:', sprites.length, 'movieclips:', clips.length);

// 3. walk images
const imgMap = new Map(); // filename(no ext) -> rel path
function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walk(full);
    else if (/\.png$/i.test(e.name)) {
      const key = path.basename(e.name, path.extname(e.name));
      imgMap.set(key, path.relative(IMG_ROOT, full));
    }
  }
}
walk(IMG_ROOT);
console.log('loose pngs:', imgMap.size);

// 4. match
const matched = [];
const unmatched = [];
for (const s of sprites) {
  let file = imgMap.get(s.name);
  if (!file) {
    // fuzzy: replace Layer1 vs _Layer-1 style
    const alt = s.name.replace(/_/g, '');
    for (const [k, v] of imgMap) {
      if (k.replace(/_/g, '') === alt) { file = v; break; }
    }
  }
  if (file) matched.push({ ...s, file });
  else unmatched.push(s);
}
console.log('\n=== UNMATCHED SPRITES ===');
for (const u of unmatched) console.log(u.frame, u.name);
console.log('\n=== MATCHED count:', matched.length);

// frame -> file mapping
const frameMap = {};
for (const m of matched) frameMap[m.frame] = m.file;
fs.writeFileSync(path.join(__dirname, 'frameMap.json'), JSON.stringify({ frames, frameMap, unmatched: unmatched.map(u => ({ frame: u.frame, name: u.name })) }, null, 2));
console.log('\nframes covered:', Object.keys(frameMap).length, '/', frames.length);
