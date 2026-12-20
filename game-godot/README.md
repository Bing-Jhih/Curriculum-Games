# 裂界聯軍 Godot 試作

網頁原型（`game-prototype/`，版本 12-20f）改用 Godot 4 做的試作版。先不接後端，題庫和設定從原型匯出成本地 JSON。

## 開起來玩

1. 安裝 Godot 4.4 以上（建議 4.8，標準版，不用 .NET 版）。
2. 打開 Godot，按「匯入」，選這個資料夾裡的 `project.godot`。
3. 第一次開會自動匯入素材，等它跑完，按右上角的 ▶（或 F5）。

操作：方向鍵或 WASD 走路，也可以點地面；戰鬥時拖曳戰場、滾輪縮放；數字題可以直接打鍵盤，選擇題按 1–4。

## 匯出網頁版（手機也能開）

1. 在 Godot 的「編輯器 → 管理匯出範本」下載同版本的匯出範本。
2. 中文字型：網頁版讀不到系統字型，要自己放一個字型檔成 `fonts/game_font.ttf`（建議 Noto Sans TC，SIL OFL 授權）。沒有這個檔時，電腦版會用系統字型，網頁版中文會變方塊。`fonts/` 不進 git。
3. 匯出並整理（`export_presets.cfg` 已經有 Web 設定，單執行緒版，iPhone 也能跑）：

```
godot --headless --export-release "Web" build/web/index.html
node tools/pack_web.js
cd build/web
python3 -m http.server 8000
```

然後在瀏覽器開 http://localhost:8000/ 。`pack_web.js` 會把 index.wasm、index.pck 轉成 base64 文字檔，方便放上 claude.ai 頁面；自己架站不跑這步也可以。

## 跑測試

在這個資料夾：

```
godot --headless --import
godot --headless res://tests/run_tests.tscn
```

最後一行會印出「測試結束：通過 N 項、失敗 N 項」。

資料檢查（不用 Godot，只要 Node.js）：`node tools/export_data.js` 會重新匯出題庫和設定，最後印「自我檢查：全部通過」。

## 檔案

- `project.godot`：專案設定（主場景、自動載入、畫面大小）
- `scenes/main.tscn`：唯一的場景，畫面都由程式組出來
- `scripts/config.gd`（Cfg）：讀 `data/proto.json`，加上 Godot 版自己的數字
- `scripts/question_bank.gd`（QB）：本地題庫、出題、判題；之後接後端只要換掉這裡
- `scripts/game_state.gd`（GS）：存檔（`user://save.json`）、等級、卡牌
- `scripts/main.gd`：切換畫面
- `scripts/title_screen.gd`：選年級
- `scripts/walk_map.gd`：2.5D 斜角行走地圖（交界城、齒輪界、潮港界）
- `scripts/battle.gd`：24×24 六邊形回合制戰鬥
- `scripts/question_panel.gd`：題目面板
- `scripts/cards_screen.gd`：卡牌頁（牌組、收藏、強化）
- `data/questions.json`、`data/proto.json`：由 `tools/export_data.js` 從原型匯出
- `assets/`：從原型複製過來、這版用得到的素材
- `export_presets.cfg`：網頁版匯出設定
- `tools/pack_web.js`：整理網頁版檔案
- `tests/run_tests.gd`、`tests/run_tests.tscn`：所有測試
- `*.gd.uid`：Godot 4.4 起每個腳本的編號檔，跟著腳本進 git
- `CHANGELOG.md`：唯一的版本紀錄
