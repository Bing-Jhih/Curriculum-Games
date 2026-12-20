extends Node
## 設定（自動載入名稱 Cfg）
## 原型設定區的數字放在 data/proto.json（由 tools/export_data.js 從網頁原型匯出，原型改了就重跑），
## Godot 版自己的數字寫在下面。

const PROTO_PATH := "res://data/proto.json"
const GAME_FONT := "res://fonts/game_font.ttf"
const GAME_FONT_FB := "res://fonts/game_font_fallback.ttf"   # 補 − ⌫ 這幾個中文字型沒有的符號

# Godot 版自己的設定
const GRADES := [3, 5, 7]                       # 這版能選的年級：小三、小五、國一
const GRADE_NAME := {3: "國小三年級", 5: "國小五年級", 7: "國中七年級"}
const GRADE_SHORT := {1: "小一", 2: "小二", 3: "小三", 4: "小四", 5: "小五", 6: "小六", 7: "國一", 8: "國二", 9: "國三"}
const ISO_X := 32.0                             # 行走地圖：一格斜角往右下走幾像素（橫向）
const ISO_Y := 16.0                             # 行走地圖：一格斜角往右下走幾像素（直向）
const HERO_SPEED := 4.2                         # 每秒走幾格（原型 ISO.spd）
const HERO_R := 0.3                             # 角色碰撞半徑（格）
const MON_STEP := 0.7                           # 野外的怪多久走一步（秒，原型 FX.mon）
const TOUCH_R := 0.75                           # 碰到怪的距離（格）
const HEX_W := 64.0                             # 戰場六邊形一格的寬（像素）
const TICK := 0.08                              # 行動條每格的時間（秒，原型 TAC.tick 80 毫秒）
const PROMPT_R := 1.6                           # 走到多近會跳出互動提示（格）
const QUESTION_FAST := {"c": 10.0, "n": 10.0, "o": 15.0}  # 幾秒內答對算快答（傷害 ×1.25）

var P: Dictionary = {}                          # proto.json 整份
var GAME: Dictionary = {}
var WORLDS: Array = []
var MON: Dictionary = {}
var FIELD: Dictionary = {}
var SPOT: Dictionary = {}
var MAPS: Dictionary = {}
var ISOART: Dictionary = {}
var FOBJ_TOWN: Array = []
var TAC: Dictionary = {}
var CARD: Dictionary = {}
var CARDDEF: Array = []
var DRIVES: Array = []
var CSRC: Dictionary = {}
var build := ""
var ui_theme: Theme                             # 全部介面共用的主題（字型）。CanvasLayer 會擋住主題往下傳，所以每個畫面的根節點都要自己套


func _ready() -> void:
	load_proto()
	ui_theme = make_theme()


## 網頁版讀不到系統字型：有 res://fonts/game_font.ttf（本機自己放的中文字型）就用它，沒有就用系統字型
func make_theme() -> Theme:
	var th := Theme.new()
	if ResourceLoader.exists(GAME_FONT):
		var gf: FontFile = load(GAME_FONT)
		if ResourceLoader.exists(GAME_FONT_FB):
			var fb: Font = load(GAME_FONT_FB)
			gf.fallbacks = [fb]
		th.default_font = gf
		ThemeDB.fallback_font = gf
	else:
		var font := SystemFont.new()
		font.font_names = PackedStringArray(["Noto Sans CJK TC", "Noto Sans TC", "Microsoft JhengHei", "PingFang TC", "Heiti TC", "sans-serif"])
		th.default_font = font
	th.default_font_size = 20
	ThemeDB.fallback_font_size = 20
	return th


## 放在 CanvasLayer 底下的介面根節點：滿版、不擋點擊、套上共用主題
func ui_root() -> Control:
	var c := Control.new()
	c.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	c.mouse_filter = Control.MOUSE_FILTER_IGNORE
	c.theme = ui_theme
	return c


func load_proto() -> void:
	var f := FileAccess.open(PROTO_PATH, FileAccess.READ)
	if f == null:
		push_error("讀不到 " + PROTO_PATH)
		return
	var data = JSON.parse_string(f.get_as_text())
	if typeof(data) != TYPE_DICTIONARY:
		push_error("proto.json 格式不對")
		return
	P = data
	GAME = P.get("GAME", {})
	WORLDS = P.get("WORLDS", [])
	MON = P.get("MON", {})
	FIELD = P.get("FIELD", {})
	SPOT = P.get("SPOT", {})
	MAPS = P.get("MAPS", {})
	ISOART = P.get("ISOART", {})
	FOBJ_TOWN = P.get("FOBJ_TOWN", [])
	TAC = P.get("TAC", {})
	CARD = P.get("CARD", {})
	CARDDEF = P.get("CARDDEF", [])
	DRIVES = P.get("DRIVES", [])
	CSRC = P.get("CSRC", {})
	build = str(P.get("build", ""))


## 畫面（邏輯像素）大小；手機直拿時寬度大約 460
func view_size() -> Vector2:
	return get_viewport().get_visible_rect().size


## 窄畫面（手機）：版面改成一欄、按鈕放大
func narrow() -> bool:
	return view_size().x < 700.0


func world(id: String) -> Dictionary:
	for w in WORLDS:
		if w.get("id", "") == id:
			return w
	return {}


## 世界在這個年級用哪一組題目（例：齒輪界小五 → m5）
func unit_key(world_id: String, grade: int) -> String:
	var w := world(world_id)
	return str(w.get("set", "m")) + str(grade)


## 這個年級能不能進這個世界（潮港界從小三開放）
func world_open(world_id: String, grade: int) -> bool:
	var w := world(world_id)
	return not w.is_empty() and grade >= int(w.get("from", 1))


func card_def(id: String) -> Dictionary:
	for c in CARDDEF:
		if c.get("id", "") == id:
			return c
	return {}


## 查表：tbl 是 [[上限, 值], ...]，回傳第一個上限 >= x 的值（原型 needOf）
func need_of(tbl: Array, x: float) -> int:
	for row in tbl:
		if x <= float(row[0]):
			return int(row[1])
	return int(tbl[tbl.size() - 1][1])


func tex(nm: String) -> Texture2D:
	var path := "res://assets/%s.png" % nm
	if ResourceLoader.exists(path):
		return load(path)
	return null
