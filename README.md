# 裂界聯軍（台灣課綱 RPG 原型）

依 108 課綱分級的 MMO 回合制 RPG 網頁原型：每次出招都要答對一題對應學年的題目。目前十一界都開放：齒輪（數學）、潮港（英語）、符文（國語文）、森羅（自然科學）、萬嶺（地理）、律原（公民）、烈陽（健體）、彩律（藝術）、營野（綜合活動）有小三、小五、國一；古紀（歷史）有小五、國一；機巧（科技）只有國一。單人或組隊都可以；其他玩家都是標明「電腦控制」的模擬玩家。

## 線上遊玩

直接在瀏覽器開：https://bing-jhih.github.io/Curriculum-Games/game-prototype/

（GitHub Pages 從 prototype 分支部署，開 https://bing-jhih.github.io/Curriculum-Games/ 也會自動跳到原型。）

## 內容

- `game-prototype/index.html`：原型頁面（單一 HTML，設定集中在 script 裡）
- `game-prototype/assets/`：像素素材
- `game-prototype/tests.js`：所有測試，分段落
- `game-prototype/CHANGELOG.md`：版本紀錄，新版在最上面
- `docs/企劃書.md`：遊戲企劃書（由 Claude Doc 匯出）
- `exports/`：素材總表（角色、地形建築、道具圖示）

## 在本機開啟原型

頁面會讀 `assets/` 的圖，建議用本機伺服器開：

```
cd game-prototype
python3 -m http.server 8000
```

然後在瀏覽器開 http://localhost:8000/ 。

## 跑測試

需要 Node.js 和 jsdom（shot 段落另外需要 canvas）：

```
cd game-prototype
npm install jsdom
node tests.js
```

`node tests.js` 跑預設組；段落名稱見 tests.js 開頭。
