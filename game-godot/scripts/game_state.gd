extends Node
## 玩家存檔與角色數值（自動載入名稱 GS）
## 存在 user://save.json（本機），還沒有帳號和伺服器。

const SAVE_PATH := "user://save.json"

var grade := 5
var lv := 1
var xp := 0
var hp := 60
var dust := 0
var cards: Dictionary = {}       # 卡 id → {"lv": 等級, "upq": 強化試煉已答對幾題}
var deck: Array = []
var card_uses := 0
var total_correct := 0
var total_answered := 0


func _ready() -> void:
	load_game()


# ---------- 數值（原型 hpMax、need、heroSpd、heroMv、atkMul；這版還沒有屬性點，四項都是 10） ----------
func hp_max() -> int:
	return 60 + (lv - 1) * 8


func exp_need() -> int:
	return 60 + lv * 30


func hero_spd() -> float:
	return 10.0


func hero_mv() -> int:
	return 2


func atk_mul() -> float:
	return 1.0


## 加經驗值，回傳升了幾級
func gain_exp(n: int) -> int:
	xp += n
	var up := 0
	while xp >= exp_need():
		xp -= exp_need()
		lv += 1
		up += 1
	if up > 0:
		hp = hp_max()
	save_game()
	return up


func heal_full() -> void:
	hp = hp_max()


# ---------- 卡牌（原型 cardS、cardOf、cardGive、cardUp） ----------
func ensure_cards() -> void:
	if cards.is_empty():
		for id in Cfg.CARD.get("start", []):
			cards[id] = {"lv": 1, "upq": 0}
		deck = (Cfg.CARD.get("start", []) as Array).duplicate()
	var clean: Array = []
	for id in deck:
		if cards.has(id) and not Cfg.card_def(id).is_empty() and not clean.has(id):
			clean.append(id)
	deck = clean


func card_lv(id: String) -> int:
	return int(cards.get(id, {}).get("lv", 0))


## 卡牌目前的數值：原型 cardOf，m 是等級倍率
func card_of(id: String) -> Dictionary:
	var d := Cfg.card_def(id)
	if d.is_empty():
		return {}
	var c: Dictionary = d.duplicate(true)
	var l := maxi(1, card_lv(id))
	c["lv"] = l
	c["m"] = 1.0 + float(Cfg.CARD.get("lvStep", 0.2)) * (l - 1)
	return c


## 卡牌出題的單元：卡上的世界在這個年級的第 u 個單元
func card_unit(c: Dictionary) -> Dictionary:
	var key := Cfg.unit_key(str(c.get("w", "gear")), grade)
	var us := QB.unit_list(key)
	if us.is_empty():
		return {}
	return us[mini(int(c.get("u", 0)), us.size() - 1)]


func card_give(id: String) -> String:
	ensure_cards()
	var d := Cfg.card_def(id)
	if d.is_empty():
		return ""
	if cards.has(id):
		dust += int(Cfg.CARD.get("dupDust", 8))
		save_game()
		return "「%s」已經有了，化成 %d 卡塵。" % [d.get("n", ""), int(Cfg.CARD.get("dupDust", 8))]
	cards[id] = {"lv": 1, "upq": 0}
	if deck.size() < int(Cfg.CARD.get("deck", 8)):
		deck.append(id)
	save_game()
	return "得到新卡「%s」%s。" % [d.get("n", ""), "，已經放進牌組" if deck.has(id) else ""]


## 一般卡池（沒有 src 的卡；稀有卡只從頭目、裂隙潮、謎匣來）
func card_pool() -> Array:
	var out: Array = []
	for c in Cfg.CARDDEF:
		if not c.has("src"):
			out.append(c.get("id", ""))
	return out


func up_cost(id: String) -> int:
	var costs: Array = Cfg.CARD.get("up", {}).get("dust", [0, 10, 20, 35, 55])
	var l := card_lv(id)
	if l <= 0 or l >= costs.size():
		return -1
	return int(costs[l])


## 牌組裡同一界的卡放滿 reso 張就有「共鳴」，回傳世界 id
func deck_reso() -> String:
	var n: Dictionary = {}
	for id in deck:
		var w := str(Cfg.card_def(id).get("w", ""))
		n[w] = int(n.get(w, 0)) + 1
		if n[w] >= int(Cfg.CARD.get("reso", 4)):
			return w
	return ""


# ---------- 存讀檔 ----------
func save_game() -> void:
	var f := FileAccess.open(SAVE_PATH, FileAccess.WRITE)
	if f == null:
		return
	f.store_string(JSON.stringify({
		"grade": grade, "lv": lv, "exp": xp, "hp": hp, "dust": dust,
		"cards": cards, "deck": deck, "card_uses": card_uses,
		"total_correct": total_correct, "total_answered": total_answered,
	}))


func load_game() -> void:
	if not FileAccess.file_exists(SAVE_PATH):
		ensure_cards()
		hp = hp_max()
		return
	var f := FileAccess.open(SAVE_PATH, FileAccess.READ)
	var d = JSON.parse_string(f.get_as_text()) if f != null else null
	if typeof(d) == TYPE_DICTIONARY:
		grade = int(d.get("grade", 5))
		lv = int(d.get("lv", 1))
		xp = int(d.get("exp", 0))
		hp = int(d.get("hp", 60))
		dust = int(d.get("dust", 0))
		cards = d.get("cards", {})
		deck = d.get("deck", [])
		card_uses = int(d.get("card_uses", 0))
		total_correct = int(d.get("total_correct", 0))
		total_answered = int(d.get("total_answered", 0))
	ensure_cards()
	hp = clampi(hp, 1, hp_max())


func reset_game() -> void:
	lv = 1
	xp = 0
	dust = 0
	cards = {}
	deck = []
	card_uses = 0
	total_correct = 0
	total_answered = 0
	ensure_cards()
	hp = hp_max()
	save_game()
