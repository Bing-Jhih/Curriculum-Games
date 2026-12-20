extends Node2D
## 行走地圖：2.5D 斜角、全方向移動（交界城、齒輪界、潮港界）。
## 對應原型 newF / mapView / fieldTick / moveHero / promptTick / monTick。
## 鍵盤方向鍵或 WASD 走路，也可以點地面自動走過去；走近可互動的東西會先跳「是／不要」提示。

signal encounter(mon: Dictionary)          # 碰到野外的怪或守關頭目
signal enter_world(world_id: String)       # 在城門選了要去的世界
signal leave_field                         # 從野外最下面走出去，回交界城
signal open_cards                          # 打開卡牌頁
signal back_title                          # 回標題換年級

const WALL_H := 12.0
const ACT_NAME := {
	"talk": "看看", "guild": "聯軍分隊", "shop": "交易所", "wb": "世界頭目告示板", "master": "拜師",
	"quest": "任務板", "village": "萌芽村", "gate": "出城前往各界",
}
const NOT_YET := {
	"guild": "聯軍分隊（組隊、模擬玩家）Godot 版還沒做，這版只能單人。",
	"shop": "交易所 Godot 版還沒做。",
	"wb": "世界頭目 Godot 版還沒做。",
	"master": "流派和招式 Godot 版還沒做；戰鬥先用普通攻擊和裂紋卡。",
	"quest": "任務板 Godot 版還沒做。",
	"village": "萌芽村（一二年級新手區）原型也還沒有地圖。",
}
const TILE_TEX := {
	".": "t_cobble", ":": "t_cobble2", ",": "t_grass", ";": "t_grass2", "=": "t_path", "-": "t_path_h",
	"~": "t_water", "|": "t_river", "#": "t_wtop",
}

var map_id := "town"
var spawn := Vector2i(16, 18)
var grid: PackedStringArray = []
var W := 0
var H := 0
var hero := Vector2.ZERO
var face := "b"
var walking := 0.0
var path: Array = []
var monsters: Array = []
var boss: Dictionary = {}
var wins := 0
var barrier_open := false
var blocked: Dictionary = {}
var objs: Array = []
var busy := false
var respawn_at: Array = []
var msg_on_enter := ""
var _pending: Dictionary = {}       # 點了建築或 NPC：走到旁邊後直接打開
var calm_until := 0                # 逃跑後幾毫秒內碰到怪不會開打（原型 F.calm）

var _tex: Dictionary = {}
var _cam: Camera2D
var _hud: CanvasLayer
var _ui: Control
var _stat: Label
var _place: Label
var _note_panel: PanelContainer
var _note_label: Label
var _note_t := 0
var _prompt: PanelContainer
var _prompt_label: Label
var _prompt_obj: Dictionary = {}
var _declined: Dictionary = {}
var _gate_box: PanelContainer
var _mon_t := 0.0


func _ready() -> void:
	grid = PackedStringArray(Cfg.MAPS.get(map_id, []))
	H = grid.size()
	W = grid[0].length() if H > 0 else 0
	hero = Vector2(spawn)
	_cam = Camera2D.new()
	var z := clampf(Cfg.view_size().x / 760.0, 0.8, 1.5)
	_cam.zoom = Vector2(z, z)
	_cam.position_smoothing_enabled = true
	add_child(_cam)
	_cam.make_current()
	if map_id == "town":
		_build_town()
	else:
		for i in int(Cfg.FIELD.get("mons", 13)):
			_spawn_mon()
		_place_boss()
	_build_hud()
	if msg_on_enter != "":
		note(msg_on_enter)


# ---------- 座標 ----------
func iso(p: Vector2) -> Vector2:
	return Vector2((p.x - p.y) * Cfg.ISO_X, (p.x + p.y) * Cfg.ISO_Y)


func inv(s: Vector2) -> Vector2:
	return Vector2(s.x / (2.0 * Cfg.ISO_X) + s.y / (2.0 * Cfg.ISO_Y), s.y / (2.0 * Cfg.ISO_Y) - s.x / (2.0 * Cfg.ISO_X))


func tile_at(x: int, y: int) -> String:
	if y < 0 or y >= H or x < 0 or x >= grid[y].length():
		return "#"
	return grid[y][x]


func passable(x: int, y: int) -> bool:
	var t := tile_at(x, y)
	if t == "#" or t == "~":
		return false
	if t == "|" and not barrier_open:
		return false
	return not blocked.has(Vector2i(x, y))


func free_at(p: Vector2) -> bool:
	var r: float = Cfg.HERO_R
	for d in [Vector2(-r, -r), Vector2(r, -r), Vector2(-r, r), Vector2(r, r)]:
		var c: Vector2 = p + d
		if not passable(int(round(c.x)), int(round(c.y))):
			return false
	return true


func is_grass(x: int, y: int) -> bool:
	var t := tile_at(x, y)
	return t == "," or t == ";"


func get_tex(nm: String) -> Texture2D:
	if not _tex.has(nm):
		_tex[nm] = Cfg.tex(nm)
	return _tex[nm]


# ---------- 交界城的建築和擺設（原型 FOBJ.town、ISOART） ----------
func _build_town() -> void:
	for o in Cfg.FOBJ_TOWN:
		var b: Array = o.get("b", [0, 0, 1, 1])
		var bx := int(b[0])
		var by := int(b[1])
		var bw := int(b[2])
		var bh := int(b[3])
		var e: Dictionary = (o as Dictionary).duplicate(true)
		e["bx"] = bx
		e["by_"] = by
		e["bw"] = bw
		e["bh"] = bh
		if o.has("npc"):
			e["tex"] = {"gear": "npc_gear", "tide": "npc_tide", "quest": "npc_guild"}.get(o.get("npc"), "npc_guild")
		elif o.has("n"):
			e["tex"] = o.get("n")
		elif o.has("farm"):
			e["tex"] = o.get("farm")
		objs.append(e)
		if o.has("farm") or o.get("act", "") == "village" and not o.has("n"):
			continue
		for yy in range(by, by + bh):
			for xx in range(bx, bx + bw):
				blocked[Vector2i(xx, yy)] = true


func _obj_dist(o: Dictionary) -> float:
	var best := 999.0
	for yy in range(int(o["by_"]), int(o["by_"]) + int(o["bh"])):
		for xx in range(int(o["bx"]), int(o["bx"]) + int(o["bw"])):
			best = minf(best, hero.distance_to(Vector2(xx, yy)))
	return best


# ---------- 野外的怪（原型 spawnMon / mkFoe / monTick） ----------
func barrier_row() -> int:
	for y in H:
		if grid[y].contains("|"):
			return y
	return 0


func _spawn_mon() -> void:
	var top := barrier_row() + 1
	for k in 200:
		var x := randi_range(1, W - 2)
		var y := randi_range(top, H - 8)
		if not is_grass(x, y) or hero.distance_to(Vector2(x, y)) < 6.0:
			continue
		var clash := false
		for m in monsters:
			if (m["pos"] as Vector2).distance_to(Vector2(x, y)) < 2.0:
				clash = true
		if clash:
			continue
		var foe := make_foe(false)
		monsters.append({"pos": Vector2(x, y), "from": Vector2(x, y), "to": Vector2(x, y), "t": 1.0, "foe": foe})
		return


func _place_boss() -> void:
	var foe := make_foe(true)
	boss = {"pos": Vector2(W / 2, 3), "foe": foe}


## 遭遇戰的怪：隨機挑這一學年的一個單元當弱點，單元段越後面，怪物等級越高、要答對的題數越多（原型 mkFoe）
func make_foe(is_boss: bool) -> Dictionary:
	var w := Cfg.world(map_id)
	var g := GS.grade
	var key := Cfg.unit_key(map_id, g)
	var us := QB.unit_list(key)
	var MON := Cfg.MON
	var hit := float(MON.get("hit", 14))
	var f: Array
	var seg := 10
	var need := 0
	var weak := {}
	if is_boss:
		f = w["foes"][3]
		need = Cfg.need_of(MON.get("bossNeed", []), g)
	else:
		weak = us.pick_random() if not us.is_empty() else {}
		seg = int(weak.get("seg", 5))
		f = w["foes"][0 if seg <= 3 else (1 if seg <= 7 else 2)]
		need = Cfg.need_of(MON.get("need", []), seg)
	var mx := 0
	if is_boss:
		mx = int(round((need - 1) * hit)) + int(round(hit * 1.5))
	else:
		mx = int(round(need * hit))
	return {
		"name": f[0], "art": f[5], "boss": is_boss, "lv": (g - 1) * 10 + seg, "need": need, "max": mx,
		"atk": int(MON.get("bossAtk", 13)) if is_boss else int(round(float(MON.get("atk", 7)) + float(MON.get("atkSeg", 0.6)) * seg)),
		"spd": 7.0 if is_boss else 8.0 + mini(3, seg / 3), "world": map_id, "key": key,
		"weak_uid": weak.get("id", ""), "weak_name": weak.get("name", ""),
	}


func _mon_tick(delta: float) -> void:
	_mon_t += delta
	for m in monsters:
		m["t"] = minf(1.0, float(m["t"]) + delta / Cfg.MON_STEP)
		m["pos"] = (m["from"] as Vector2).lerp(m["to"], float(m["t"]))
	if _mon_t >= Cfg.MON_STEP:
		_mon_t = 0.0
		for m in monsters:
			var c: Vector2 = m["to"]
			m["from"] = c
			m["t"] = 0.0
			if randf() < 0.45:
				var dirs := [Vector2(1, 0), Vector2(-1, 0), Vector2(0, 1), Vector2(0, -1)]
				var d: Vector2 = dirs.pick_random()
				var n: Vector2 = c + d
				if is_grass(int(n.x), int(n.y)):
					m["to"] = n
	var now := Time.get_ticks_msec()
	for i in range(respawn_at.size() - 1, -1, -1):
		if now >= int(respawn_at[i]):
			respawn_at.remove_at(i)
			_spawn_mon()


# ---------- 每一格 ----------
func _process(delta: float) -> void:
	if busy:
		return
	if map_id != "town":
		_mon_tick(delta)
	var v := Vector2.ZERO
	if Input.is_action_pressed("ui_left") or Input.is_physical_key_pressed(KEY_A):
		v.x -= 1
	if Input.is_action_pressed("ui_right") or Input.is_physical_key_pressed(KEY_D):
		v.x += 1
	if Input.is_action_pressed("ui_up") or Input.is_physical_key_pressed(KEY_W):
		v.y -= 1
	if Input.is_action_pressed("ui_down") or Input.is_physical_key_pressed(KEY_S):
		v.y += 1
	var move := Vector2.ZERO
	if v != Vector2.ZERO:
		path = []
		move = inv(v).normalized()
		_set_face(v)
	elif not path.is_empty():
		var goal: Vector2 = path[0]
		var d := goal - hero
		if d.length() < 0.12:
			path.remove_at(0)
		else:
			move = d.normalized()
			_set_face(iso(move))
	if move != Vector2.ZERO:
		var step := move * Cfg.HERO_SPEED * delta
		if free_at(hero + step):
			hero += step
		elif free_at(hero + Vector2(step.x, 0)):
			hero += Vector2(step.x, 0)
		elif free_at(hero + Vector2(0, step.y)):
			hero += Vector2(0, step.y)
		else:
			path = []
		walking += delta
	else:
		walking = 0.0
	_cam.position = iso(hero)
	if not _pending.is_empty() and path.is_empty():
		var o := _pending
		_pending = {}
		if _obj_dist(o) <= Cfg.PROMPT_R + 0.3:
			_do_act(o)
	_check_contact()
	_check_prompt()
	_update_hud()
	queue_redraw()


func _set_face(screen_v: Vector2) -> void:
	if absf(screen_v.x) > absf(screen_v.y):
		face = "r" if screen_v.x > 0 else "l"
	else:
		face = "f" if screen_v.y > 0 else "b"


func _check_contact() -> void:
	if map_id == "town":
		return
	if hero.y > H - 1.6:
		busy = true
		leave_field.emit()
		return
	if Time.get_ticks_msec() < calm_until:
		return
	for m in monsters:
		if (m["pos"] as Vector2).distance_to(hero) < Cfg.TOUCH_R:
			_start_fight(m)
			return
	if not boss.is_empty() and barrier_open and (boss["pos"] as Vector2).distance_to(hero) < Cfg.TOUCH_R + 0.5:
		_start_fight(boss)


func _start_fight(m: Dictionary) -> void:
	busy = true
	path = []
	_hide_prompt()
	encounter.emit(m)


## 戰鬥結束回到地圖：win 時把那隻怪拿掉、過一陣子再補一隻；打贏 FIELD.wins 場打開結界
func on_battle_end(result: String, m: Dictionary) -> void:
	set_active(true)
	if result == "win":
		if m == boss:
			boss = {}
			note("守關頭目倒下了！%s 暫時安全了。往南走出去就能回%s。" % [Cfg.world(map_id).get("name", ""), Cfg.GAME.get("city", "交界城")])
		else:
			monsters.erase(m)
			respawn_at.append(Time.get_ticks_msec() + int(float(Cfg.FIELD.get("respawn", 15)) * 1000))
			wins += 1
			if wins >= int(Cfg.FIELD.get("wins", 3)) and not barrier_open:
				barrier_open = true
				note("北邊的結界打開了！守關頭目在裡面等你。")
	elif result == "flee":
		calm_until = Time.get_ticks_msec() + 4000
		var away := hero - (m["pos"] as Vector2)
		if away.length() < 0.01:
			away = Vector2(0, 1)
		var target := hero + away.normalized() * 1.5
		if free_at(target):
			hero = target


# ---------- 互動提示（原型 IPROMPT / promptTick） ----------
func _check_prompt() -> void:
	if map_id != "town" or _gate_box.visible:
		return
	var near: Dictionary = {}
	var best := Cfg.PROMPT_R
	for o in objs:
		if not o.has("act"):
			continue
		var d := _obj_dist(o)
		if d < best:
			best = d
			near = o
	for k in _declined.keys():
		var o2: Dictionary = _declined[k]
		if _obj_dist(o2) > Cfg.PROMPT_R + 0.5:
			_declined.erase(k)
	if near.is_empty() or _declined.has(objs.find(near)):
		_hide_prompt()
		return
	if near != _prompt_obj:
		_prompt_obj = near
		var act: String = near.get("act", "")
		_prompt_label.text = ACT_NAME.get(act, "看看") + "？"
		_prompt.visible = true


func _hide_prompt() -> void:
	_prompt_obj = {}
	if _prompt:
		_prompt.visible = false


func _on_prompt_yes() -> void:
	_do_act(_prompt_obj)


func _do_act(o: Dictionary) -> void:
	if o.is_empty():
		return
	_declined[objs.find(o)] = o
	_hide_prompt()
	var act: String = o.get("act", "")
	if act == "talk":
		note(str(o.get("say", "")))
	elif act == "gate":
		_gate_box.visible = true
	else:
		note(NOT_YET.get(act, "這裡 Godot 版還沒做。"))


func _on_prompt_no() -> void:
	_declined[objs.find(_prompt_obj)] = _prompt_obj
	_hide_prompt()


func _choose_world(id: String) -> void:
	_gate_box.visible = false
	if not Cfg.world_open(id, GS.grade):
		note("%s從%s開放。" % [Cfg.world(id).get("name", ""), Cfg.GRADE_SHORT.get(int(Cfg.world(id).get("from", 1)), "")])
		return
	busy = true
	enter_world.emit(id)


# ---------- 點地面走過去 ----------
func _unhandled_input(event: InputEvent) -> void:
	if busy:
		return
	var mb := event as InputEventMouseButton
	if mb != null and mb.pressed:
		if mb.button_index == MOUSE_BUTTON_WHEEL_UP:
			_cam.zoom = (_cam.zoom * 1.1).clamp(Vector2(0.8, 0.8), Vector2(2.6, 2.6))
		elif mb.button_index == MOUSE_BUTTON_WHEEL_DOWN:
			_cam.zoom = (_cam.zoom / 1.1).clamp(Vector2(0.8, 0.8), Vector2(2.6, 2.6))
		elif mb.button_index == MOUSE_BUTTON_LEFT:
			if _note_panel.visible:
				if Time.get_ticks_msec() - _note_t > 250:
					_note_panel.visible = false
				return
			_on_tap(get_global_mouse_position())


## 點地圖：點到建築、NPC、告示牌就走到旁邊並打開；點地面就走過去
func _on_tap(screen: Vector2) -> void:
	var w := inv(screen)
	var cell := Vector2i(int(round(w.x)), int(round(w.y)))
	var hit: Dictionary = {}
	for o in objs:
		if not o.has("act"):
			continue
		var inside: bool = cell.x >= int(o["bx"]) and cell.x < int(o["bx"]) + int(o["bw"]) and cell.y >= int(o["by_"]) and cell.y < int(o["by_"]) + int(o["bh"])
		if inside or _obj_rect(o).has_point(screen):
			hit = o
			break
	if hit.is_empty():
		_pending = {}
		_go_to(w)
		return
	if _obj_dist(hit) <= Cfg.PROMPT_R:
		path = []
		_do_act(hit)
		return
	# 走到建築旁邊離你最近、走得到的格子
	var best := Vector2i(-999, -999)
	var best_d := 1e9
	for yy in range(int(hit["by_"]) - 1, int(hit["by_"]) + int(hit["bh"]) + 1):
		for xx in range(int(hit["bx"]) - 1, int(hit["bx"]) + int(hit["bw"]) + 1):
			if not passable(xx, yy):
				continue
			var d := hero.distance_to(Vector2(xx, yy))
			if d < best_d:
				best_d = d
				best = Vector2i(xx, yy)
	if best.x == -999:
		return
	_go_to(Vector2(best))
	if not path.is_empty():
		_pending = hit


func _go_to(target: Vector2) -> void:
	var goal := Vector2i(int(round(target.x)), int(round(target.y)))
	var start := Vector2i(int(round(hero.x)), int(round(hero.y)))
	if not passable(goal.x, goal.y):
		return
	var prev: Dictionary = {start: start}
	var q: Array = [start]
	var found := false
	while not q.is_empty():
		var c: Vector2i = q.pop_front()
		if c == goal:
			found = true
			break
		for d in [Vector2i(1, 0), Vector2i(-1, 0), Vector2i(0, 1), Vector2i(0, -1)]:
			var n: Vector2i = c + d
			if prev.has(n) or not passable(n.x, n.y):
				continue
			prev[n] = c
			q.append(n)
	if not found:
		return
	var cells: Array = []
	var c2 := goal
	while c2 != start:
		cells.push_front(Vector2(c2))
		c2 = prev[c2]
	cells.append(target)
	path = cells


# ---------- 畫面 ----------
func _draw() -> void:
	var view := get_viewport_rect().size / _cam.zoom
	var center := _cam.get_screen_center_position()
	var rect := Rect2(center - view / 2 - Vector2(80, 120), view + Vector2(160, 240))
	# 地面
	for y in H:
		for x in grid[y].length():
			var t := grid[y][x]
			var c := iso(Vector2(x, y))
			if not rect.has_point(c) or t == "#":
				continue
			_diamond(c, t)
	# 牆、建築、角色依深度排序後再畫
	var items: Array = []
	for y in H:
		for x in grid[y].length():
			if grid[y][x] == "#":
				var c := iso(Vector2(x, y))
				if rect.has_point(c):
					items.append({"d": x + y, "k": "wall", "c": c})
	for o in objs:
		items.append({"d": int(o["bx"]) + int(o["bw"]) - 1 + int(o["by_"]) + int(o["bh"]) - 1, "k": "obj", "o": o})
	for m in monsters:
		var p: Vector2 = m["pos"]
		items.append({"d": p.x + p.y, "k": "mon", "m": m})
	if not boss.is_empty():
		var bp: Vector2 = boss["pos"]
		items.append({"d": bp.x + bp.y, "k": "boss", "m": boss})
	items.append({"d": hero.x + hero.y + 0.01, "k": "hero"})
	items.sort_custom(func(a, b): return float(a["d"]) < float(b["d"]))
	var hero_drawn := false
	var hero_box := Rect2(iso(hero) - Vector2(16, 60), Vector2(32, 56))
	for it in items:
		var k: String = it["k"]
		if k == "wall":
			_wall(it["c"])
		elif k == "obj":
			# 主角走到建築、樹後面時，擋在前面的東西變半透明（原型 seeThru）
			var o2: Dictionary = it["o"]
			var see := hero_drawn and _obj_rect(o2).intersects(hero_box)
			_draw_obj(o2, Color(1, 1, 1, 0.45) if see else Color.WHITE)
		elif k == "mon":
			var m2: Dictionary = it["m"]
			_sprite(str(m2["foe"]["art"]), iso(m2["pos"]), 54.0, Color.WHITE)
		elif k == "boss":
			var m3: Dictionary = it["m"]
			_sprite(str(m3["foe"]["art"]), iso(m3["pos"]), 96.0, Color.WHITE if barrier_open else Color(0.7, 0.7, 0.8))
		else:
			hero_drawn = true
			var bob := sin(walking * 14.0) * 2.0 if walking > 0.0 else 0.0
			_sprite(_hero_tex(), iso(hero) + Vector2(0, bob - 2), 64.0, Color.WHITE)


func _diamond(c: Vector2, t: String) -> void:
	var pts := PackedVector2Array([c + Vector2(0, -Cfg.ISO_Y), c + Vector2(Cfg.ISO_X, 0), c + Vector2(0, Cfg.ISO_Y), c + Vector2(-Cfg.ISO_X, 0)])
	var uv := PackedVector2Array([Vector2(0, 0), Vector2(1, 0), Vector2(1, 1), Vector2(0, 1)])
	var tx := get_tex(TILE_TEX.get(t, "t_grass"))
	var col := Color.WHITE
	if t == "|":
		col = Color(0.6, 0.85, 1.0, 0.55) if barrier_open else Color(0.55, 0.75, 1.0)
	var cols := PackedColorArray([col, col, col, col])
	if tx:
		draw_polygon(pts, cols, uv, tx)
	else:
		draw_colored_polygon(pts, Color(0.4, 0.6, 0.3))
	if t == "|" and not barrier_open:
		draw_polyline(PackedVector2Array([pts[0], pts[1], pts[2], pts[3], pts[0]]), Color(0.7, 0.9, 1.0), 2.0)


func _wall(c: Vector2) -> void:
	var up := Vector2(0, -WALL_H)
	var top := PackedVector2Array([c + Vector2(0, -Cfg.ISO_Y) + up, c + Vector2(Cfg.ISO_X, 0) + up, c + Vector2(0, Cfg.ISO_Y) + up, c + Vector2(-Cfg.ISO_X, 0) + up])
	var left := PackedVector2Array([c + Vector2(-Cfg.ISO_X, 0) + up, c + Vector2(0, Cfg.ISO_Y) + up, c + Vector2(0, Cfg.ISO_Y), c + Vector2(-Cfg.ISO_X, 0)])
	var right := PackedVector2Array([c + Vector2(0, Cfg.ISO_Y) + up, c + Vector2(Cfg.ISO_X, 0) + up, c + Vector2(Cfg.ISO_X, 0), c + Vector2(0, Cfg.ISO_Y)])
	draw_colored_polygon(left, Color(0.36, 0.3, 0.26))
	draw_colored_polygon(right, Color(0.28, 0.23, 0.2))
	var tx := get_tex("t_wtop")
	var w := Color.WHITE
	if tx:
		draw_polygon(top, PackedColorArray([w, w, w, w]), PackedVector2Array([Vector2(0, 0), Vector2(1, 0), Vector2(1, 1), Vector2(0, 1)]), tx)
	else:
		draw_colored_polygon(top, Color(0.5, 0.45, 0.4))


## 畫一張站在 foot 上的圖，高度 h 像素（腳底對齊 foot）
func _sprite(nm: String, foot: Vector2, h: float, col: Color, flip := false) -> void:
	var tx := get_tex(nm)
	if tx == null:
		draw_circle(foot + Vector2(0, -h / 2), h / 3, Color(0.8, 0.3, 0.3))
		return
	var s := h / tx.get_height()
	var size := Vector2(tx.get_width() * s, h)
	draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)
	if flip:
		draw_set_transform(foot, 0.0, Vector2(-1, 1))
		draw_texture_rect(tx, Rect2(Vector2(-size.x / 2, -size.y), size), false, col)
		draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)
	else:
		draw_texture_rect(tx, Rect2(foot - Vector2(size.x / 2, size.y), size), false, col)


## 建築、擺設在畫面上的位置和大小（畫圖、點擊、半透明判斷都用這個）
func _obj_rect(o: Dictionary) -> Rect2:
	if not o.has("tex") or o.has("farm") or o.get("edge", 0):
		return Rect2()
	var tx := get_tex(str(o["tex"]))
	if tx == null:
		return Rect2()
	var bx := int(o["bx"])
	var by := int(o["by_"])
	var bw := int(o["bw"])
	var bh := int(o["bh"])
	if o.has("npc"):
		var h0 := 70.0
		var w0 := tx.get_width() * h0 / tx.get_height()
		var foot0 := iso(Vector2(bx, by)) + Vector2(0, 6)
		return Rect2(foot0 - Vector2(w0 / 2, h0), Vector2(w0, h0))
	var nm: String = o["tex"]
	if Cfg.ISOART.has(nm):
		# 斜角素材：[底部尖角 x、往左下角的寬、往右下角的寬、圖寬、圖高]；底部尖角對齊腳下格子最下面的角
		var a: Array = Cfg.ISOART[nm]
		var bottom := iso(Vector2(bx + bw - 0.5, by + bh - 0.5))
		var lw := float(a[1])
		var rw := float(a[2])
		var tipx := float(a[0])
		if bool(o.get("flip", 0)):
			tipx = float(a[3]) - tipx
			var tmp := lw
			lw = rw
			rw = tmp
		var s := (bw * Cfg.ISO_X + bh * Cfg.ISO_X) / (lw + rw)
		var size := Vector2(float(a[3]) * s, float(a[4]) * s)
		return Rect2(bottom - Vector2(tipx * s, size.y), size)
	# 一般素材：腳底放在擋住格子的中間，寬度照 w（格）
	var foot := iso(Vector2(bx + (bw - 1) / 2.0, by + (bh - 1) / 2.0)) + Vector2(0, Cfg.ISO_Y * 0.6)
	var wpx := float(o.get("w", bw)) * Cfg.ISO_X * 1.4
	var h := wpx * tx.get_height() / tx.get_width()
	return Rect2(foot - Vector2(wpx / 2, h), Vector2(wpx, h))


func _draw_obj(o: Dictionary, col: Color = Color.WHITE) -> void:
	if not o.has("tex"):
		return
	var nm: String = o["tex"]
	var tx := get_tex(nm)
	if tx == null:
		return
	var bx := int(o["bx"])
	var by := int(o["by_"])
	if o.has("farm"):
		for yy in range(by, by + int(o["bh"])):
			for xx in range(bx, bx + int(o["bw"])):
				_sprite(nm, iso(Vector2(xx, yy)) + Vector2(0, 6), 22.0, col)
		return
	if o.get("edge", 0):
		for xx in range(bx, bx + int(o["bw"])):
			_sprite(nm, iso(Vector2(xx, by)) + Vector2(0, 8), 22.0, col)
		return
	var r := _obj_rect(o)
	if bool(o.get("flip", 0)):
		draw_set_transform(Vector2(r.position.x + r.size.x, r.position.y), 0.0, Vector2(-1, 1))
		draw_texture_rect(tx, Rect2(Vector2.ZERO, r.size), false, col)
		draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)
	else:
		draw_texture_rect(tx, r, false, col)


func _hero_tex() -> String:
	var stage := 1
	var to := [2, 6, 9, 12]
	for i in to.size():
		if GS.grade <= int(to[i]):
			stage = i + 1
			break
	return "h%d_%s" % [stage, face]


# ---------- HUD ----------
func _build_hud() -> void:
	_hud = CanvasLayer.new()
	add_child(_hud)
	_ui = Cfg.ui_root()
	_hud.add_child(_ui)
	var top := PanelContainer.new()
	top.position = Vector2(12, 12)
	top.add_theme_stylebox_override("panel", _glass())
	_ui.add_child(top)
	var tv := VBoxContainer.new()
	top.add_child(tv)
	_place = Label.new()
	_place.add_theme_font_size_override("font_size", 22)
	tv.add_child(_place)
	_stat = Label.new()
	tv.add_child(_stat)
	var btns := VBoxContainer.new()
	btns.set_anchors_preset(Control.PRESET_TOP_RIGHT)
	btns.grow_horizontal = Control.GROW_DIRECTION_BEGIN
	btns.offset_left = -102
	btns.offset_top = 12
	btns.offset_right = -12
	_ui.add_child(btns)
	var bc := Button.new()
	bc.text = "卡牌"
	bc.custom_minimum_size = Vector2(90, 42)
	bc.pressed.connect(func(): open_cards.emit())
	btns.add_child(bc)
	var bt := Button.new()
	bt.text = "換年級"
	bt.custom_minimum_size = Vector2(90, 42)
	bt.pressed.connect(func(): back_title.emit())
	btns.add_child(bt)
	# 一般提示：畫面中央毛玻璃，點任何地方關
	_note_panel = PanelContainer.new()
	_note_panel.add_theme_stylebox_override("panel", _glass())
	_center(_note_panel)
	var nw := minf(520.0, Cfg.view_size().x - 32.0)
	_note_panel.custom_minimum_size = Vector2(nw, 0)
	_note_panel.visible = false
	_note_panel.gui_input.connect(_on_note_input)
	_ui.add_child(_note_panel)
	var nv := VBoxContainer.new()
	nv.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_note_panel.add_child(nv)
	_note_label = Label.new()
	_note_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_note_label.custom_minimum_size = Vector2(nw - 24.0, 0)
	_note_label.mouse_filter = Control.MOUSE_FILTER_IGNORE
	nv.add_child(_note_label)
	var nh := Label.new()
	nh.text = "點這裡關閉"
	nh.add_theme_font_size_override("font_size", 14)
	nh.add_theme_color_override("font_color", Color(0.8, 0.8, 0.8))
	nh.mouse_filter = Control.MOUSE_FILTER_IGNORE
	nv.add_child(nh)
	# 互動提示：是／不要
	_prompt = PanelContainer.new()
	_prompt.add_theme_stylebox_override("panel", _glass())
	_prompt.set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
	_prompt.grow_horizontal = Control.GROW_DIRECTION_BOTH
	_prompt.grow_vertical = Control.GROW_DIRECTION_BEGIN
	_prompt.offset_top = -110
	_prompt.offset_left = -200
	_prompt.offset_right = 200
	_prompt.offset_bottom = -30
	_prompt.visible = false
	_ui.add_child(_prompt)
	var ph := HBoxContainer.new()
	ph.alignment = BoxContainer.ALIGNMENT_CENTER
	ph.add_theme_constant_override("separation", 12)
	_prompt.add_child(ph)
	_prompt_label = Label.new()
	ph.add_child(_prompt_label)
	var yes := Button.new()
	yes.text = "是"
	yes.custom_minimum_size = Vector2(80, 42)
	yes.pressed.connect(_on_prompt_yes)
	ph.add_child(yes)
	var no := Button.new()
	no.text = "不要"
	no.custom_minimum_size = Vector2(80, 42)
	no.pressed.connect(_on_prompt_no)
	ph.add_child(no)
	# 城門：選世界
	_gate_box = PanelContainer.new()
	_gate_box.add_theme_stylebox_override("panel", _glass())
	_center(_gate_box)
	_gate_box.visible = false
	_ui.add_child(_gate_box)
	var gv := VBoxContainer.new()
	gv.add_theme_constant_override("separation", 10)
	_gate_box.add_child(gv)
	var gl := Label.new()
	gl.text = "要去哪一界？（%s）" % Cfg.GRADE_NAME.get(GS.grade, "")
	gv.add_child(gl)
	for w in Cfg.WORLDS:
		var b := Button.new()
		var id: String = w.get("id", "")
		b.text = "%s（%s）" % [w.get("name", ""), w.get("subj", "")]
		b.custom_minimum_size = Vector2(minf(320.0, Cfg.view_size().x - 60.0), 48)
		b.disabled = not Cfg.world_open(id, GS.grade)
		b.pressed.connect(_choose_world.bind(id))
		gv.add_child(b)
	var cancel := Button.new()
	cancel.text = "先不要"
	cancel.pressed.connect(func(): _gate_box.visible = false)
	gv.add_child(cancel)
	_no_focus(_hud)


## 介面按鈕不搶鍵盤焦點，方向鍵才不會同時移動焦點和角色
func _no_focus(n: Node) -> void:
	for c in n.get_children():
		if c is Button:
			(c as Button).focus_mode = Control.FOCUS_NONE
		_no_focus(c)


func _center(c: Control) -> void:
	c.set_anchors_preset(Control.PRESET_CENTER)
	c.grow_horizontal = Control.GROW_DIRECTION_BOTH
	c.grow_vertical = Control.GROW_DIRECTION_BOTH


func _glass() -> StyleBoxFlat:
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0.1, 0.12, 0.16, 0.72)
	sb.set_corner_radius_all(12)
	sb.set_content_margin_all(12)
	return sb


func _update_hud() -> void:
	var nm: String = Cfg.GAME.get("city", "交界城") if map_id == "town" else str(Cfg.world(map_id).get("name", ""))
	_place.text = "%s　%s" % [nm, Cfg.GRADE_NAME.get(GS.grade, "")]
	var fmt := "Lv %d　HP %d/%d\n經驗 %d/%d　卡塵 %d" if Cfg.narrow() else "Lv %d　HP %d/%d　經驗 %d/%d　卡塵 %d"
	var s := fmt % [GS.lv, GS.hp, GS.hp_max(), GS.xp, GS.exp_need(), GS.dust]
	if map_id != "town":
		s += "\n打贏 %d/%d 場%s" % [mini(wins, int(Cfg.FIELD.get("wins", 3))), int(Cfg.FIELD.get("wins", 3)), "　結界已打開" if barrier_open else ""]
	_stat.text = s


## 打開或關掉這張地圖（戰鬥、卡牌頁時先藏起來，地圖和怪的狀態都留著）
func set_active(on: bool) -> void:
	visible = on
	busy = not on
	if _hud:
		_hud.visible = on
	if on:
		_cam.make_current()


func note(text: String) -> void:
	_note_label.text = text
	_note_panel.visible = true
	_note_t = Time.get_ticks_msec()


func _on_note_input(event: InputEvent) -> void:
	var mb := event as InputEventMouseButton
	if mb != null and mb.pressed and Time.get_ticks_msec() - _note_t > 250:
		_note_panel.visible = false
