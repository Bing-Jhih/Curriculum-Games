# POE 風格改版第一批 QA 報告（2026-12-31）

範圍：齒輪殼寄居蟹三姿勢＋主角 48 幀主精靈表。寫實方向（臉型/比例/風格一起改），
定裝圖為長相權威、原始幀為姿勢權威。原檔未覆寫。

## 交付檔案
- `crab/elite_gear_crab_idle.png`（374×360）、`elite_gear_crab_attack.png`（446×360）、
  `elite_gear_crab_hurt.png`（382×360）：透明底、腳底貼齊下緣。hurt 以 hurt_teal 為姿勢來源，身體維持暗青色。
- `hero/hero_spritesheet.png`（7200×1760、12×4、cell 600×440）＋ `hero/hero_spritesheet.json`（沿用原規格）
  ＋ `hero/frames/` 48 張單幀（600×440）。
- `preview/`：crab_three_poses_dark.png、hero_sheet_thumbnail_dark.png、
  hero_four_direction_idle_dark.png、hero_front_walk.gif（正面行走循環預覽）。
- `batch1-poe.zip`：上述交付打包（不含 work/ 原始生成圖）。

## 方法
逐幀生圖（定裝圖＋原始幀雙參考，純淺灰 #D9D9D9 背景）→ 邊緣連通色鍵去背
（rembg 套件索引不可用、安裝失敗，改色鍵）＋封閉淺灰區域清理（杖環內/臂下三角）
→ 依原始幀 bbox 高度/腳底/中心正規化對齊 → 深/淺底預覽逐幀檢查。
每張生成圖皆實際讀圖檢查長相、姿勢方向、多肢、法杖變形。

## 對齊驗證（程式量測，48 幀）
- 腳底 y 與原始幀逐幀差異：全部 0px（foot_y 範圍 424–426，與原始幀相同，錨點 424）。
- bbox 中心 x 與原始幀差異：0–0.5px。
- 角色高約 300px（idle bbox 高 300），維持原引擎尺度；寫實比例使角色在格內較高瘦、斗篷較長，bbox 普遍比原始幀寬，未超出 cell。
- sprite_pipeline check 已跑（anchor-x 300、foot-y 424）；light_fringe 警告多為法術輝光與水晶高光，經深/淺底預覽人工判讀非殘邊。

## 生成與重生統計
- 螃蟹：idle 首生合格；attack 重生 1 次（首版卡通大眼/殼色偏亮）；hurt 重生 1 次（首版殼變亮金）。
- 主角 48 幀：45 幀首生合格；重生 3 幀——back_attack4（背景偏深灰致杖環淺灰清不掉）、
  back_cast_hold（幽光變淺灰煙霧塊）、right_walk5（手臂姿勢與原始幀不符）。
- 不合格保留幀：無。全部幀達合格標準後交付。

## 已知小瑕疵（不影響使用，標記備查）
- front_attack4 法杖位置與原始幀略有偏差（朝左下垂 vs 斜橫身前），姿勢語意成立。
- left_attack3 / right_attack3 前腳略離地（原始幀踩地），幅度小。
- right_walk3 杖環內有淡藍白水晶輝光殘留（非淺灰塊）；left_hurt 杖環內淡光暈類似。
- crab hurt 殼色比 idle/attack 略暖（棕銅感較重），仍屬暗鏽質感；idle 煙囪旁有極小蒸氣碎點。
- walk 幀法杖長度依定裝圖為長杖（原始幀部分為短杖），全表一致採長杖。
- front/back idle 無法杖（同原始幀）。

## 未驗證
- 動畫實際播放手感未測：連貫性僅以逐幀對齊（腳底/中心與原始幀一致）與姿勢一致性背書，
  附正面行走 GIF 供目視；引擎內播放（Godot/Unity）未實測。
- 逐幀服裝細節有生圖固有的微差異，播放時可能有輕微抖動感，需實機確認。
