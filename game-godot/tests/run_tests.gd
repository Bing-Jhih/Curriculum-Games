extends Node
## 所有測試（分段落），用 tests/run_tests.tscn 跑，這樣自動載入（Cfg、QB、GS）一定會先準備好。在 game-godot 資料夾執行：
##   godot --headless --import                         （第一次，先匯入素材）
##   godot --headless res://tests/run_tests.tscn

var passed := 0
var failed := 0
var root: Node


func ok(cond: bool, what: String) -> void:
	if cond:
		passed += 1
	else:
		failed += 1
		print("  ✗ ", what)


func _ready() -> void:
	root = get_tree().root
	await get_tree().process_frame
	var cfg = root.get_node_or_null("Cfg")
	var qb = root.get_node_or_null("QB")
	var gs = root.get_node_or_null("GS")
	ok(cfg != null and qb != null and gs != null, "自動載入 Cfg、QB、GS 都在")
	if failed > 0:
		get_tree().quit(1)
		return
	section_data(cfg, qb)
	section_judge(qb)
	section_cards(cfg, gs)
	section_walk(cfg)
	section_battle(cfg, gs)
	print("測試結束：通過 %d 項、失敗 %d 項" % [passed, failed])
	get_tree().quit(1 if failed > 0 else 0)


# ---------- data：設定和題庫 ----------
func section_data(cfg, qb) -> void:
	print("[data]")
	ok(cfg.WORLDS.size() == 2, "可玩世界有 2 個（齒輪界、潮港界）")
	ok(cfg.CARDDEF.size() == 14, "裂紋卡 14 張")
	for k in ["town", "gear", "tide"]:
		var rows: Array = cfg.MAPS.get(k, [])
		ok(rows.size() > 30, "地圖 %s 有載入" % k)
	ok(int(cfg.TAC.get("cols", 0)) == 24 and int(cfg.TAC.get("rows", 0)) == 24, "戰場 24×24")
	for key in ["m3", "m5", "m7", "e3", "e5", "e7"]:
		var us: Array = qb.unit_list(key)
		ok(us.size() == 5, "%s 有 5 個單元" % key)
		for u in us:
			var q: Dictionary = qb.pick(u["id"])
			ok(not q.is_empty() and str(q.get("q", "")) != "", "%s 拿得到題目" % u["id"])
		ok(not qb.lit_question(key, 0).is_empty(), "%s 有素養題" % key)


# ---------- judge：判題 ----------
func section_judge(qb) -> void:
	print("[judge]")
	var n := 0
	for uid in qb.questions.keys():
		for i in (qb.questions[uid] as Array).size():
			var q: Dictionary = qb.prepare(qb.questions[uid][i], uid, i)
			var t: String = q["t"]
			if t == "c":
				ok(qb.judge(q, q["a"]), "%s 選擇題答對判對" % uid)
				ok(not qb.judge(q, (int(q["a"]) + 1) % (q["ch"] as Array).size()), "%s 選擇題答錯判錯" % uid)
			elif t == "n":
				ok(qb.judge(q, str(q["a"])), "%s 數字題答對判對（%s）" % [uid, str(q["a"])])
				ok(not qb.judge(q, str(float(q["a"]) + 1.0)), "%s 數字題答錯判錯" % uid)
			elif t == "o":
				ok(qb.judge(q, q["a"]), "%s 排句子答對判對" % uid)
				var words: Array = []
				for w in q["w"]:
					words.append(w["x"])
				ok(words.size() == (q["a"] as Array).size(), "%s 排句子單字數一樣" % uid)
			n += 1
	ok(n > 500, "題庫超過 500 題（%d）" % n)
	ok(is_equal_approx(qb.parse_num("3/8"), 0.375), "分數 3/8 = 0.375")
	ok(is_equal_approx(qb.parse_num("−12"), -12.0), "負號 −12")
	ok(is_nan(qb.parse_num("3//8")), "打錯的分數不算數字")


# ---------- cards：卡牌 ----------
func section_cards(cfg, gs) -> void:
	print("[cards]")
	gs.reset_game()
	ok(gs.deck.size() == 4, "起始牌組 4 張")
	for g in [3, 5, 7]:
		gs.grade = g
		for c in cfg.CARDDEF:
			var u: Dictionary = gs.card_unit(gs.card_of(c["id"]))
			ok(not u.is_empty(), "年級 %d 的「%s」有出題單元" % [g, c["n"]])
	ok(gs.card_give("g_tick").contains("卡塵"), "重複的卡化成卡塵")
	ok(gs.up_cost("g_tick") == 10, "1 級強化要 10 卡塵")
	ok(is_equal_approx(float(gs.card_of("g_tick")["m"]), 1.0), "1 級倍率 1.0")
	gs.reset_game()


# ---------- walk：行走地圖 ----------
func section_walk(cfg) -> void:
	print("[walk]")
	var W = load("res://scripts/walk_map.gd")
	var w = W.new()
	w.map_id = "gear"
	var rows: Array = cfg.MAPS["gear"]
	w.spawn = Vector2i(17, rows.size() - 3)
	root.add_child(w)
	ok(w.monsters.size() == int(cfg.FIELD.get("mons", 13)), "野外有 %d 隻怪" % int(cfg.FIELD.get("mons", 13)))
	var on_grass := true
	for m in w.monsters:
		var p: Vector2 = m["pos"]
		if not w.is_grass(int(p.x), int(p.y)):
			on_grass = false
	ok(on_grass, "怪都在草叢裡")
	ok(w.free_at(w.hero), "進場位置可以站")
	ok(not w.passable(17, w.barrier_row()), "結界一開始擋住")
	w.barrier_open = true
	ok(w.passable(17, w.barrier_row()), "結界打開後可以走")
	var f: Dictionary = w.make_foe(false)
	ok(int(f["max"]) > 0 and int(f["lv"]) > 0 and str(f["weak_uid"]) != "", "一般怪有血量、等級、弱點")
	var b: Dictionary = w.make_foe(true)
	ok(b["boss"] and int(b["max"]) > int(f["max"]), "守關頭目比一般怪血多")
	w._go_to(Vector2(17, rows.size() - 8))
	ok(not w.path.is_empty(), "點地面找得到路")
	ok(w.inv(w.iso(Vector2(3.5, 7.25))).distance_to(Vector2(3.5, 7.25)) < 0.001, "斜角座標換算來回一致")
	w.queue_free()
	var t = W.new()
	t.map_id = "town"
	t.spawn = Vector2i(16, 18)
	root.add_child(t)
	ok(t.objs.size() == cfg.FOBJ_TOWN.size(), "交界城擺設都載入")
	ok(t.free_at(t.hero), "交界城起點可以站")
	t.queue_free()


# ---------- battle：六邊形戰鬥 ----------
func section_battle(cfg, gs) -> void:
	print("[battle]")
	gs.grade = 5
	gs.heal_full()
	var Wm = load("res://scripts/walk_map.gd")
	var w = Wm.new()
	w.map_id = "gear"
	var foe: Dictionary = w.make_foe(false)
	w.free()
	var B = load("res://scripts/battle.gd")
	var b = B.new()
	b.world_id = "gear"
	b.foes_in = [foe]
	root.add_child(b)
	ok(b.map.size() == 24 and (b.map[0] as Array).size() == 24, "戰場 24×24")
	ok(b.map[5][0] == "e", "最左一排是撤退格")
	var round_ok := true
	for y in 24:
		for x in 24:
			if b.pixel_to_cell(b.cell_pos(x, y)) != Vector2i(x, y):
				round_ok = false
	ok(round_ok, "格子中心換算回同一格")
	ok(b.dist_xy(3, 12, 8, 12) == 5, "同一列距離 5")
	ok(b.dist_xy(0, 0, 0, 2) == 2, "隔兩列距離 2")
	var me: Dictionary = b.hero()
	ok(b.reach_of(me, 2).size() > 1, "主角走得到旁邊的格子")
	# 讓主角站到怪旁邊，直接出手、答對
	var fo: Dictionary = b.foes()[0]
	me["x"] = int(fo["x"]) - 1
	me["y"] = int(fo["y"])
	b.turn_id = "me"
	b.mode = "attack"
	ok(b.targets().has(fo), "旁邊的怪在普通攻擊射程裡")
	var hp0 := int(fo["hp"])
	var ce0: int = b.ce
	b.ask_attack(fo)
	ok(b.mode == "ask" and b._qp.visible, "點怪後出題")
	b.effect_text(true, false)
	b.on_answered(true, false, b.ctx["q"])
	ok(int(fo["hp"]) < hp0, "答對打掉血量")
	ok(b.ce == mini(ce0 + 1, int(cfg.CARD.get("maxE", 5))), "答對卡能 +1")
	ok(b.turn_id == "", "出手後回合結束")
	# 答錯：敵人行動條往前推
	b.turn_id = "me"
	b.mode = "attack"
	var g0 := float(fo["g"])
	b.ask_attack(fo)
	b.effect_text(false, false)
	b.on_answered(false, false, b.ctx["q"])
	ok(float(fo["g"]) > g0, "答錯敵人行動條往前推")
	# 攻擊配卡：回聲標槍射程 3
	b.hand = ["t_echo"]
	b.ce = 3
	b.turn_id = "me"
	b.mode = "attack"
	b.attack_card = "t_echo"
	ok(b.attack_range() == 3, "配回聲標槍射程變 3")
	b.attack_card = ""
	ok(b.attack_range() == 1, "拿掉卡回到射程 1")
	ok(not b.recommend().is_empty(), "輪到你時有推薦")
	b.queue_free()
