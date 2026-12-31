# slice3 QA 報告（2027-01-01）

範圍：9 位 NPC 導師＋三種主角形象，寫實 POE 風。原檔未覆寫。
沿用不重做：衡星流師父、潮音流師父、公會接待員（batch2 單圖＋2.5D 表）、
彩虹邊斗篷主角（batch1 48 幀主表＋batch2 2.5D 表）。齒輪界機工長、潮港界船長
已有對應師父（衡星流、潮音流），不重做；若日後需與師父區分的機工長/船長形象再補。

## 交付
- npc/ 9 位（rune_scribe、forest_stargazer、ridge_surveyor、law_elder、ancient_timekeeper、
  tech_workshop_master、sun_coach、art_conductor、camp_captain）：每位 21 檔
  （idle 單圖高 300、長老 280；行走表 1600×1600 4方向×4幀 cell 400×400；JSON；16 單幀；正/側 GIF）。
- heroes/ 3 種（hero_trailblazer、hero_navigator、hero_ranger）：每種 24 檔（同上＋battle 三姿勢高 360）。
- preview/：npc_idle_dark.png、heroes_idle_dark.png、walk_down_dark.png（12 人正面四幀）、heroes_battle_dark.png。
- slice3-poe.zip（不含 work/ 生成原圖）。

## 驗證
- 12 人共 192 行走幀程式量測：foot_y 偏差全 0px（384）、中心 x 偏差最大 0.5px、
  bbox 高 300（長老 280）四方向等高；idle 腳底貼底；battle 高 360 腳底貼底。
- 關節相位逐幀讀圖確認：腿交替邁步、手臂反向擺、衣袍/斗篷/緞帶/營燈/機械臂隨步態擺動，非單圖滑移。
- 生成合計約 222 次、重生 9 幀（長老權杖換手、工坊主背面機械臂顛倒、拓荒者斗篷裁切等），無不合格保留幀。
- art_conductor 去背改低容差保留淺色燕尾服與細指揮棒，已記錄。

## 已知瑕疵
- 正/背面列長袍遮腿，步態幅度小於側面列；逐幀臉孔/細節輕微漂移，播放可能輕微抖動。
- bbox 高含武器尖/馬尾/緞帶等突出部，人物本體略低於 300，四方向一致。
- 指揮棒極細部分幀若隱若現；教練哨子/碼錶小尺寸辨識有限；守時人部分幀沙漏偏小；
  書記官毛筆偏大；工坊主機械臂體積偏大；測繪師右手全程扶三腳儀。
- 領航員正面腿交替被長外套遮掩較含蓄；遊俠背面一幀髮型略似兜帽。
- 動畫播放手感未進引擎實測，僅 GIF 目視＋量測背書。
