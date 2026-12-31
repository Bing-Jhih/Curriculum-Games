# slice1 統一規格（協調者定案，2026-12-31）

風格：寫實 POE 暗黑（低彩度、鏽蝕金屬/皮革/骨質、幽光、霧氣、戲劇化輪廓光），
沿用 concepts/ 定裝圖與 batch1~3。怪物：暗紫裂痕紋＋該界主色；精英雙色裂光。
原檔永不覆寫。生成：純淺灰 #D9D9D9 背景 → 邊緣連通色鍵去背 → 正規化 → 深底預覽逐張檢查，
不合格重生，瑕疵誠實記錄。淺色主體（白帽/白襯衫）注意色鍵吃邊，必要時改中灰背景並記錄。

## 怪物行走表規格（統一）
- cell 400×400；表 4 欄 × 4 列 = 1600×1600；列序 down/left/right/up；欄序 walk1..walk4
  （4 幀循環：接觸→過渡→接觸(對側)→過渡，左右肢交替）。idle 另給戰鬥姿勢圖，不佔表。
- 腳底基準線 foot_y=384（每列一致，偏差 0px 目標、容差 ±2px 須記錄）；bbox 中心 x=200（容差 ±2px）。
- 怪物高度：一般怪 bbox 高約 260–300px；守關頭目/精英約 320–350px；小怪（螺絲蟲/偷襪鼠等）約 200–240px。
  同隻四方向高度一致（±6px 內，起伏幀可 ±10px 須是邁步起伏而非縮放）。
- 【關節】逐幀肢體位置必須不同：腿/爪/翅/尾/觸鬚/步足交替抬落，身體起伏同步；
  禁止同一姿勢平移/上下晃充數。生成時逐幀描述該幀肢體相位（哪隻腳前、哪隻腳後、翅膀上/下）。
- 每隻交付：<name>_walk.png（表）+ <name>_walk.json（cell/列欄/錨點/幀名）+ frames/ 16 張單幀
  + battle_idle.png / battle_attack.png / battle_hurt.png（透明底、高約 360、腳底貼底）
  + preview_down.gif、preview_side.gif（深底、8fps）。
- 嗶嗶例外：正面+側面拍翅循環各 4 幀（表 4欄×2列=1600×800，cell 400×400，中心 200,200 懸浮）
  + 晶石三色 idle（綠/黃/藍）各 1 張。寫明簡化。
- 精英寄居蟹：行走表同規格；battle 三姿勢複製 batch1/crab/ 三檔並標明來源。

## 地圖規格（統一）
- 菱形斜角地磚：256×128（2:1），透明底，菱形 alpha 遮罩全磚一致（套同一遮罩保證拼接無縫）。
  拼接公式：x 間距 128、y 間距 64、奇數列 x 偏移 +128（標準 iso：col,row → x=(col-row)*128, y=(col+row)*64 亦可，預覽須寫明用哪套）。
- 建築/景物：透明底、腳底貼底、寬度以地磚寬 256 為單位（小建築 256、主要建築 512），
  斜角 2.5D（看得到正面+側面+屋頂）、門口朝向下方（朝路）。高度不限但同類一致。
- 英文招牌文字必須可讀正確英文，亂碼重生。

## 目錄
slice1/monsters/<slug>/、slice1/maps/{city,village,gear,tide}/{tiles,buildings,props}、
slice1/preview/、slice1/work/<組別>/（生成原圖與量測，不打包）。
slug：daodan_jing 搗蛋精、touwa_shu 偷襪鼠、luanpai_ji 亂排雞、
shixu_jibing 失序機兵、luosi_chong 螺絲蟲、bankuai_bing 半塊兵、fushu_yingzi 負數影子、
luanyu_haiyao 亂語海妖、pinzi_jijuxie 拼字寄居蟹、miyin_yingwu 迷音鸚鵡、shitai_youling 時態幽靈、
elite_gear_tide_crab 精英寄居蟹、bibi 嗶嗶。

## slice2 差異
九界（符文/森羅/萬嶺/律原/古紀/機巧/烈陽/彩律/營野）41隻怪物（含精英合體3隻）+九界地圖。規格同上；寬幅怪降高保四方向等高，逐隻高度見 QA報告.md。地圖拼接採 staggered iso：x=col*256+(row%2)*128, y=row*64。
