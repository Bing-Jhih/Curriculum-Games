# POE 風格改版第二批 QA 報告（2026-12-31）

範圍：三位 NPC 正面單圖＋主角、衡星流師父、潮音流師父、公會接待員四張 2.5D 人物表（各 4×4=16 幀）。
寫實方向（臉型、比例、風格一起改），定裝圖為長相權威、原始幀為姿勢權威。原檔未覆寫。

## 新增定裝圖
- 潮音流師父：`../concepts/media-generation-completely-redesign-the-sailor-0-35652a9e-183b-46aa-aaf2-cd1d01496932.webp`
  （船長帽錨徽、暗沉粉棕海螺、暗青長外套、水手領片、袖口與衣襬波浪紋、腰側羅盤。）
- 公會接待員：`../concepts/media-generation-completely-redesign-the-guild-0-f39c1539-8c77-42cf-8c77-95a21e9596de.webp`
  （依原始正面圖：蓬鬆棕髮、白襯衫、深綠背心、圓形公會徽章、腰包、卷軸、櫃台、左側黃銅小鈴、右側文件堆；未採短髮改版形象。）
- 主角與衡星流沿用既有寫實定裝圖；主角長相與第一批一致。

## 交付檔案
- `npc/npc_math_master.png`（181×300）、`npc/npc_english_master.png`（133×300）、
  `npc/npc_guild_receptionist.png`（229×300）：透明底、高 300、腳底／櫃台底貼底。
- `sheets/hero_2p5d_poe.png`、`sheets/math_master_2p5d_poe.png`、
  `sheets/tide_master_2p5d_poe.png`、`sheets/receptionist_2p5d_poe.png`：
  皆 1600×1600、4×4、cell 400×400、透明底；列序 down/left/right/up，欄序 idle/walk1/walk2/walk3。
- `sheets/frames/`：64 張單幀（400×400）。
- `preview/npc_three_dark.png`、`preview/sheets_thumbnail_dark.png`：深底預覽。
- `batch2-poe.zip`：上述交付打包（不含 work/ 原始生成圖與來源幀）。

## 方法與來源
逐張生圖（定裝圖＋原始幀雙參考，純淺灰背景）→ 邊緣連通色鍵去背＋封閉淺灰清理
→ 依各列 target_h/foot_y 正規化（bbox 中心 x=200）→ 深／淺底預覽逐張看圖檢查。
2.5D 來源使用透明權威版：主角法杖版與 NPC v2 對齊修正版，未使用 your_files 無透明底 2048 webp。
接待員 2.5D 表只保留卷軸，不含櫃台／小鈴／文件；單張正面才含櫃台場景。

## 對齊驗證（程式量測，64 幀）
- 四張表 bbox 中心 x 偏差：最大 0.5px（規格中心 200）。
- 四張表每列腳底 y 偏差：全部 0px（與各列基準一致）。
- NPC 三張高度皆 300px、底邊貼底；64 單幀皆 400×400 透明底。
- 逐幀量測明細：`work/alignment.json`。

## 生成與重生統計
- NPC 單圖：衡星流生成 3 次（靴底切邊、星盤環殘灰）、潮音流 1 次、接待員 2 次（櫃台貼邊致去背取樣錯誤）。
- 主角表：19 次生成、重生 3 幀（down idle 法杖懸空、down walk3 法杖顛倒、right walk3 杖環殘灰）。
- 衡星流表：18 次生成、重生 2 幀（down idle 靴底切邊兩次）。
- 潮音流表：29 次生成、重生 13 幀（手臂／海螺位置、腿部對調、內衫顏色，以及背面列白帽與淺波浪紋被灰底色鍵吃掉，多輪調整背景灰階與帽色）。
- 接待員表：已知 19 次生成、重生 7 幀（白襯衫袖被淺灰背景吃掉為主因）；left 列 4 幀檔案完整並經協調者深底預覽複查合格，但該列子代理因 runtime 重啟未回傳逐幀生成次數，故不計入已知統計。
- 不合格保留幀：receptionist_up_walk2（重生 2 次後保留最佳版，卷軸略縮短但形狀連貫）；
  tide_master_up_walk2 原保留最佳版有帽頂去背破洞，協調者已用同列 walk3 帽體後製修補並複查，破洞已消除（帽色與 walk3 相同、略偏 tan）。

## 已知小瑕疵（不影響使用，標記備查）
- 寫實比例下側面列步幅普遍大於 Q 版原始幀，行走節奏感較強；斗篷／袍襬飄動幅度亦較大。
- 主角側面法杖為定裝全長杖（原始 2.5D 幀為短杖），全表一致。
- 衡星流側面星盤略小、walk 幀腰包或卷軸位置有小差異；right idle 帽尖方向與原始幀相反、與定裝一致。
- 潮音流 left idle 海螺略小且遮臉較深；left walk2 步距略開；up 列帽色在 tan 與灰白之間有幀間差異，up walk1 羅盤／皮帶可見度與 idle 略不一致。
- 接待員 down walk1 人物寬度略窄；up idle 人物略瘦；up walk3 背後出現腰帶扣與小袋蓋；單圖左袖近手肘有一小道深色缺口痕。
- 逐幀服裝細節有生圖固有微差異。

## 未驗證
- 動畫實際播放手感未測：連貫性僅以逐幀對齊（中心／腳底量測）與姿勢一致性背書，
  引擎內播放（Godot/Unity）未實測，逐幀微差異可能造成輕微抖動，需實機確認。
- receptionist left 列逐幀生成次數因 runtime 重啟未回傳；成品幀已由協調者預覽複查。
