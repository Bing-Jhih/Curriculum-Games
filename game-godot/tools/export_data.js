// 從網頁原型 game-prototype/index.html 匯出 Godot 版用的兩份資料（Godot 版先不接後端，資料放本地）：
//   data/questions.json：本地題庫（每個單元各出 PER 題）和守關頭目結界的素養題
//   data/proto.json：原型設定區的數字（世界、怪物、地圖、戰場、卡牌），原型改了數字就重跑一次
// 用法（在 game-godot 資料夾）：node tools/export_data.js
// 做法：取出原型裡的出題程式（const R= 到 const UNITS=），每個單元各出 PER 題、依 sig 去重，
//      HTML 轉成 Godot RichTextLabel 用的 BBCode（分數寫成 3/8，選項是純文字）。
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const PER = 40;
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, '..', 'game-prototype', 'index.html'), 'utf8');
const a = html.indexOf('const R=(a,b)=>'), b0 = html.indexOf('const UNITS=');
const b = html.indexOf('\n', b0);
if (a < 0 || b0 < 0) throw new Error('找不到原型的出題程式');
const seg = html.match(/const UNIT_SEG=\{([\s\S]*?)\};/)[1];
const build = (html.match(/const BUILD='([^']+)'/) || [])[1] || '';
const code = 'const UNIT_SEG={' + seg + '};\n' + html.slice(a, b) + '\n;({UNITS,LIT,UNIT_SEG})';
const ctx = { document: { querySelector: () => null }, console };
const { UNITS, LIT, UNIT_SEG } = vm.runInNewContext(code, ctx);

const ent = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
function conv(s, plain) {
  if (s == null) return '';
  s = String(s);
  s = s.replace(/<span class="fr"><b>([^<]*)<\/b><i>([^<]*)<\/i><\/span>/g, '$1/$2');
  s = s.replace(/<br\s*\/?>/g, '\n');
  s = s.replace(/\[/g, '\u0001');
  s = s.replace(/<span class="ctx[^"]*">([\s\S]*?)<\/span>/g, plain ? '$1 ' : '\n[color=#2b5d8a]$1[/color]\n');
  s = s.replace(/<b>/g, plain ? '' : '[b]').replace(/<\/b>/g, plain ? '' : '[/b]');
  s = s.replace(/<[^>]+>/g, '');
  s = ent(s);
  s = s.replace(/\u0001/g, plain ? '[' : '[lb]');
  return s.replace(/\n{3,}/g, '\n\n').trim();
}
const sg = n => n < 0 ? '−' + (-n) : '' + n;
const fmt = x => sg(Math.round(x * 1000) / 1000);
function pack(q) {
  const o = { t: q.t, q: conv(q.q), ex: conv(q.ex), h: [conv(q.h1), conv(q.h2), conv(q.h3)].filter(x => x) };
  if (q.say) o.say = conv(q.say, true);
  if (q.t === 'c') { o.ch = q.ch.map(c => conv(c, true)); o.a = q.a; }
  else if (q.t === 'n') { o.a = q.a; o.unit = q.unit || ''; o.ans = (Number.isInteger(q.a) ? sg(q.a) : fmt(q.a)) + (q.unit ? ' ' + q.unit : ''); }
  else if (q.t === 'o') { o.a = q.a.slice(); o.ans = q.a.join(' '); }
  else throw new Error('不認得的題型 ' + q.t);
  return o;
}
const out = { source: 'game-prototype/index.html', build, per_unit: PER, units: {}, questions: {}, lit: {} };
let total = 0;
for (const key of Object.keys(UNITS)) {
  out.units[key] = UNITS[key].map(u => ({ id: u.id, name: u.name, code: u.code || '', seg: UNIT_SEG[u.id] || 5 }));
  for (const u of UNITS[key]) {
    const seen = new Set(), list = [];
    for (let i = 0; i < PER * 12 && list.length < PER; i++) {
      const q = u.gen();
      if (seen.has(q.sig)) continue;
      seen.add(q.sig);
      if (!q.h1 && u.h1) q.h1 = u.h1;
      if (!q.h2 && u.h2) q.h2 = u.h2;
      list.push(pack(q));
    }
    out.questions[u.id] = list; total += list.length;
  }
}
for (const key of Object.keys(LIT)) out.lit[key] = LIT[key].map(pack);
fs.writeFileSync(path.join(root, 'data', 'questions.json'), JSON.stringify(out));
// 原型設定區（const GAME= 到「設定結束」，加上地圖擺設 const TILE= 到 let F=null）照原樣跑一次，挑出 Godot 版用得到的
const s0 = html.indexOf('const GAME={'), s1 = html.indexOf('/* ================== 設定結束');
const t0 = html.indexOf('const TILE={'), t1 = html.indexOf('let F=null');
const cfg = vm.runInNewContext(html.slice(s0, s1) + '\n' + html.slice(t0, t1) + '\n;({GAME,WORLDS,UNIT_SEG,MON,FIELD,SPOT,MAPS,ISOART,FOBJ,TAC,CARD,DRIVES,CARDDEF,CSRC,TACS,PAGES})', {});
const proto = { source: 'game-prototype/index.html', build, GAME: cfg.GAME, WORLDS: cfg.WORLDS.filter(w => w.set && w.foes), MON: cfg.MON, FIELD: cfg.FIELD, SPOT: cfg.SPOT,
  MAPS: { town: cfg.MAPS.town, gear: cfg.MAPS.gear, tide: cfg.MAPS.tide }, ISOART: cfg.ISOART, FOBJ_TOWN: cfg.FOBJ.town, TAC: cfg.TAC, CARD: cfg.CARD, DRIVES: cfg.DRIVES, CARDDEF: cfg.CARDDEF, CSRC: cfg.CSRC, PAGES: cfg.PAGES };
fs.writeFileSync(path.join(root, 'data', 'proto.json'), JSON.stringify(proto, null, 1));
console.log(`匯出 ${Object.keys(out.questions).length} 個單元、${total} 題（原型 ${build}）`);
for (const k of Object.keys(out.questions)) if (out.questions[k].length < 10) console.log('  題數偏少：', k, out.questions[k].length);

// ---------- 自我檢查：匯出的資料 Godot 版讀得懂 ----------
let bad = 0;
const fail = m => { bad++; console.log('  ✗', m); };
for (const [id, list] of Object.entries(out.questions)) {
  if (!list.length) fail(id + ' 沒有題目');
  for (const q of list) {
    if (!q.q) fail(id + ' 有題目沒有題幹');
    if (q.t === 'c' && !(Number.isInteger(q.a) && q.a >= 0 && q.a < q.ch.length && q.ch.length >= 2)) fail(id + ' 選擇題答案位置不對');
    if (q.t === 'c' && new Set(q.ch).size !== q.ch.length) fail(id + ' 選擇題選項重複：' + q.ch.join('/'));
    if (q.t === 'n' && !Number.isFinite(q.a)) fail(id + ' 數字題答案不是數字');
    if (q.t === 'o' && !(Array.isArray(q.a) && q.a.length >= 2)) fail(id + ' 排句子題答案不對');
    if (/<[a-z\/]/i.test(JSON.stringify(q))) fail(id + ' 還有 HTML：' + q.q.slice(0, 40));
  }
}
for (const key of Object.keys(out.units)) if (out.units[key].length !== 5) fail(key + ' 單元數不是 5');
for (const c of proto.CARDDEF) { const key = (c.w === 'gear' ? 'm' : 'e') + '5'; if (!out.units[key][Math.min(c.u, out.units[key].length - 1)]) fail('卡 ' + c.id + ' 找不到單元'); }
for (const [k, rows] of Object.entries(proto.MAPS)) { const w = rows[0].length; if (rows.some(r => r.length !== w)) fail('地圖 ' + k + ' 每列長度不同'); }
for (const k of Object.keys(out.units)) if (!(out.lit[k] && out.lit[k].length >= 1)) fail(k + ' 沒有素養題');
const assets = path.join(root, 'assets'), need = new Set();
for (const o of proto.FOBJ_TOWN) { if (o.n) need.add(o.n); if (o.farm) need.add(o.farm); }
for (const w of proto.WORLDS) for (const f of w.foes) need.add(f[5]);
for (const c of proto.CARDDEF) need.add(c.ic);
for (const n of need) if (!fs.existsSync(path.join(assets, n + '.png'))) fail('缺素材 ' + n + '.png');
console.log(bad ? `自我檢查：${bad} 項有問題` : '自我檢查：全部通過');
process.exitCode = bad ? 1 : 0;
