extends Control
## 卡牌頁（原型系統選單的「卡牌」）：牌組 4–8 張、收藏 14 格（沒有的卡顯示剪影和取得方式）、強化。
## 強化：花卡塵，再到「強化試煉」答對 2 題那張卡的單元；答錯不扣卡塵、答對的題數留著。

signal closed

const QuestionPanel := preload("res://scripts/question_panel.gd")

var _grid: GridContainer
var _head: Label
var _msg: Label
var _qp
var _trial_id := ""


func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var bg := ColorRect.new()
	bg.color = Color(0.1, 0.12, 0.17)
	bg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(bg)
	var m := MarginContainer.new()
	m.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	for side in ["left", "right", "top", "bottom"]:
		m.add_theme_constant_override("margin_" + side, 16)
	add_child(m)
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 8)
	m.add_child(v)
	var top := HBoxContainer.new()
	v.add_child(top)
	_head = Label.new()
	_head.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_head.add_theme_font_size_override("font_size", 24)
	top.add_child(_head)
	var back := Button.new()
	back.text = "回地圖"
	back.custom_minimum_size = Vector2(110, 44)
	back.pressed.connect(func(): closed.emit())
	top.add_child(back)
	_msg = Label.new()
	_msg.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_msg.add_theme_color_override("font_color", Color(1, 0.9, 0.6))
	v.add_child(_msg)
	var sc := ScrollContainer.new()
	sc.size_flags_vertical = Control.SIZE_EXPAND_FILL
	sc.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	v.add_child(sc)
	_grid = GridContainer.new()
	_grid.columns = maxi(1, int((Cfg.view_size().x - 32.0) / 300.0))
	_grid.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_grid.add_theme_constant_override("h_separation", 10)
	_grid.add_theme_constant_override("v_separation", 10)
	sc.add_child(_grid)
	_qp = QuestionPanel.new()
	_qp.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_qp.offset_left = 12
	_qp.offset_right = -12
	_qp.offset_top = 12
	_qp.offset_bottom = -12
	_qp.visible = false
	_qp.answered.connect(_on_trial_answer)
	add_child(_qp)
	_msg.text = "牌組放 %d–%d 張，同一界放滿 %d 張開場卡能 +1（共鳴）。卡塵從打贏陣戰、重複的卡拿到。" % [int(Cfg.CARD.get("deckMin", 4)), int(Cfg.CARD.get("deck", 8)), int(Cfg.CARD.get("reso", 4))]
	render()


func render() -> void:
	GS.ensure_cards()
	var reso := GS.deck_reso()
	_head.text = "裂紋卡　牌組 %d/%d　卡塵 %d%s" % [GS.deck.size(), int(Cfg.CARD.get("deck", 8)), GS.dust, "　%s共鳴" % Cfg.world(reso).get("name", "") if reso != "" else ""]
	for c in _grid.get_children():
		c.queue_free()
	for d in Cfg.CARDDEF:
		_grid.add_child(_card_box(str(d.get("id", ""))))


func _card_box(id: String) -> PanelContainer:
	var own := GS.card_lv(id) > 0
	var c := GS.card_of(id)
	var p := PanelContainer.new()
	p.custom_minimum_size = Vector2(minf(290.0, Cfg.view_size().x - 40.0), 0)
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0.98, 0.95, 0.86) if own else Color(0.35, 0.36, 0.4)
	sb.border_color = Color(0.75, 0.55, 0.2) if c.get("w", "") == "gear" else Color(0.2, 0.6, 0.65)
	sb.set_border_width_all(2)
	sb.border_width_top = 8
	sb.set_corner_radius_all(8)
	sb.set_content_margin_all(8)
	p.add_theme_stylebox_override("panel", sb)
	var v := VBoxContainer.new()
	p.add_child(v)
	var dark := Color(0.2, 0.15, 0.08)
	var h := HBoxContainer.new()
	v.add_child(h)
	var ic := TextureRect.new()
	ic.texture = Cfg.tex(str(c.get("ic", "c_atk")))
	ic.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	ic.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	ic.custom_minimum_size = Vector2(44, 44)
	ic.modulate = Color.WHITE if own else Color(0, 0, 0, 0.6)
	h.add_child(ic)
	var nm := Label.new()
	var w := Cfg.world(str(c.get("w", "")))
	if own:
		nm.text = "◆%d %s\n%s%s" % [int(c["c"]), c["n"], "★".repeat(int(c["lv"])), "☆".repeat(int(Cfg.CARD.get("lvMax", 5)) - int(c["lv"]))]
	else:
		nm.text = "？？？\n%s" % w.get("subj", "")
	nm.add_theme_color_override("font_color", dark if own else Color(0.85, 0.85, 0.9))
	h.add_child(nm)
	var d := Label.new()
	d.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	d.add_theme_font_size_override("font_size", 14)
	d.add_theme_color_override("font_color", dark if own else Color(0.85, 0.85, 0.9))
	var drive := str(Cfg.DRIVES[int(c.get("dr", 0))]) if int(c.get("dr", 0)) < Cfg.DRIVES.size() else ""
	if own:
		var u := GS.card_unit(c)
		d.text = "%s\n出題：%s　驅動力・%s" % [c.get("d", ""), u.get("name", ""), drive]
	else:
		var src := str(c.get("src", ""))
		d.text = "%s\n驅動力・%s" % [Cfg.CSRC.get(src, "") if src != "" else "打贏怪物有機會掉落（三選一 Godot 版還沒做）", drive]
	v.add_child(d)
	if own:
		var row := HBoxContainer.new()
		v.add_child(row)
		var in_deck := GS.deck.has(id)
		var bd := Button.new()
		bd.text = "移出牌組" if in_deck else "放進牌組"
		bd.pressed.connect(_toggle_deck.bind(id))
		row.add_child(bd)
		var cost := GS.up_cost(id)
		var bu := Button.new()
		if cost < 0:
			bu.text = "已滿級"
			bu.disabled = true
		else:
			bu.text = "強化（%d 卡塵，試煉 %d/%d）" % [cost, int(GS.cards[id].get("upq", 0)), int(Cfg.CARD.get("up", {}).get("q", 2))]
			bu.disabled = GS.dust < cost
		bu.pressed.connect(_start_trial.bind(id))
		row.add_child(bu)
	return p


func _toggle_deck(id: String) -> void:
	if GS.deck.has(id):
		if GS.deck.size() <= int(Cfg.CARD.get("deckMin", 4)):
			_msg.text = "牌組至少要 %d 張。" % int(Cfg.CARD.get("deckMin", 4))
			return
		GS.deck.erase(id)
	else:
		if GS.deck.size() >= int(Cfg.CARD.get("deck", 8)):
			_msg.text = "牌組最多 %d 張，先移出一張。" % int(Cfg.CARD.get("deck", 8))
			return
		GS.deck.append(id)
	GS.save_game()
	render()


func _start_trial(id: String) -> void:
	var cost := GS.up_cost(id)
	if cost < 0 or GS.dust < cost:
		return
	_trial_id = id
	_ask_trial()


func _ask_trial() -> void:
	var c := GS.card_of(_trial_id)
	var u := GS.card_unit(c)
	var q := QB.pick(str(u.get("id", "")))
	if q.is_empty():
		_msg.text = "題庫裡沒有這個單元的題目。"
		return
	var need := int(Cfg.CARD.get("up", {}).get("q", 2))
	_qp.show_question(q, "強化試煉「%s」%d/%d・%s" % [c["n"], int(GS.cards[_trial_id].get("upq", 0)), need, q.get("uname", "")])


func _on_trial_answer(ok: bool, _fast: bool, _q: Dictionary) -> void:
	var need := int(Cfg.CARD.get("up", {}).get("q", 2))
	var rec: Dictionary = GS.cards[_trial_id]
	if not ok:
		_msg.text = "這題沒答對，卡塵沒有扣，答對的題數留著，可以再試。"
		GS.save_game()
		render()
		return
	rec["upq"] = int(rec.get("upq", 0)) + 1
	if int(rec["upq"]) < need:
		GS.save_game()
		_ask_trial()
		return
	var cost := GS.up_cost(_trial_id)
	var lv := GS.card_lv(_trial_id)
	GS.dust -= cost
	rec["lv"] = lv + 1
	rec["upq"] = 0
	GS.save_game()
	_msg.text = "強化成功！「%s」升到 %d 級，效果比 1 級多 %d%%。" % [GS.card_of(_trial_id)["n"], lv + 1, int(round(float(Cfg.CARD.get("lvStep", 0.2)) * lv * 100))]
	render()
