// 把 Godot 匯出的網頁版整理成能放上 claude.ai 頁面的檔案（單一檔案上限 32 MB，Godot 的 index.wasm 有 40 多 MB）。
// 用法（在 game-godot 資料夾）：
//   godot --headless --export-release "Web" build/web/index.html
//   node tools/pack_web.js
// 做法：頁面只收得下 .js、.wasm、.txt 這類檔案，收不下 Godot 的 .pck，所以
//      index.wasm 先 gzip 再轉成 base64 文字檔 index.wasm.gz.b64.txt（約 13 MB），index.pck 轉成 index.pck.b64.txt。
//      index.html 開頭加一小段程式：Godot 要讀 index.wasm、index.pck 時改讀這兩個文字檔，
//      在瀏覽器裡還原（解壓用 DecompressionStream，iOS 16.4 以上）。另外補上頁面語言和搜尋說明。
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const dir = path.join(__dirname, '..', 'build', 'web');
const wasm = path.join(dir, 'index.wasm');
if (!fs.existsSync(wasm)) throw new Error('先匯出網頁版：build/web/index.wasm 不存在');
fs.writeFileSync(path.join(dir, 'index.wasm.gz.b64.txt'), zlib.gzipSync(fs.readFileSync(wasm), { level: 9 }).toString('base64'));
fs.unlinkSync(wasm);
const pck = path.join(dir, 'index.pck');
fs.writeFileSync(path.join(dir, 'index.pck.b64.txt'), fs.readFileSync(pck).toString('base64'));
fs.unlinkSync(pck);
for (const f of ['index.wasm.gz.bin']) if (fs.existsSync(path.join(dir, f))) fs.unlinkSync(path.join(dir, f));
let html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
const shim = `<meta name="claude:search" content="裂界聯軍 Godot 試作版：台灣課綱回合制 RPG。在斜角地圖走路、碰到怪物進入六邊形戰場，答對數學或英語題才能出招，還能配裂紋卡。像素風格的教育遊戲原型。">
<script>
/* 頁面放不下 index.wasm（太大）和 index.pck（類型不收），改放成 base64 文字檔，讀的時候在瀏覽器裡還原 */
(function () {
	const realFetch = window.fetch.bind(window);
	const MAP = { 'index.wasm': ['index.wasm.gz.b64.txt', 'application/wasm'], 'index.pck': ['index.pck.b64.txt', 'application/octet-stream'] };
	function b64ToBytes(s) {
		const bin = atob(s.replace(/\\s+/g, ''));
		const out = new Uint8Array(bin.length);
		for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
		return out;
	}
	window.fetch = function (input, init) {
		const url = typeof input === 'string' ? input : (input && input.url) || '';
		const m = url.match(/(index\\.(?:wasm|pck))(\\?|$)/);
		if (m && MAP[m[1]]) {
			const [file, type] = MAP[m[1]];
			return realFetch(url.replace(m[1], file), init)
				.then((r) => r.text())
				.then(async (txt) => {
					let b = b64ToBytes(txt);
					if (b[0] === 0x1f && b[1] === 0x8b) {
						const out = new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip')));
						b = new Uint8Array(await out.arrayBuffer());
					}
					return new Response(b, { status: 200, headers: { 'Content-Type': type, 'Content-Length': String(b.length) } });
				});
		}
		return realFetch(input, init);
	};
})();
</script>`;
if (!html.includes('b64.txt')) html = html.replace('</title>', '</title>\n' + shim);
html = html.replace('<html lang="en">', '<html lang="zh-Hant">');
fs.writeFileSync(path.join(dir, 'index.html'), html);
for (const f of fs.readdirSync(dir)) console.log(f.padEnd(34), fs.statSync(path.join(dir, f)).size);
