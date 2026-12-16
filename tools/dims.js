const fs = require('fs'), path = require('path');
const ROOT = 'D:\\吕栋晟 25280243\\交互\\最后防线_素材\\最后防线_素材\\Images';
function dims(f){ const b=fs.readFileSync(f); return {w:b.readUInt32BE(16), h:b.readUInt32BE(20)}; }
function walk(dir, out=[]){ for(const e of fs.readdirSync(dir,{withFileTypes:true})){ const full=path.join(dir,e.name); if(e.isDirectory()) walk(full,out); else if(/\.png$/i.test(e.name)) out.push(full);} return out; }
const files = walk(ROOT);
for(const f of files){ const d=dims(f); console.log(`${d.w}x${d.h}\t${path.relative(ROOT,f)}`); }
