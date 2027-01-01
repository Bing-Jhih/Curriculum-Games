# 裂界聯軍（台灣課綱 RPG 原型）

依 108 課綱分級的 MMO RPG 網頁原型。戰鬥是節奏時機：跟著音樂抓準光圈出手和格擋，出招不用答題；對應學年的題目用在強化卡牌、擋下必中招和爆擊，題目都從生活裡的事開始。目前版本 01-01n，十一界都開放：齒輪（數學）、潮港（英語）、符文（國語文）、森羅（自然科學）、萬嶺（地理）、律原（公民）、烈陽（健體）、彩律（藝術）、營野（綜合活動）有小三、小五、國一；古紀（歷史）有小五、國一；機巧（科技）只有國一。單人或組隊都可以；其他玩家都是標明「電腦控制」的模擬玩家。

## 怎麼玩

1. 在地圖上走近怪物，牠腳下的圈填滿就在原地開打，不換畫面。頭目、區域精英和融合怪會先打開準備畫面。
2. 地圖左下角的「招式」隨時可以選五張卡牌：手牌排成扇形，點一張會先抽出一截、說明浮在畫面上，再點一下或往上撥就答一題，答對的強化 3 場；不答也會帶五張進場。
3. 打的時候：拖曳走位，光圈縮到剛好時出手，藍色盾牌重合時格擋，或走出紅圈躲開。靈力夠了就能放招，50 張卡牌各有自己的魔法特效。
4. 必中招躲不掉，要答一題短題擋下來。
5. 往旁邊走遠就能離開戰鬥。打贏有機會掉道具和裝備，在小卡、結算畫面或右上角的「裝備」就能換上；第一場打贏一定掉一件更好的。
6. 打完回交界城，找廣場南邊的冒險公會接待（或自己的師父）復盤：答錯的再想一次，看哪些單元要再練，復盤完領謝禮。

- 怪物有五種性子（膽小、靈活、兇猛、硬殼、飄忽），被打以後會逃跑、跳開、反撲、縮殼或繞到背後。
- 想用原本的戰場，在設定的「打怪方式」改成「切到戰場」。
- 三位主角各有長處：山徑拓荒者近戰、遠征領航員遠攻、裂界遊俠遠近皆宜，設定裡隨時可以換。走路和跑步是不同的動作，十六個方向都有。
- 怪物越難，節奏越難，開打前用一到五顆星表示。
- 覺得太快，可以在設定裡開「時機輔助」。

| 戰鬥操作 | 手機、平板 | 電腦 |
| --- | --- | --- |
| 走位 | 在操作區拖曳 | WASD 或方向鍵 |
| 出手、格擋 | 光圈重合時放開手指或點一下 | 空白鍵 |
| 放招、選答案 | 點卡牌或答案 | 數字鍵 1 到 5 |
| 暫停 | 右上角的按鈕 | Esc 或 P |

## 線上遊玩

直接在瀏覽器開：https://bing-jhih.github.io/Curriculum-Games/game-prototype/

（GitHub Pages 從 prototype 分支部署，開 https://bing-jhih.github.io/Curriculum-Games/ 也會自動跳到原型。）

第一次進到地圖大約要下載 23 MB，之後瀏覽器會留著，不用每次重新下載。

## 內容

- `game-prototype/index.html`：原型頁面（單一 HTML，設定集中在 script 裡）
- `game-prototype/assets/`：圖片素材（角色、怪物、地形、戰場背景、圖示）。遊戲現在用的都是 webp 和 `hero/` 的 json；png 是 12-30a 以前的舊圖，留著備查
- `game-prototype/tests.js`：所有測試，分段落
- `game-prototype/CHANGELOG.md`：版本紀錄，新版在最上面
- `game-prototype/tools/`：整理圖檔用的小程式，玩遊戲用不到
- `docs/企劃書.md`：遊戲企劃書（由 Claude Doc 匯出，2026-12-30 更新）
- `docs/POE/`：現在這套美術的原始素材
- `art-gen/`：給產圖 agent 的指令和參考圖
- `exports/`：早期的素材總表（角色、地形建築、道具圖示），之後新增的圖還沒補上

Godot 版在另一個分支 `godot-test-dev`。

## 在本機開啟原型

頁面會讀 `assets/` 的圖，要用本機伺服器開。先更新到最新版，再啟動：

```
git checkout prototype
git pull
cd game-prototype
python3 -m http.server 8000
```

然後在瀏覽器開 http://localhost:8000/ 。

想直接看某一場戰鬥，可以用這些網址（不會動到存檔）：

```
http://localhost:8000/?world=gear&grade=5&go=1&foe=gear_screw
http://localhost:8000/?world=gear&grade=5&go=1&foe=boss&look=C
http://localhost:8000/?world=gear&grade=5&go=1&foe=gear_robot&drop=1
http://localhost:8000/?world=gear&grade=5&look=A
http://localhost:8000/?world=gear&grade=5&card=all
```

- `world` 是哪一界（例如 gear 齒輪、tide 潮港），`grade` 是 3、5、7，`foe` 是怪物的圖名或 `boss`。
- `go=1` 跳過戰前準備；`look=A`、`B`、`C` 換主角（拓荒者、遊俠、領航員）；`drop=1` 讓每隻怪都掉東西。
- 沒有 `foe` 就停在地圖上，可以按方向鍵跑一跑；`card=all` 輪流播放五十張卡牌的魔法；`map=0` 切到戰場打。

## 跑測試

需要 Node.js 和 jsdom；檢查圖和動作的幾段另外需要 canvas：

```
cd game-prototype
npm install jsdom canvas
node tests.js
```

`node tests.js` 跑全部 37 段；只跑一段就加段落名，例如 `node tests.js react`。段落名稱見 tests.js 開頭。12-30a 以前的舊圖還放在 `assets/`，所以 `poe` 段檢查檔案數和舊 png 的兩項會顯示沒過，不影響遊戲。
