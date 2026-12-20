extends Node
## 本地題庫（自動載入名稱 QB）
## 題目在 data/questions.json，由 tools/export_data.js 從網頁原型的出題程式匯出。
## 之後接 Spring Boot 後端時，只要把 pick() 換成向伺服器要題目，其他畫面不用改。

const BANK_PATH := "res://data/questions.json"

var units: Dictionary = {}       # 例："m5" → [{id, name, code, seg}, ...]（順序和原型一樣，卡牌的 u 指這個順序）
var questions: Dictionary = {}   # 例："m5frac" → [題目, ...]
var lit: Dictionary = {}         # 守關頭目結界的素養題："m5" → [題目, 題目]
var _used: Dictionary = {}       # 每個單元出過哪幾題，出完一輪再重來


func _ready() -> void:
	load_bank()


func load_bank() -> void:
	var f := FileAccess.open(BANK_PATH, FileAccess.READ)
	if f == null:
		push_error("讀不到 " + BANK_PATH)
		return
	var data = JSON.parse_string(f.get_as_text())
	if typeof(data) != TYPE_DICTIONARY:
		push_error("questions.json 格式不對")
		return
	units = data.get("units", {})
	questions = data.get("questions", {})
	lit = data.get("lit", {})


func unit_list(key: String) -> Array:
	return units.get(key, [])


func unit_info(unit_id: String) -> Dictionary:
	for key in units:
		for u in units[key]:
			if u.get("id", "") == unit_id:
				return u
	return {}


func seg_of(unit_id: String) -> int:
	return int(unit_info(unit_id).get("seg", 5))


## 從一個單元拿一題（同一輪不重複）。回傳複本：選項、單字順序都重新洗過。
func pick(unit_id: String) -> Dictionary:
	var list: Array = questions.get(unit_id, [])
	if list.is_empty():
		return {}
	var used: Array = _used.get(unit_id, [])
	if used.size() >= list.size():
		used = []
	var pool: Array = []
	for i in list.size():
		if not used.has(i):
			pool.append(i)
	var idx: int = pool.pick_random()
	used.append(idx)
	_used[unit_id] = used
	return prepare(list[idx], unit_id, idx)


## 答錯的題目放回去，之後還會再出現（原型 bank.back）
func give_back(q: Dictionary) -> void:
	var uid: String = q.get("uid", "")
	if _used.has(uid):
		_used[uid].erase(int(q.get("bi", -1)))


## 從這一組（例 m5）隨機挑一個單元出題
func pick_from_key(key: String) -> Dictionary:
	var us := unit_list(key)
	if us.is_empty():
		return {}
	var u: Dictionary = us.pick_random()
	return pick(u.get("id", ""))


func lit_question(key: String, n: int) -> Dictionary:
	var arr: Array = lit.get(key, [])
	if arr.is_empty():
		return {}
	var q := prepare(arr[mini(n, arr.size() - 1)], "")
	q["uname"] = "宿敵結界・素養題"
	q["lit"] = true
	return q


func prepare(src: Dictionary, unit_id: String, bi: int = -1) -> Dictionary:
	var q: Dictionary = src.duplicate(true)
	q["uid"] = unit_id
	var info := unit_info(unit_id)
	q["uname"] = info.get("name", "")
	q["code"] = info.get("code", "")
	q["bi"] = bi
	if q.get("t", "") == "c":
		var ch: Array = q.get("ch", [])
		var right = ch[int(q.get("a", 0))]
		ch.shuffle()
		q["ch"] = ch
		q["a"] = ch.find(right)
	elif q.get("t", "") == "o":
		var words: Array = (q.get("a", []) as Array).duplicate()
		var order: Array = []
		for i in words.size():
			order.append({"x": words[i], "i": i})
		order.shuffle()
		q["w"] = order
	return q


## 判題（原型 judge / parseNum）
func judge(q: Dictionary, v) -> bool:
	var t: String = q.get("t", "")
	if t == "c":
		return int(v) == int(q.get("a", -1))
	if t == "n":
		var x := parse_num(str(v))
		if is_nan(x):
			return false
		return absf(x - float(q.get("a", 0))) < 0.000001
	if t == "o":
		var want: Array = q.get("a", [])
		return " ".join(PackedStringArray(v)) == " ".join(PackedStringArray(want))
	return false


func parse_num(s: String) -> float:
	s = s.replace("−", "-").strip_edges()
	var fr := RegEx.new()
	fr.compile("^-?\\d+/\\d+$")
	if fr.search(s) != null:
		var parts := s.split("/")
		var b := float(parts[1])
		if b == 0.0:
			return NAN
		return float(parts[0]) / b
	var num := RegEx.new()
	num.compile("^-?\\d*\\.?\\d+$")
	if num.search(s) != null:
		return float(s)
	return NAN
