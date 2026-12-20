extends Node2D
## 陣戰：24×24 六邊形全地圖回合制（行動條跑滿就輪到誰），對應原型 startTac / tacTick / aiAct / tacAsk / tacResolve。
## 點攻擊：下方列出「普通攻擊」和手上的攻擊卡（可配卡），點亮黃框的敵人就出題，答對才命中。
## 「卡牌」指令只放不用選敵人的輔助卡。答錯：卡留在手上、卡能用掉，敵人行動條往前推。

signal finished(result: String, info: Dictionary)

const QuestionPanel := preload("res://scripts/question_panel.gd")
const HEXN := [
	[[1, 0], [-1, 0], [0, -1], [-1, -1], [0, 1], [-1, 1]],
	[[1, 0], [-1, 0], [1, -1], [0, -1], [1, 1], [0, 1]],
]
const TERR_TEX := {"g": "hx_grass", "h": "hx_high", "r": "hx_rock", "w": "hx_water", "e": "hx_exit"}
const TERR_NAME := {"g": "草地（可以走）", "h": "高地（站在上面出招威力 +20%）", "r": "岩石（不能走）", "w": "水（不能走）", "e": "撤退格（站上去才能逃跑）"}
const POPC := {"hit": Color(1, 0.85, 0.3), "hurt": Color(1, 0.4, 0.35), "heal": Color(0.5, 1, 0.55), "miss": Color(0.8, 0.8, 0.85), "block": Color(0.55, 0.8, 1)}

var foes_in: Array = []          # 開戰前由 main 設定：這場的敵人（原型 mkFoe 的結果）
var world_id := "gear"

var cols := 24
var rows := 24
var hs := 0.0                    # 六邊形邊長
var units: Array = []
var map: Array = []
var ring: Array = []
var turn_id := ""
var acting_id := ""
var mode := "menu"               # menu / move / attack / ask / over
var moved := false
var wait_until := 0.0
var tick_acc := 0.0
var over := false
var log_lines: Array = []
var xp_gain := 0
var lv_up := 0
var ctx: Dictionary = {}
var attack_card := ""            # 攻擊時配的卡（空字串＝普通攻擊）
var reach: Dictionary = {}       # 移動模式：走得到的格子 Vector2i → 前一格

# 卡牌（原型 cardInit）
var draw_pile: Array = []
var hand: Array = []
var discard: Array = []
var ce := 1
var combo := 0
var safe := false
var boost := 0.0
var reso := ""

var _tex: Dictionary = {}
var _cam: Camera2D
var _hud: CanvasLayer
var _ui: Control
var _hp_label: Label
var _rec: Label
var _cmd: GridContainer
var _cmd_btns: Dictionary = {}
var _order: VBoxContainer
var _log: VBoxContainer
var _bottom: PanelContainer
var _bottom_box: VBoxContainer
var _duel: PanelContainer
var _duel_me: TextureRect
var _duel_foe: TextureRect
var _duel_info: Label
var _qp
var _drag_from := Vector2.ZERO
var _dragging := false
var _pressed := false
var _now := 0.0


func _ready() -> void:
	cols = int(Cfg.TAC.get("cols", 24))
	rows = int(Cfg.TAC.get("rows", 24))
	hs = Cfg.HEX_W / sqrt(3.0)
	map = gen_map()
	ring = gen_ring()
	var st: Dictionary = Cfg.TAC.get("start", {})
	var me_xy: Array = st.get("me", [3, 12])
	units.append({"id": "me", "side": "me", "x": int(me_xy[0]), "y": int(me_xy[1]), "hp": maxi(1, GS.hp), "max": GS.hp_max(),
		"spd": GS.hero_spd(), "mv": GS.hero_mv(), "g": 45.0, "name": "你", "art": hero_tex("r"), "def": false, "shield": 0})
	var fs: Array = st.get("foe", [[8, 12]])
	for i in foes_in.size():
		var f: Dictionary = foes_in[i]
		f["ward"] = 0
		f["ward_done"] = 0
		f["ward_try"] = 0
		var p: Array = fs[mini(i, fs.size() - 1)]
		units.append({"id": "f%d" % i, "side": "foe", "x": int(p[0]), "y": int(p[1]), "hp": int(f["max"]), "max": int(f["max"]),
			"spd": float(f["spd"]), "mv": 2, "g": randf_range(0, 25), "name": f["name"], "art": f["art"], "f": f, "def": false, "shield": 0})
	for u in units:
		u["dp"] = cell_pos(u["x"], u["y"])
	card_init()
	_cam = Camera2D.new()
	var z0 := clampf(Cfg.view_size().x / 820.0, 0.6, 1.3)
	_cam.zoom = Vector2(z0, z0)
	_cam.position_smoothing_enabled = true
	_cam.position_smoothing_speed = 6.0
	add_child(_cam)
	_cam.make_current()
	_build_hud()
	focus_on([hero()])
	var f0: Dictionary = foes_in[0]
	var intro := ""
	if f0.get("boss", false):
		intro = "守關頭目「%s」（Lv %d）出現了！血量降到一半時它會張開宿敵結界，要讀懂素養題才打得破。" % [f0["name"], int(f0["lv"])]
	else:
		intro = "%s（Lv %d）衝過來了！" % [f0["name"], int(f0["lv"])]
		if str(f0.get("weak_name", "")) != "":
			intro += "它怕「%s」的題目。" % f0["weak_name"]
	add_log(intro + "行動條跑滿就輪到誰出手，輪到你時時間會停下來。")
	refresh_ui()


# ---------- 六邊形（odd-r：奇數列往右錯半格） ----------
func cell_pos(x: int, y: int) -> Vector2:
	return Vector2(Cfg.HEX_W * (x + 0.5 * (y & 1)), 1.5 * hs * y)


func cube(x: int, y: int) -> Vector3i:
	var q := x - (y - (y & 1)) / 2
	return Vector3i(q, y, -q - y)


func dist_xy(ax: int, ay: int, bx: int, by: int) -> int:
	var p := cube(ax, ay)
	var q := cube(bx, by)
	return maxi(absi(p.x - q.x), maxi(absi(p.y - q.y), absi(p.z - q.z)))


func dist(a: Dictionary, b: Dictionary) -> int:
	return dist_xy(int(a["x"]), int(a["y"]), int(b["x"]), int(b["y"]))


func nb(x: int, y: int) -> Array:
	var out: Array = []
	for d in HEXN[y & 1]:
		out.append(Vector2i(x + int(d[0]), y + int(d[1])))
	return out


## 畫面座標 → 格子（原型 pointy-top 六邊形）
func pixel_to_cell(p: Vector2) -> Vector2i:
	var q := (sqrt(3.0) / 3.0 * p.x - p.y / 3.0) / hs
	var r := (2.0 / 3.0 * p.y) / hs
	var x := q
	var z := r
	var y2 := -x - z
	var rx := roundf(x)
	var ry := roundf(y2)
	var rz := roundf(z)
	var dx := absf(rx - x)
	var dy := absf(ry - y2)
	var dz := absf(rz - z)
	if dx > dy and dx > dz:
		rx = -ry - rz
	elif dy > dz:
		ry = -rx - rz
	else:
		rz = -rx - ry
	var row := int(rz)
	var col := int(rx) + (row - (row & 1)) / 2
	return Vector2i(col, row)


func tile(x: int, y: int) -> String:
	if y < 0 or y >= rows or x < 0 or x >= cols:
		return ""
	return map[y][x]


func unit_at(x: int, y: int) -> Dictionary:
	for u in units:
		if int(u["hp"]) > 0 and int(u["x"]) == x and int(u["y"]) == y:
			return u
	return {}


func free_cell(x: int, y: int) -> bool:
	var t := tile(x, y)
	return t != "" and t != "r" and t != "w" and unit_at(x, y).is_empty()


func on_high(u: Dictionary) -> bool:
	return tile(int(u["x"]), int(u["y"])) == "h"


func hero() -> Dictionary:
	for u in units:
		if u["side"] == "me":
			return u
	return {}


func foes() -> Array:
	var out: Array = []
	for u in units:
		if u["side"] == "foe" and int(u["hp"]) > 0:
			out.append(u)
	return out


func unit_by_id(id: String) -> Dictionary:
	for u in units:
		if u["id"] == id:
			return u
	return {}


## 每場戰鬥的地形：隨機放幾團岩石、高地和水池，最左一排是撤退格；開戰站位附近保持空地，並保證走得到（原型 tGenMap）
func gen_map() -> Array:
	var st: Dictionary = Cfg.TAC.get("start", {})
	var starts: Array = [st.get("me", [3, 12])]
	starts.append_array(st.get("foe", []))
	var near: Dictionary = {}
	for s in starts:
		for yy in range(int(s[1]) - 2, int(s[1]) + 3):
			for xx in range(int(s[0]) - 2, int(s[0]) + 3):
				near[Vector2i(xx, yy)] = true
	for tries in 40:
		var m: Array = []
		for y in rows:
			var row: Array = []
			for x in cols:
				row.append("e" if x == 0 else "g")
			m.append(row)
		var ponds: Dictionary = Cfg.TAC.get("ponds", {"tide": 5, "other": 2})
		var pn := int(ponds.get("tide", 5)) if world_id == "tide" else int(ponds.get("other", 2))
		var pond: Array = Cfg.TAC.get("pond", [4, 9])
		for k in pn:
			_blob(m, near, randi_range(int(pond[0]), int(pond[1])), "w")
		var left := int(Cfg.TAC.get("rocks", 60))
		var k2 := 0
		while left > 0 and k2 < 200:
			left -= _blob(m, near, mini(left, randi_range(1, 4)), "r")
			k2 += 1
		left = int(Cfg.TAC.get("highs", 48))
		k2 = 0
		while left > 0 and k2 < 200:
			left -= _blob(m, near, mini(left, randi_range(2, 6)), "h")
			k2 += 1
		# 從主角走得到所有站位、而且走得到大半的撤退格，才用這張
		var hs0: Array = st.get("me", [3, 12])
		var start := Vector2i(int(hs0[0]), int(hs0[1]))
		var seen: Dictionary = {start: true}
		var q: Array = [start]
		while not q.is_empty():
			var c: Vector2i = q.pop_front()
			for n in nb(c.x, c.y):
				if n.x < 0 or n.y < 0 or n.x >= cols or n.y >= rows or seen.has(n):
					continue
				var t: String = m[n.y][n.x]
				if t == "r" or t == "w":
					continue
				seen[n] = true
				q.append(n)
		var ex := 0
		for y in rows:
			if seen.has(Vector2i(0, y)):
				ex += 1
		var all_ok := true
		for s in starts:
			if not seen.has(Vector2i(int(s[0]), int(s[1]))):
				all_ok = false
		if all_ok and ex >= rows / 2:
			return m
	var blank: Array = []
	for y in rows:
		var row2: Array = []
		for x in cols:
			row2.append("e" if x == 0 else "g")
		blank.append(row2)
	return blank


func _blob(m: Array, near: Dictionary, n: int, t: String) -> int:
	var seed := Vector2i(-1, -1)
	for k in 30:
		var x := randi_range(1, cols - 1)
		var y := randi_range(0, rows - 1)
		if not near.has(Vector2i(x, y)) and m[y][x] == "g":
			seed = Vector2i(x, y)
			break
	if seed.x < 0:
		return 0
	var got: Array = [seed]
	m[seed.y][seed.x] = t
	for k in n * 8:
		if got.size() >= n:
			break
		var c: Vector2i = got.pick_random()
		var nn: Vector2i = nb(c.x, c.y).pick_random()
		if nn.x > 0 and nn.y >= 0 and nn.x < cols and nn.y < rows and not near.has(nn) and m[nn.y][nn.x] == "g":
			m[nn.y][nn.x] = t
			got.append(nn)
	return got.size()


## 戰場外圍兩圈當背景：潮港界是海，其他世界是草地和石柱，不能走也點不到
func gen_ring() -> Array:
	var out: Array = []
	for y in range(-2, rows + 2):
		for x in range(-2, cols + 2):
			if x >= 0 and y >= 0 and x < cols and y < rows:
				continue
			var r := randf()
			var t := "g"
			if world_id == "tide":
				t = "g" if r < 0.15 else "w"
			else:
				t = "r" if r < 0.12 else ("h" if r < 0.35 else "g")
			out.append({"x": x, "y": y, "t": t})
	return out


## 走得到的格子：BFS，回傳 Vector2i → {"d": 步數, "p": 前一格}
func reach_of(u: Dictionary, steps: int) -> Dictionary:
	var s := Vector2i(int(u["x"]), int(u["y"]))
	var out: Dictionary = {s: {"d": 0, "p": s}}
	var q: Array = [s]
	while not q.is_empty():
		var c: Vector2i = q.pop_front()
		var d := int(out[c]["d"])
		if d >= steps:
			continue
		for n in nb(c.x, c.y):
			if out.has(n) or not free_cell(n.x, n.y):
				continue
			out[n] = {"d": d + 1, "p": c}
			q.append(n)
	return out


func get_tex(nm: String) -> Texture2D:
	if not _tex.has(nm):
		_tex[nm] = Cfg.tex(nm)
	return _tex[nm]


func hero_tex(dir: String) -> String:
	var stage := 1
	var to := [2, 6, 9, 12]
	for i in to.size():
		if GS.grade <= int(to[i]):
			stage = i + 1
			break
	return "h%d_%s" % [stage, dir]


# ---------- 卡牌（原型 cardInit / cardDraw / cardSpent） ----------
func card_init() -> void:
	GS.ensure_cards()
	draw_pile = GS.deck.duplicate()
	draw_pile.shuffle()
	hand = []
	discard = []
	reso = GS.deck_reso()
	ce = mini(int(Cfg.CARD.get("maxE", 5)), int(Cfg.CARD.get("startE", 1)) + (1 if reso != "" else 0))
	combo = 0
	safe = false
	boost = 0.0
	card_draw(maxi(0, int(Cfg.CARD.get("hand", 3)) - int(Cfg.CARD.get("draw", 1))))


func card_draw(n: int) -> void:
	for i in n:
		if hand.size() >= int(Cfg.CARD.get("handMax", 5)):
			break
		if draw_pile.is_empty():
			draw_pile = discard.duplicate()
			draw_pile.shuffle()
			discard = []
		if draw_pile.is_empty():
			break
		hand.append(draw_pile.pop_back())


func card_spent(id: String) -> void:
	var i := hand.find(id)
	if i >= 0:
		hand.remove_at(i)
	discard.append(id)
	GS.card_uses += 1


func attack_cards() -> Array:
	var out: Array = []
	for id in hand:
		if str(Cfg.card_def(id).get("t", "")) == "hit":
			out.append(id)
	return out


func support_cards() -> Array:
	var out: Array = []
	for id in hand:
		if str(Cfg.card_def(id).get("t", "")) != "hit":
			out.append(id)
	return out


# ---------- 行動條 ----------
func _process(delta: float) -> void:
	_now += delta
	for u in units:
		var target := cell_pos(int(u["x"]), int(u["y"]))
		u["dp"] = (u["dp"] as Vector2).lerp(target, minf(1.0, delta * 10.0))
	queue_redraw()
	if over or mode == "ask" or turn_id != "" or _now < wait_until:
		return
	if acting_id != "":
		var u := unit_by_id(acting_id)
		acting_id = ""
		if not u.is_empty() and int(u["hp"]) > 0:
			ai_act(u)
		return
	tick_acc += delta
	while tick_acc >= Cfg.TICK:
		tick_acc -= Cfg.TICK
		if tac_tick():
			tick_acc = 0.0
			break
	update_order()


## 一格：大家的行動條往前跑，誰先滿就輪到誰。回傳 true 表示有人要行動了
func tac_tick() -> bool:
	var fill := float(Cfg.TAC.get("fill", 0.45))
	var ready := {}
	for u in units:
		if int(u["hp"]) <= 0:
			continue
		u["g"] = float(u["g"]) + float(u["spd"]) * fill
		if float(u["g"]) >= 100.0 and (ready.is_empty() or float(u["g"]) > float(ready["g"])):
			ready = u
	if ready.is_empty():
		return false
	ready["g"] = 0.0
	if ready["side"] == "me":
		start_player_turn()
	else:
		focus_on([ready])
		acting_id = ready["id"]
		wait_until = _now + float(Cfg.TAC.get("camDelay", 450)) / 1000.0
	return true


func start_player_turn() -> void:
	var me := hero()
	turn_id = "me"
	moved = false
	mode = "menu"
	attack_card = ""
	me["def"] = false
	card_draw(int(Cfg.CARD.get("draw", 1)))
	var rc := recommend()
	add_log("輪到你了！推薦：%s，%s。" % [rc["n"], rc["why"]] if not rc.is_empty() else "輪到你了！")
	focus_on([me])
	refresh_ui()


## 電腦控制的角色出手：旁邊有人就打，沒有就走近一點（原型 aiAct，這版只有敵人是電腦控制）
func ai_act(u: Dictionary) -> void:
	var me := hero()
	wait_until = _now + float(Cfg.TAC.get("aiDelay", 550)) / 1000.0
	if dist(u, me) != 1:
		step_toward(u, me)
	if dist(u, me) != 1:
		add_log("%s往前移動。" % u["name"])
		refresh_ui()
		return
	var f: Dictionary = u["f"]
	var d := int(round(float(f["atk"]) * (float(Cfg.TAC.get("high", 1.2)) if on_high(u) else 1.0)))
	if me["def"]:
		d = int(round(d / 2.0))
	var s := mini(int(me["shield"]), d)
	me["shield"] = int(me["shield"]) - s
	d -= s
	me["hp"] = maxi(0, int(me["hp"]) - d)
	add_log("%s攻擊你%s%s。" % [u["name"], "，造成 %d 點傷害" % d if d > 0 else "，被護盾擋下了", "（防禦減半）" if me["def"] else ""])
	pop(me, "−%d" % d if d > 0 else "擋下", POPC["hurt"] if d > 0 else POPC["block"])
	refresh_ui()
	if int(me["hp"]) <= 0:
		lose()


func step_toward(u: Dictionary, target: Dictionary) -> void:
	var m := reach_of(u, 40)
	var best := Vector2i(-1, -1)
	var best_sc := 1 << 30
	for c in m.keys():
		var sc := dist_xy(c.x, c.y, int(target["x"]), int(target["y"])) * 100 + int(m[c]["d"])
		if sc < best_sc:
			best_sc = sc
			best = c
	if best.x < 0 or int(m[best]["d"]) == 0:
		return
	var c2: Vector2i = best
	while int(m[c2]["d"]) > int(u["mv"]):
		c2 = m[c2]["p"]
	u["x"] = c2.x
	u["y"] = c2.y


# ---------- 推薦（原型 tRec，這版沒有招式和道具） ----------
func recommend() -> Dictionary:
	var me := hero()
	var fo := foes()
	if fo.is_empty():
		return {}
	fo.sort_custom(func(a, b): return dist(a, me) < dist(b, me))
	var hp_r := float(me["hp"]) / float(me["max"])
	var rec_e := int(Cfg.CARD.get("recE", 3))
	if hp_r < float(Cfg.TAC.get("recLow", 0.35)):
		for id in hand:
			var c := GS.card_of(id)
			if c.get("t", "") == "heal" and int(c["c"]) <= ce:
				return {"n": "卡牌", "why": "血量剩 %d%%，打出「%s」補血" % [int(hp_r * 100), c["n"]]}
		if dist(fo[0], me) <= 2:
			return {"n": "防禦", "why": "血量剩 %d%%，先防禦把傷害減半" % int(hp_r * 100)}
	if ce >= rec_e:
		for id in attack_cards():
			var c2 := GS.card_of(id)
			if int(c2["c"]) <= ce and dist(fo[0], me) <= int(c2.get("r", 1)):
				return {"n": "攻擊", "why": "卡能存了 %d 點，攻擊時配「%s」打%s" % [ce, c2["n"], fo[0]["name"]]}
	if dist(fo[0], me) <= 1:
		return {"n": "攻擊", "why": "%s就在旁邊" % fo[0]["name"]}
	if not moved:
		return {"n": "移動", "why": "離%s還有 %d 格，先走過去" % [fo[0]["name"], dist(fo[0], me)]}
	return {"n": "調息", "why": "這回合打不到敵人，先存卡能"}


# ---------- 指令 ----------
func cmd(nm: String) -> void:
	if turn_id != "me" or mode == "ask" or over:
		return
	var me := hero()
	if nm == "move":
		if moved:
			return
		mode = "move"
		reach = reach_of(me, int(me["mv"]))
		add_log("點藍色的格子移動。")
	elif nm == "attack":
		mode = "attack"
		attack_card = ""
		focus_targets()
	elif nm == "card":
		mode = "card"
	elif nm == "defend":
		me["def"] = true
		add_log("你擺好架式，下一次受到的傷害減半。")
		end_turn()
	elif nm == "wait":
		add_log("你先按兵不動。")
		end_turn()
	elif nm == "rest":
		ce = mini(int(Cfg.CARD.get("maxE", 5)), ce + 1)
		add_log("你調整呼吸，卡能 +1。")
		pop(me, "卡能 +1", POPC["block"])
		end_turn()
	elif nm == "flee":
		if int(me["x"]) != 0:
			add_log("要先站到最左邊那排撤退格才能逃跑。")
		else:
			over = true
			sync_hp()
			finished.emit("flee", {"msg": "你從撤退格離開了戰鬥，怪物還在原地。"})
			return
	elif nm == "cancel":
		mode = "menu"
		attack_card = ""
	refresh_ui()


func end_turn() -> void:
	turn_id = ""
	mode = "menu"
	attack_card = ""
	reach = {}
	refresh_ui()


func attack_range() -> int:
	if attack_card != "":
		return int(Cfg.card_def(attack_card).get("r", 1))
	return 1


func targets() -> Array:
	var me := hero()
	var out: Array = []
	for f in foes():
		if dist(f, me) <= attack_range():
			out.append(f)
	return out


## 點攻擊或換卡之後：鏡頭把你和射程裡打得到的敵人一起框進畫面（原型 tAim）
func focus_targets() -> void:
	var t := targets()
	if t.is_empty():
		var fo := foes()
		var me := hero()
		fo.sort_custom(func(a, b): return dist(a, me) < dist(b, me))
		if not fo.is_empty():
			t = [fo[0]]
		add_log("射程裡沒有目標，先移動靠近一點。")
	var list: Array = [hero()]
	list.append_array(t)
	focus_on(list)


func focus_on(list: Array) -> void:
	if list.is_empty() or _cam == null:
		return
	var r := Rect2(cell_pos(int(list[0]["x"]), int(list[0]["y"])), Vector2.ZERO)
	for u in list:
		r = r.expand(cell_pos(int(u["x"]), int(u["y"])))
	_cam.position = r.get_center()
	var view := get_viewport_rect().size
	var need := r.size + Vector2(Cfg.HEX_W * 3, Cfg.HEX_W * 3)
	var z := minf(view.x / maxf(need.x, 1.0), view.y * 0.6 / maxf(need.y, 1.0))
	var zr: Array = Cfg.TAC.get("zoom", [0.5, 2])
	z = clampf(minf(z, _cam.zoom.x), float(zr[0]), float(zr[1]))
	_cam.zoom = Vector2(z, z)


func click_cell(c: Vector2i) -> void:
	if over or mode == "ask":
		return
	var me := hero()
	var u := unit_at(c.x, c.y)
	if turn_id != "me":
		show_info(c, u)
		return
	if mode == "move":
		if reach.has(c) and c != Vector2i(int(me["x"]), int(me["y"])):
			me["x"] = c.x
			me["y"] = c.y
			moved = true
			mode = "menu"
			reach = {}
			if c.x == 0:
				add_log("你站上撤退格了，現在可以逃跑。")
			elif on_high(me):
				add_log("你站上高地了，這裡出招威力 +20%。")
			focus_on([me])
			refresh_ui()
		return
	if not u.is_empty() and u["side"] == "foe":
		if mode != "attack":
			mode = "attack"
			attack_card = ""
		if targets().has(u):
			ask_attack(u)
		else:
			add_log("%s不在射程裡（射程 %d）。" % [u["name"], attack_range()])
			refresh_ui()
		return
	show_info(c, u)


func show_info(c: Vector2i, u: Dictionary) -> void:
	if u.is_empty():
		var t := tile(c.x, c.y)
		if t != "":
			add_log(TERR_NAME.get(t, ""))
		return
	if u["side"] == "foe":
		var f: Dictionary = u["f"]
		var s := "%s Lv %d：血量 %d/%d" % [u["name"], int(f["lv"]), maxi(0, int(u["hp"])), int(u["max"])]
		if str(f.get("weak_name", "")) != "":
			s += "・怕「%s」" % f["weak_name"]
		add_log(s)
	else:
		add_log("你：血量 %d/%d%s" % [int(u["hp"]), int(u["max"]), "・在高地上，出招 +20%" if on_high(u) else ""])


# ---------- 出題（原型 tacAsk） ----------
func ask_attack(tgt: Dictionary) -> void:
	var card := GS.card_of(attack_card) if attack_card != "" else {}
	ask(tgt, card)


func ask_support(id: String) -> void:
	var c := GS.card_of(id)
	if c.is_empty() or int(c["c"]) > ce:
		return
	ask(hero(), c)


func ask(tgt: Dictionary, card: Dictionary) -> void:
	mode = "ask"
	ctx = {"tgt": tgt, "card": card}
	if not card.is_empty():
		ce = maxi(0, ce - int(card["c"]))
	var key := Cfg.unit_key(world_id, GS.grade)
	var q: Dictionary
	var f: Dictionary = tgt.get("f", {})
	if tgt["side"] == "foe" and int(f.get("ward", 0)) == 1:
		q = QB.lit_question(key, int(f.get("ward_try", 0)))
		ctx["ward"] = true
	elif not card.is_empty():
		var u := GS.card_unit(card)
		q = QB.pick(str(u.get("id", "")))
	else:
		q = QB.pick_from_key(key)
	if q.is_empty():
		push_error("題庫裡沒有題目：" + key)
		mode = "menu"
		return
	ctx["q"] = q
	var cname := "卡牌「%s」" % card["n"] if not card.is_empty() else "普通攻擊"
	var title := "宿敵結界・素養題" if ctx.get("ward", false) else "%s・%s" % [cname, q.get("uname", "")]
	_cmd.visible = false
	_bottom.visible = false
	if tgt["side"] == "foe":
		show_duel(tgt)
	_qp.effect_provider = effect_text
	_qp.show_question(q, title)
	refresh_ui()


func show_duel(tgt: Dictionary) -> void:
	_duel.visible = true
	_duel_me.texture = get_tex(hero_tex("r"))
	_duel_foe.texture = get_tex(str(tgt["art"]))
	_duel_info.text = "你 %d/%d　VS　%s %d/%d" % [int(hero()["hp"]), int(hero()["max"]), tgt["name"], maxi(0, int(tgt["hp"])), int(tgt["max"])]


## 判題時算數字和說明（原型 tacEffect / cardFx）
func effect_text(ok: bool, fast: bool) -> String:
	if not ok:
		var card0: Dictionary = ctx.get("card", {})
		if not card0.is_empty():
			return "卡牌「%s」沒有發動，卡還在手上，卡能用掉了。" % card0["n"]
		return "這一擊落空，敵人的行動條往前推了一些。"
	var hit := float(Cfg.MON.get("hit", 14))
	var fm := 1.25 if fast else 1.0
	var t: Dictionary = ctx["tgt"]
	var me := hero()
	var hi := float(Cfg.TAC.get("high", 1.2)) if on_high(me) else 1.0
	var q: Dictionary = ctx["q"]
	if ctx.get("ward", false):
		ctx["dmg"] = int(round(hit * 1.5 * fm))
		return "宿敵結界破裂！造成 %d 點傷害" % ctx["dmg"]
	var card: Dictionary = ctx.get("card", {})
	if not card.is_empty():
		return card_fx(card, fast)
	var weak := 1.5 if t.has("f") and str(t["f"].get("weak_uid", "")) != "" and q.get("uid", "") == t["f"]["weak_uid"] else 1.0
	var bo := boost if boost > 0 else 1.0
	boost = 0.0
	ctx["dmg"] = int(round(hit * GS.atk_mul() * fm * weak * hi * bo))
	var s := "普通攻擊命中%s，造成 %d 點傷害" % [t["name"], ctx["dmg"]]
	if weak > 1:
		s += "（打中弱點！）"
	if hi > 1:
		s += "（高地加成）"
	if bo > 1:
		s += "（星軌 ×%s）" % str(bo)
	return s


func card_fx(c: Dictionary, fast: bool) -> String:
	var hit := float(Cfg.MON.get("hit", 14))
	var m := float(c["m"]) * (1.25 if fast else 1.0)
	var me := hero()
	var hi := float(Cfg.TAC.get("high", 1.2)) if on_high(me) else 1.0
	var t: Dictionary = ctx["tgt"]
	var q: Dictionary = ctx["q"]
	var k: String = c["t"]
	var pre := ""
	if k == "mystery":
		k = ["hit", "heal", "shield", "energy"].pick_random()
		ctx["mys"] = k
		pre = "謎匣卡翻開是「%s」！" % {"hit": "傷害", "heal": "補血", "shield": "護盾", "energy": "卡能"}[k]
	var nm := "卡牌「%s」" % c["n"]
	if k == "hit":
		var tg := t
		if t["side"] != "foe":
			var fo := foes()
			fo.sort_custom(func(a, b): return int(a["hp"]) < int(b["hp"]))
			tg = fo[0] if not fo.is_empty() else {}
		if tg.is_empty():
			return pre + nm
		var pw := float(c.get("v", 1.0))
		if c.has("combo"):
			pw *= 1.0 + minf(0.6, float(c["combo"]) * combo)
		var bo := boost if boost > 0 else 1.0
		boost = 0.0
		var weak := 1.5 if tg.has("f") and str(tg["f"].get("weak_uid", "")) != "" and q.get("uid", "") == tg["f"]["weak_uid"] else 1.0
		var one := int(round(hit * GS.atk_mul() * pw * m * hi * weak * bo))
		ctx["ht"] = tg
		var hits := 1
		if c.has("hits"):
			hits = int(c["hits"]) + (1 if randf() < float(c.get("bonus", 0)) else 0)
		ctx["hits"] = hits
		ctx["dmg"] = one * hits
		if c.has("splash"):
			ctx["spl"] = int(round(ctx["dmg"] * float(c["splash"])))
		var s := "%s%s命中%s%s，造成 %d 點傷害" % [pre, nm, tg["name"], "，連打 %d 下" % hits if hits > 1 else "", ctx["dmg"]]
		if ctx.has("spl"):
			s += "，旁邊的敵人各 %d 點" % ctx["spl"]
		if c.has("combo") and combo > 0:
			s += "（連對 %d 題加成）" % combo
		if weak > 1:
			s += "（打中弱點！）"
		return s
	if k == "shield":
		ctx["val"] = int(round((10.0 if c["t"] == "mystery" else float(c["v"])) * m))
		return "%s%s：你得到 %d 點護盾" % [pre, nm, ctx["val"]]
	if k == "heal":
		ctx["val"] = int(round((20.0 if c["t"] == "mystery" else float(c["v"])) * m))
		return "%s%s：你回復 %d 點血量%s" % [pre, nm, ctx["val"], "，退回 %d 點卡能" % int(c["refund"]) if c.has("refund") else ""]
	if k == "energy":
		ctx["val"] = 2
		return pre + "卡能 +2"
	if k == "boost":
		ctx["val"] = snappedf(1.0 + (float(c["v"]) - 1.0) * float(c["m"]), 0.1)
		return "%s：下一次傷害 ×%s" % [nm, str(ctx["val"])]
	if k == "tempo":
		ctx["val"] = int(round(float(c["v"]) * float(c["m"])))
		return "%s：敵人行動條倒退 %d%%" % [nm, ctx["val"]]
	if k == "rally":
		ctx["val"] = int(round(hit * 0.8 * m))
		return "%s：一位同伴（電腦控制）聽到呼聲趕來" % nm
	if k == "core":
		ctx["dmg"] = int(round(hit * GS.atk_mul() * float(c["v"]) * m * hi))
		return "%s：界核的光掃過戰場，敵人各受到 %d 點傷害" % [nm, ctx["dmg"]]
	if k == "ward":
		ctx["val"] = int(round(float(c["v"]) * m))
		return "%s：你得到 %d 點護盾，下一次答錯不會被敵人趁機" % [nm, ctx["val"]]
	return nm


func card_apply(c: Dictionary, msgs: Array) -> int:
	var me := hero()
	var k: String = ctx.get("mys", c["t"])
	var hit_dmg := 0
	if k == "hit":
		var tg: Dictionary = ctx.get("ht", ctx["tgt"])
		if tg.is_empty():
			return 0
		tg["hp"] = int(tg["hp"]) - int(ctx["dmg"])
		pop(tg, "−%d" % int(ctx["dmg"]), POPC["hit"])
		hit_dmg = int(ctx["dmg"])
		if ctx.has("spl"):
			for u in foes():
				if u != tg and dist(u, tg) == 1:
					u["hp"] = int(u["hp"]) - int(ctx["spl"])
					pop(u, "−%d" % int(ctx["spl"]), POPC["hit"])
	elif k == "shield":
		me["shield"] = int(me["shield"]) + int(ctx["val"])
		pop(me, "盾 +%d" % int(ctx["val"]), POPC["block"])
	elif k == "heal":
		me["hp"] = mini(int(me["max"]), int(me["hp"]) + int(ctx["val"]))
		pop(me, "+%d" % int(ctx["val"]), POPC["heal"])
		if c.has("refund"):
			ce = mini(int(Cfg.CARD.get("maxE", 5)), ce + int(c["refund"]))
	elif k == "energy":
		ce = mini(int(Cfg.CARD.get("maxE", 5)), ce + int(ctx["val"]))
		pop(me, "卡能 +%d" % int(ctx["val"]), POPC["block"])
	elif k == "boost":
		boost = float(ctx["val"])
		pop(me, "下一擊 ×%s" % str(ctx["val"]), POPC["block"])
	elif k == "tempo":
		for u in foes():
			u["g"] = maxf(0.0, float(u["g"]) - float(ctx["val"]))
		msgs.append("敵人的動作慢了下來。")
	elif k == "rally":
		var fo := foes()
		fo.sort_custom(func(a, b): return int(a["hp"]) < int(b["hp"]))
		if not fo.is_empty():
			fo[0]["hp"] = int(fo[0]["hp"]) - int(ctx["val"])
			pop(fo[0], "−%d" % int(ctx["val"]), POPC["hit"])
		msgs.append("一位越界者（電腦控制）趕來支援，然後揮手離開。")
	elif k == "core":
		for u in foes():
			u["hp"] = int(u["hp"]) - int(ctx["dmg"])
			pop(u, "−%d" % int(ctx["dmg"]), POPC["hit"])
		msgs.append("界核的光暖暖的（界核修補 Godot 版還沒做）。")
	elif k == "ward":
		me["shield"] = int(me["shield"]) + int(ctx["val"])
		safe = true
		pop(me, "盾 +%d" % int(ctx["val"]), POPC["block"])
	return hit_dmg


# ---------- 結算（原型 tacResolve） ----------
func on_answered(ok: bool, _fast: bool, q: Dictionary) -> void:
	_duel.visible = false
	var me := hero()
	var t: Dictionary = ctx["tgt"]
	var card: Dictionary = ctx.get("card", {})
	var msgs: Array = []
	if ok:
		var xp := 12 if ctx.get("ward", false) else (5 if int(q.get("hint", 0)) > 0 else 8)
		xp_gain += xp
		var up := GS.gain_exp(xp)
		if up > 0:
			lv_up += up
			me["max"] = GS.hp_max()
			me["hp"] = int(me["hp"]) + 8 * up
			msgs.append("升級！Lv %d。" % GS.lv)
		if ctx.get("ward", false):
			t["hp"] = int(t["hp"]) - int(ctx["dmg"])
			t["f"]["ward"] = 0
			t["f"]["ward_done"] = 1
			pop(t, "−%d" % int(ctx["dmg"]), POPC["hit"])
			msgs.append("宿敵結界被打破了！")
		elif not card.is_empty():
			card_apply(card, msgs)
		else:
			t["hp"] = int(t["hp"]) - int(ctx["dmg"])
			pop(t, "−%d" % int(ctx["dmg"]), POPC["hit"])
		combo += 1
		if not card.is_empty():
			card_spent(str(card["id"]))
		elif ce < int(Cfg.CARD.get("maxE", 5)):
			ce += 1
			pop(me, "卡能 +1", POPC["block"])
	else:
		if ctx.get("ward", false):
			t["f"]["ward_try"] = int(t["f"]["ward_try"]) + 1
			if int(t["f"]["ward_try"]) >= 2:
				t["f"]["ward"] = 0
				t["f"]["ward_done"] = 1
				msgs.append("結界撐不住，自己散掉了。")
		if safe:
			safe = false
			msgs.append("守燈札護住了這次失誤：敵人的行動條沒有往前推，連對也沒有斷。")
		else:
			for u in foes():
				u["g"] = float(u["g"]) + float(Cfg.TAC.get("miss", 25))
			combo = 0
		msgs.append("卡牌「%s」沒有發動。" % card["n"] if not card.is_empty() else "這一擊落空了。")
		pop(t, "落空", POPC["miss"])
	for u in foes():
		var f: Dictionary = u["f"]
		if f.get("boss", false) and int(f["ward_done"]) == 0 and int(f["ward"]) == 0 and int(u["hp"]) > 0 and int(u["hp"]) <= int(u["max"]) * 0.55:
			f["ward"] = 1
			msgs.append("%s張開了宿敵結界！攻擊它要先讀懂結界裡的素養題。" % u["name"])
	GS.save_game()
	if not msgs.is_empty():
		add_log("".join(PackedStringArray(msgs)))
	ctx = {}
	end_turn()
	if foes().is_empty():
		win()


func sync_hp() -> void:
	GS.hp = clampi(int(hero()["hp"]), 0, GS.hp_max())
	GS.save_game()


# ---------- 輸贏（原型 tacWin / tacLose / cardWin） ----------
func win() -> void:
	if over:
		return
	over = true
	var lines: Array = []
	var bonus := 0
	var is_boss := false
	for u in units:
		if u["side"] != "foe":
			continue
		var f: Dictionary = u["f"]
		if f.get("boss", false):
			is_boss = true
			bonus += 40
		else:
			bonus += int(Cfg.MON.get("xp", 10)) + int(Cfg.MON.get("xpNeed", 2)) * int(f["need"])
	var up := GS.gain_exp(bonus)
	lv_up += up
	xp_gain += bonus
	var dust := int(Cfg.CARD.get("winDust", 2))
	GS.dust += dust
	lines.append("卡塵 +%d。" % dust)
	if is_boss:
		lines.append("守關頭目留下一張稀有卡：" + GS.card_give("x_core"))
	elif randf() < float(Cfg.CARD.get("drop", 0.25)):
		lines.append("打倒的怪掉了一張卡：" + GS.card_give(GS.card_pool().pick_random()))
	var me := hero()
	if not is_boss:
		me["hp"] = mini(GS.hp_max(), int(me["hp"]) + int(round(GS.hp_max() * 0.3)))
	sync_hp()
	var names: Array = []
	for f in foes_in:
		names.append("「%s」" % f["name"])
	var text := "%s被打回裂縫了！這場獲得 %d 經驗值。%s" % ["和".join(PackedStringArray(names)), xp_gain, "".join(PackedStringArray(lines))]
	if lv_up > 0:
		text += "\n升級到 Lv %d！" % GS.lv
	show_end(text, "回到地圖", "win")


func lose() -> void:
	if over:
		return
	over = true
	GS.heal_full()
	GS.save_game()
	show_end("你倒下了。嗶嗶把你送回%s休息。經驗值和卡牌都不會扣。" % Cfg.GAME.get("city", "交界城"), "回" + str(Cfg.GAME.get("city", "交界城")), "lose")


func show_end(text: String, btn: String, result: String) -> void:
	_cmd.visible = false
	_qp.visible = false
	_duel.visible = false
	_bottom.visible = true
	for c in _bottom_box.get_children():
		c.queue_free()
	var l := Label.new()
	l.text = text
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	l.custom_minimum_size = Vector2(minf(600.0, Cfg.view_size().x - 60.0), 0)
	_bottom_box.add_child(l)
	var b := Button.new()
	b.text = btn
	b.custom_minimum_size = Vector2(200, 48)
	b.pressed.connect(func(): finished.emit(result, {}))
	_bottom_box.add_child(b)


# ---------- 輸入：點格子、拖曳、縮放 ----------
func _unhandled_input(event: InputEvent) -> void:
	var mb := event as InputEventMouseButton
	if mb != null:
		var zr: Array = Cfg.TAC.get("zoom", [0.5, 2])
		if mb.pressed and mb.button_index == MOUSE_BUTTON_WHEEL_UP:
			var z := minf(float(zr[1]), _cam.zoom.x * 1.1)
			_cam.zoom = Vector2(z, z)
		elif mb.pressed and mb.button_index == MOUSE_BUTTON_WHEEL_DOWN:
			var z2 := maxf(float(zr[0]), _cam.zoom.x / 1.1)
			_cam.zoom = Vector2(z2, z2)
		elif mb.button_index == MOUSE_BUTTON_LEFT:
			if mb.pressed:
				_pressed = true
				_dragging = false
				_drag_from = mb.position
			else:
				if _pressed and not _dragging:
					click_cell(pixel_to_cell(get_global_mouse_position()))
				_pressed = false
				_dragging = false
		return
	var mm := event as InputEventMouseMotion
	if mm != null and _pressed:
		if not _dragging and mm.position.distance_to(_drag_from) > float(Cfg.TAC.get("drag", 8)):
			_dragging = true
		if _dragging:
			_cam.position -= mm.relative / _cam.zoom
	var mg := event as InputEventMagnifyGesture
	if mg != null:
		var zr2: Array = Cfg.TAC.get("zoom", [0.5, 2])
		var z3 := clampf(_cam.zoom.x * mg.factor, float(zr2[0]), float(zr2[1]))
		_cam.zoom = Vector2(z3, z3)


# ---------- 畫戰場 ----------
func hex_points(c: Vector2, lift: float) -> PackedVector2Array:
	var pts := PackedVector2Array()
	for i in 6:
		var a := deg_to_rad(60.0 * i - 90.0)
		pts.append(c + Vector2(cos(a), sin(a)) * hs + Vector2(0, -lift))
	return pts


func lift_of(t: String) -> float:
	return 10.0 if t == "h" else 0.0


func _draw() -> void:
	var sc := Cfg.HEX_W / 148.0
	for d in ring:
		_draw_tile(int(d["x"]), int(d["y"]), str(d["t"]), sc, Color(0.75, 0.75, 0.8))
	for y in rows:
		for x in cols:
			_draw_tile(x, y, map[y][x], sc, Color.WHITE)
	# 標示：移動範圍藍色、攻擊目標黃框
	var me := hero()
	if turn_id == "me" and mode == "move":
		for c in reach.keys():
			if c == Vector2i(int(me["x"]), int(me["y"])):
				continue
			draw_colored_polygon(hex_points(cell_pos(c.x, c.y), lift_of(tile(c.x, c.y))), Color(0.3, 0.6, 1.0, 0.38))
	if turn_id == "me" and (mode == "attack" or mode == "menu"):
		var tg := targets() if mode == "attack" else []
		for u in tg:
			var pts := hex_points(cell_pos(int(u["x"]), int(u["y"])), lift_of(tile(int(u["x"]), int(u["y"]))))
			pts.append(pts[0])
			draw_polyline(pts, Color(1, 0.85, 0.2), 4.0)
	if turn_id == "me" and not me.is_empty():
		var pts2 := hex_points(cell_pos(int(me["x"]), int(me["y"])), lift_of(tile(int(me["x"]), int(me["y"]))))
		pts2.append(pts2[0])
		draw_polyline(pts2, Color(1, 0.95, 0.6), 3.0)
	# 角色：依列排序
	var live: Array = []
	for u in units:
		if int(u["hp"]) > 0:
			live.append(u)
	live.sort_custom(func(a, b): return (a["dp"] as Vector2).y < (b["dp"] as Vector2).y)
	for u in live:
		var foot: Vector2 = u["dp"] + Vector2(0, hs * 0.45 - lift_of(tile(int(u["x"]), int(u["y"]))))
		var tx := get_tex(str(u["art"]))
		var h := 80.0 if u["side"] == "me" else (110.0 if u.get("f", {}).get("boss", false) else 66.0)
		draw_circle(foot + Vector2(0, -2), hs * 0.42, Color(0, 0, 0, 0.25))
		if tx:
			var s := h / tx.get_height()
			var size := Vector2(tx.get_width() * s, h)
			var flip: bool = u["side"] == "foe"
			if flip:
				draw_set_transform(foot, 0.0, Vector2(-1, 1))
				draw_texture_rect(tx, Rect2(Vector2(-size.x / 2, -size.y), size), false)
				draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)
			else:
				draw_texture_rect(tx, Rect2(foot - Vector2(size.x / 2, size.y), size), false)
		# 頭上的血條
		var bw := 48.0
		var top := foot + Vector2(-bw / 2, -h - 10)
		draw_rect(Rect2(top, Vector2(bw, 6)), Color(0, 0, 0, 0.6))
		var r := clampf(float(u["hp"]) / float(u["max"]), 0.0, 1.0)
		draw_rect(Rect2(top, Vector2(bw * r, 6)), Color(0.4, 0.9, 0.4) if u["side"] == "me" else Color(0.95, 0.35, 0.3))
		if int(u.get("shield", 0)) > 0:
			draw_rect(Rect2(top + Vector2(0, -5), Vector2(bw, 3)), Color(0.55, 0.8, 1))


func _draw_tile(x: int, y: int, t: String, sc: float, col: Color) -> void:
	var tx := get_tex(TERR_TEX.get(t, "hx_grass"))
	var c := cell_pos(x, y)
	if tx == null:
		draw_colored_polygon(hex_points(c, 0), Color(0.4, 0.6, 0.3))
		return
	var size := Vector2(tx.get_width() * sc, tx.get_height() * sc)
	var extra := (tx.get_height() - 184.0) * sc
	draw_texture_rect(tx, Rect2(Vector2(c.x - size.x / 2, c.y - hs - extra), size), false, col)


func pop(u: Dictionary, text: String, col: Color) -> void:
	var l := Label.new()
	l.theme = Cfg.ui_theme
	l.text = text
	l.add_theme_font_size_override("font_size", 24)
	l.add_theme_color_override("font_color", col)
	l.add_theme_color_override("font_outline_color", Color(0.1, 0.08, 0.05))
	l.add_theme_constant_override("outline_size", 6)
	add_child(l)
	l.position = cell_pos(int(u["x"]), int(u["y"])) + Vector2(-30, -110)
	var tw := create_tween()
	tw.set_parallel(true)
	tw.tween_property(l, "position", l.position + Vector2(0, -40), 1.1)
	tw.tween_property(l, "modulate:a", 0.0, 1.1).set_delay(0.4)
	tw.chain().tween_callback(l.queue_free)


# ---------- HUD ----------
func _build_hud() -> void:
	_hud = CanvasLayer.new()
	add_child(_hud)
	_ui = Cfg.ui_root()
	_hud.add_child(_ui)
	var tl := PanelContainer.new()
	tl.position = Vector2(12, 12)
	tl.add_theme_stylebox_override("panel", _glass())
	_ui.add_child(tl)
	var tv := VBoxContainer.new()
	tl.add_child(tv)
	_hp_label = Label.new()
	tv.add_child(_hp_label)
	_rec = Label.new()
	_rec.add_theme_color_override("font_color", Color(1, 1, 1, 0.75))
	_rec.add_theme_font_size_override("font_size", 16)
	_rec.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_rec.custom_minimum_size = Vector2(minf(380.0, Cfg.view_size().x - 140.0), 0)
	tv.add_child(_rec)
	# 左側指令
	_cmd = GridContainer.new()
	_cmd.columns = 2
	_cmd.position = Vector2(12, 130)
	_cmd.add_theme_constant_override("h_separation", 6)
	_cmd.add_theme_constant_override("v_separation", 6)
	_ui.add_child(_cmd)
	for pair in [["move", "移動"], ["attack", "攻擊"], ["card", "卡牌"], ["defend", "防禦"], ["wait", "待機"], ["rest", "調息"], ["flee", "逃跑"], ["cancel", "返回"]]:
		var b := Button.new()
		b.text = pair[1]
		b.custom_minimum_size = Vector2(118, 50)
		b.pressed.connect(cmd.bind(pair[0]))
		_cmd.add_child(b)
		_cmd_btns[pair[0]] = b
	# 右上：縮放（手機沒有滾輪）
	var zb := HBoxContainer.new()
	zb.set_anchors_preset(Control.PRESET_TOP_RIGHT)
	zb.grow_horizontal = Control.GROW_DIRECTION_BEGIN
	zb.offset_right = -12
	zb.offset_top = 12
	_ui.add_child(zb)
	for pair2 in [["－", 1.0 / 1.2], ["＋", 1.2]]:
		var zbtn := Button.new()
		zbtn.text = pair2[0]
		zbtn.custom_minimum_size = Vector2(48, 44)
		zbtn.focus_mode = Control.FOCUS_NONE
		zbtn.pressed.connect(_zoom_by.bind(float(pair2[1])))
		zb.add_child(zbtn)
	# 左下：行動順序
	_order = VBoxContainer.new()
	_order.set_anchors_preset(Control.PRESET_BOTTOM_LEFT)
	_order.grow_vertical = Control.GROW_DIRECTION_BEGIN
	_order.offset_left = 12
	_order.offset_bottom = -12
	_order.add_theme_constant_override("separation", 2)
	_ui.add_child(_order)
	# 右下：戰鬥紀錄（最新一條最亮）
	_log = VBoxContainer.new()
	_log.set_anchors_preset(Control.PRESET_BOTTOM_RIGHT)
	_log.grow_horizontal = Control.GROW_DIRECTION_BEGIN
	_log.grow_vertical = Control.GROW_DIRECTION_BEGIN
	_log.offset_right = -12
	_log.offset_bottom = -12
	_log.custom_minimum_size = Vector2(_log_w(), 0)
	_ui.add_child(_log)
	# 下方面板：攻擊配卡、輔助卡、結算
	_bottom = PanelContainer.new()
	_bottom.add_theme_stylebox_override("panel", _glass())
	_bottom.set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
	_bottom.grow_horizontal = Control.GROW_DIRECTION_BOTH
	_bottom.grow_vertical = Control.GROW_DIRECTION_BEGIN
	_bottom.offset_bottom = -12
	_bottom.custom_minimum_size = Vector2(minf(960.0, Cfg.view_size().x - 16.0), 0)
	_bottom.visible = false
	_ui.add_child(_bottom)
	_bottom_box = VBoxContainer.new()
	_bottom.add_child(_bottom_box)
	# 對峙：上方 20%
	_duel = PanelContainer.new()
	_duel.add_theme_stylebox_override("panel", _glass())
	_duel.anchor_left = 0.0
	_duel.anchor_right = 1.0
	_duel.anchor_top = 0.0
	_duel.anchor_bottom = 0.2
	_duel.visible = false
	_ui.add_child(_duel)
	var dh := HBoxContainer.new()
	dh.alignment = BoxContainer.ALIGNMENT_CENTER
	dh.add_theme_constant_override("separation", 40)
	_duel.add_child(dh)
	_duel_me = TextureRect.new()
	_duel_me.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_duel_me.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	_duel_me.custom_minimum_size = Vector2(110, 110)
	dh.add_child(_duel_me)
	_duel_info = Label.new()
	_duel_info.add_theme_font_size_override("font_size", 22)
	dh.add_child(_duel_info)
	_duel_foe = TextureRect.new()
	_duel_foe.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_duel_foe.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	_duel_foe.flip_h = true
	_duel_foe.custom_minimum_size = Vector2(110, 110)
	dh.add_child(_duel_foe)
	# 題目：下方 80%
	_qp = QuestionPanel.new()
	_qp.anchor_left = 0.0
	_qp.anchor_right = 1.0
	_qp.anchor_top = 0.2
	_qp.anchor_bottom = 1.0
	_qp.offset_left = 8
	_qp.offset_right = -8
	_qp.offset_top = 6
	_qp.offset_bottom = -8
	_qp.visible = false
	_qp.answered.connect(on_answered)
	_ui.add_child(_qp)


func _zoom_by(f: float) -> void:
	var zr: Array = Cfg.TAC.get("zoom", [0.5, 2])
	var z := clampf(_cam.zoom.x * f, float(zr[0]), float(zr[1]))
	_cam.zoom = Vector2(z, z)


func _glass() -> StyleBoxFlat:
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0.1, 0.12, 0.16, 0.78)
	sb.set_corner_radius_all(12)
	sb.set_content_margin_all(10)
	return sb


func _log_w() -> float:
	return minf(440.0, Cfg.view_size().x - 200.0)


func add_log(s: String) -> void:
	if s == "":
		return
	log_lines.push_front(s)
	while log_lines.size() > 3:
		log_lines.pop_back()
	if _log == null:
		return
	for c in _log.get_children():
		c.queue_free()
	var alpha := [1.0, 0.55, 0.25]
	for i in range(log_lines.size() - 1, -1, -1):
		var l := Label.new()
		l.text = log_lines[i]
		l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		l.custom_minimum_size = Vector2(_log_w(), 0)
		l.add_theme_color_override("font_color", Color(1, 0.93, 0.7) if i == 0 else Color.WHITE)
		l.add_theme_color_override("font_outline_color", Color(0, 0, 0))
		l.add_theme_constant_override("outline_size", 5)
		l.add_theme_font_size_override("font_size", 17)
		l.modulate.a = alpha[i]
		_log.add_child(l)


func update_order() -> void:
	if _order == null:
		return
	var live: Array = []
	for u in units:
		if int(u["hp"]) > 0:
			live.append(u)
	var gv := func(u): return 100.0 if (u["id"] == turn_id or u["id"] == acting_id) else clampf(float(u["g"]), 0.0, 100.0)
	live.sort_custom(func(a, b): return gv.call(a) > gv.call(b))
	var kids := _order.get_children()
	if kids.size() != live.size():
		for c in kids:
			c.queue_free()
		kids = []
		for u in live:
			var row := PanelContainer.new()
			row.add_theme_stylebox_override("panel", _glass())
			var h := HBoxContainer.new()
			row.add_child(h)
			var ic := TextureRect.new()
			ic.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
			ic.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
			ic.custom_minimum_size = Vector2(28, 28)
			h.add_child(ic)
			var v := VBoxContainer.new()
			h.add_child(v)
			var l := Label.new()
			l.add_theme_font_size_override("font_size", 15)
			v.add_child(l)
			var bar := ProgressBar.new()
			bar.custom_minimum_size = Vector2(150, 6)
			bar.show_percentage = false
			v.add_child(bar)
			_order.add_child(row)
			kids.append(row)
	for i in live.size():
		var u: Dictionary = live[i]
		var row: PanelContainer = kids[i]
		var h: HBoxContainer = row.get_child(0)
		(h.get_child(0) as TextureRect).texture = get_tex(str(u["art"]))
		var v: VBoxContainer = h.get_child(1)
		(v.get_child(0) as Label).text = "%s %d/%d" % ["你" if u["side"] == "me" else u["name"], maxi(0, int(u["hp"])), int(u["max"])]
		(v.get_child(1) as ProgressBar).value = gv.call(u)
		row.modulate = Color(1, 0.95, 0.6) if (u["id"] == turn_id or u["id"] == acting_id) else Color.WHITE


func refresh_ui() -> void:
	if _hp_label == null:
		return
	var me := hero()
	var pip := ""
	for i in int(Cfg.CARD.get("maxE", 5)):
		pip += "◆" if i < ce else "◇"
	_hp_label.text = "HP %d/%d%s　卡能 %s　連對 %d%s%s" % [int(me["hp"]), int(me["max"]), "（盾 %d）" % int(me["shield"]) if int(me["shield"]) > 0 else "",
		pip, combo, "　下一擊 ×%s" % str(boost) if boost > 0 else "", "　守燈中" if safe else ""]
	var my_turn := turn_id == "me" and mode != "ask" and not over
	if my_turn:
		var rc := recommend()
		_rec.text = "推薦：%s，%s" % [rc["n"], rc["why"]] if not rc.is_empty() else ""
	else:
		_rec.text = "行動條跑滿就輪到誰出手。可以拖曳戰場、滾輪縮放、點角色看資料。"
	_cmd.visible = my_turn
	if my_turn:
		var me_x := int(me["x"])
		_cmd_btns["move"].disabled = moved
		_cmd_btns["attack"].text = "攻擊\n可配卡" if not attack_cards().is_empty() else "攻擊"
		_cmd_btns["card"].text = "卡牌\n輔助・卡能 %d" % ce
		_cmd_btns["card"].disabled = support_cards().is_empty()
		_cmd_btns["flee"].disabled = me_x != 0
		_cmd_btns["cancel"].visible = mode != "menu"
	_render_bottom()
	update_order()


func _render_bottom() -> void:
	if over:
		return
	for c in _bottom_box.get_children():
		c.queue_free()
	var my_turn := turn_id == "me" and not over
	_log.visible = true
	_order.visible = true
	if not my_turn or (mode != "attack" and mode != "card"):
		_bottom.visible = false
		return
	_bottom.visible = true
	if Cfg.narrow():
		_log.visible = false
		_order.visible = false
	var row := HFlowContainer.new()
	row.add_theme_constant_override("h_separation", 8)
	row.add_theme_constant_override("v_separation", 8)
	_bottom_box.add_child(row)
	if mode == "attack":
		var tip := Label.new()
		tip.text = "選普通攻擊或一張攻擊卡，再點亮黃框的敵人（射程 %d）。答對卡上那個單元的題目才發動。" % attack_range()
		tip.add_theme_font_size_override("font_size", 15)
		tip.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		_bottom_box.add_child(tip)
		var nb_ := _card_button({"n": "普通攻擊", "c": 0, "d": "造成 100% 傷害，答對卡能 +1", "ic": "c_atk", "w": world_id}, attack_card == "", false)
		nb_.pressed.connect(_pick_attack.bind(""))
		row.add_child(nb_)
		for id in attack_cards():
			var c := GS.card_of(id)
			var b := _card_button(c, attack_card == id, int(c["c"]) > ce)
			b.pressed.connect(_pick_attack.bind(id))
			row.add_child(b)
	else:
		var tip2 := Label.new()
		var na := attack_cards().size()
		tip2.text = "點一張輔助卡打出，要答對卡上單元的題目。%s" % ("另外 %d 張攻擊卡在「攻擊」裡用。" % na if na > 0 else "")
		tip2.add_theme_font_size_override("font_size", 15)
		tip2.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		_bottom_box.add_child(tip2)
		for id in support_cards():
			var c2 := GS.card_of(id)
			var b2 := _card_button(c2, false, int(c2["c"]) > ce)
			b2.pressed.connect(ask_support.bind(id))
			row.add_child(b2)
	var info := Label.new()
	info.text = "牌庫 %d・用過 %d%s" % [draw_pile.size(), discard.size(), "・%s共鳴" % Cfg.world(reso).get("name", "") if reso != "" else ""]
	info.add_theme_font_size_override("font_size", 14)
	_bottom_box.add_child(info)


func _pick_attack(id: String) -> void:
	attack_card = "" if attack_card == id else id
	focus_targets()
	refresh_ui()


## 卡面：上緣顏色分世界，左上是卡能，下方是說明和出題單元
func _card_button(c: Dictionary, selected: bool, dis: bool) -> Button:
	var b := Button.new()
	b.custom_minimum_size = Vector2(118, 150) if Cfg.narrow() else Vector2(150, 160)
	b.disabled = dis
	b.toggle_mode = false
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0.98, 0.95, 0.86) if not dis else Color(0.6, 0.6, 0.6)
	sb.border_color = Color(1, 0.8, 0.2) if selected else (Color(0.75, 0.55, 0.2) if c.get("w", "") == "gear" else Color(0.2, 0.6, 0.65))
	sb.set_border_width_all(2)
	sb.border_width_top = 8
	sb.set_corner_radius_all(8)
	b.add_theme_stylebox_override("normal", sb)
	b.add_theme_stylebox_override("hover", sb)
	b.add_theme_stylebox_override("pressed", sb)
	b.add_theme_stylebox_override("disabled", sb)
	var v := VBoxContainer.new()
	v.set_anchors_preset(Control.PRESET_FULL_RECT)
	v.offset_left = 6
	v.offset_right = -6
	v.offset_top = 10
	v.offset_bottom = -4
	v.mouse_filter = Control.MOUSE_FILTER_IGNORE
	b.add_child(v)
	var head := Label.new()
	var stars := ""
	if c.has("lv"):
		stars = "　" + "★".repeat(int(c["lv"]))
	head.text = "%s %s%s" % ["◆%d" % int(c.get("c", 0)) if int(c.get("c", 0)) > 0 else "", c.get("n", ""), stars]
	head.add_theme_color_override("font_color", Color(0.2, 0.15, 0.08))
	head.add_theme_font_size_override("font_size", 15)
	head.mouse_filter = Control.MOUSE_FILTER_IGNORE
	v.add_child(head)
	var ic := TextureRect.new()
	ic.texture = get_tex(str(c.get("ic", "c_atk")))
	ic.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	ic.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	ic.custom_minimum_size = Vector2(0, 40)
	ic.mouse_filter = Control.MOUSE_FILTER_IGNORE
	v.add_child(ic)
	var d := Label.new()
	d.text = str(c.get("d", ""))
	d.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	d.add_theme_color_override("font_color", Color(0.25, 0.2, 0.15))
	d.add_theme_font_size_override("font_size", 12)
	d.mouse_filter = Control.MOUSE_FILTER_IGNORE
	v.add_child(d)
	if c.has("id"):
		var u := GS.card_unit(c)
		var ul := Label.new()
		ul.text = "出題：" + str(u.get("name", ""))
		ul.add_theme_color_override("font_color", Color(0.4, 0.3, 0.15))
		ul.add_theme_font_size_override("font_size", 11)
		ul.mouse_filter = Control.MOUSE_FILTER_IGNORE
		v.add_child(ul)
	return b
