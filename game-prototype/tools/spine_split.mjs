// 驅動 Spine-AI-Generator 的流程：stage0 部件表由人工（Claude 看圖）提供，其餘用工具本身的程式
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'fs';
import { join, basename } from 'path';
const [,, TOOL, SRC, TABLE, OUT] = process.argv;
import { createRequire } from 'module'; const sharp = createRequire(join(TOOL,'package.json'))('sharp');
const { parseResponse } = await import(join(TOOL, 'server/ai/claude.js'));
const { cutImageParts } = await import(join(TOOL, 'server/api/cutter.js'));
const { buildBasePlate, basePlatePart } = await import(join(TOOL, 'server/api/baseplate.js'));
const { generateSkeleton, generateAnimations, exportToSpine } = await import(join(TOOL, 'server/api/generator.js'));
const t = JSON.parse(readFileSync(TABLE, 'utf8'));
const n = (v, d) => v / d;
const table = { parts: t.parts.map(p => ({
  name: p.name, parent: p.parent, depth: p.depth, occlusion_edges: p.occlusion_edges || [],
  bbox: { x: n(p.bbox[0], t.W), y: n(p.bbox[1], t.H), width: n(p.bbox[2], t.W), height: n(p.bbox[3], t.H) },
  pivot: { x: (p.pivot[0] - p.bbox[0]) / p.bbox[2], y: (p.pivot[1] - p.bbox[1]) / p.bbox[3] },
  polygon: p.polygon.map(([x, y]) => ({ x: x / t.W, y: y / t.H }))
})) };
const meta = await sharp(SRC).metadata();
const analysis = parseResponse({ content: [{ type: 'text', text: JSON.stringify(table) }] }, { width: meta.width, height: meta.height });
const name = basename(SRC).replace(/\.png$/i, '');
const imagesDir = join(OUT, name + '_temp', 'Image');
rmSync(join(OUT), { recursive: true, force: true }); mkdirSync(imagesDir, { recursive: true });
const cuts = await cutImageParts(SRC, analysis.parts, imagesDir, { margin: 2, bleed: 1, snap: true, samMasks: null, halo: false });
console.log('切圖', cuts.map(c => c.name + ' ' + JSON.stringify(c.bbox || c.window || '')).join('\n'));
// 補遮擋：沒有生圖模型金鑰，直接用工具自己的兜底（amodal.js fallbackFill：在被擋區內平滑填色）
const { fallbackFill } = await import(join(TOOL, 'server/api/amodal.js'));
for (const c of cuts) {
  const ep = c.path.replace(/\.png$/, '.erased.png');
  let em; try { em = await sharp(ep).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); } catch { continue; }
  const pt = await sharp(c.path).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const w = pt.info.width, h = pt.info.height;
  if (em.info.width !== w || em.info.height !== h) { console.log('補圖略過', c.name); continue; }
  const region = new Uint8Array(w * h); let k = 0;
  const poly = (t.parts.find(p => p.name === c.name) || {}).polygon;
  const ox = (c.bbox || {}).x || 0, oy = (c.bbox || {}).y || 0;
  const inPoly = (px, py) => { if (!poly) return true; let ins = false; for (let a = 0, b = poly.length - 1; a < poly.length; b = a++) { const [xa, ya] = poly[a], [xb, yb] = poly[b]; if ((ya > py) !== (yb > py) && px < (xb - xa) * (py - ya) / (yb - ya) + xa) ins = !ins; } return ins; };
  for (let i = 0; i < w * h; i++) { const x = i % w + ox + .5, y = ((i / w) | 0) + oy + .5; if (em.data[i * 4 + 3] >= 128 && inPoly(x, y)) { region[i] = 1; k++; } }
  const out = fallbackFill({ visible: pt.data, region, w, h });
  // 像素畫修飾（工具沒有這步）：補出來的顏色換成部件本身最常見的 12 種顏色裡最接近的，貼著外面透明處的補色改成描邊色，免得轉動時露出一塊糊的色塊
  const cnt = new Map();
  for (let i = 0; i < w * h; i++) if (!region[i] && pt.data[i * 4 + 3] >= 200) { const key = (pt.data[i * 4] >> 3) << 10 | (pt.data[i * 4 + 1] >> 3) << 5 | (pt.data[i * 4 + 2] >> 3); const e = cnt.get(key) || { n: 0, c: [pt.data[i * 4], pt.data[i * 4 + 1], pt.data[i * 4 + 2]] }; e.n++; cnt.set(key, e); }
  const pal = [...cnt.values()].sort((a, b) => b.n - a.n).slice(0, 12).map(e => e.c);
  const ink = [...cnt.values()].map(e => e.c).sort((a, b) => (a[0] + a[1] + a[2]) - (b[0] + b[1] + b[2]))[0] || [40, 30, 30];
  for (let i = 0; i < w * h; i++) {
    if (!region[i] || pt.data[i * 4 + 3] >= 128) continue;
    const x = i % w, y = (i / w) | 0;
    const edge = [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].some(([a, b]) => a < 0 || b < 0 || a >= w || b >= h || (out[(b * w + a) * 4 + 3] < 128));
    let best = ink;
    if (!edge && pal.length) { let bd = 1e9; for (const c of pal) { const d = (c[0] - out[i * 4]) ** 2 + (c[1] - out[i * 4 + 1]) ** 2 + (c[2] - out[i * 4 + 2]) ** 2; if (d < bd) { bd = d; best = c; } } }
    out[i * 4] = best[0]; out[i * 4 + 1] = best[1]; out[i * 4 + 2] = best[2];
  }
  await sharp(out, { raw: { width: w, height: h, channels: 4 } }).png().toFile(c.path + '.tmp');
  const { renameSync } = await import('fs'); renameSync(c.path + '.tmp', c.path);
  console.log('補遮擋（兜底填色）', c.name, k + 'px');
}
const base = await buildBasePlate(SRC, cuts, imagesDir, { bleed: 1, onLog: m => console.log(m) });
if (base) cuts.unshift(base);
const parts = base ? [basePlatePart(meta.width, meta.height), ...analysis.parts] : analysis.parts;
const skeleton = generateSkeleton({ ...analysis, parts }, '4.2', { imageSize: { width: meta.width, height: meta.height }, density: 8, skin: true });
generateAnimations(skeleton);
writeFileSync(join(OUT, name + '.raw.json'), JSON.stringify(skeleton, null, 1));
const r = await exportToSpine(skeleton, join(OUT, name), name, { target: 'spine-4.2', cutResults: cuts, imagesDir });
console.log('匯出', JSON.stringify(r && Object.keys(r)));
// 原型用的精簡骨架（rig）：每個部件的圖、在原圖的位置、關節點、父部件、前後順序
const rig = { src: name, w: meta.width, h: meta.height, parts: analysis.parts.slice().sort((a, b) => a.depth - b.depth).map(p => {
  const c = cuts.find(k => k.name === p.name), tp = t.parts.find(k => k.name === p.name);
  return { n: p.name, p: p.parent || null, x: c.bbox.x, y: c.bbox.y, w: c.bbox.width, h: c.bbox.height, px: tp.pivot[0], py: tp.pivot[1] };
}) };
writeFileSync(join(OUT, 'rig.json'), JSON.stringify(rig));
console.log('rig', JSON.stringify(rig));
