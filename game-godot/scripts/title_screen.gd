extends Control
## 標題畫面：選年級（小三、小五、國一），等級 = （年級 − 1）× 10 ＋ 單元段。

signal start

var _info: Label


func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var bg := ColorRect.new()
	bg.color = Color(0.12, 0.15, 0.22)
	bg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(bg)
	var c := CenterContainer.new()
	c.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(c)
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 14)
	var vw := Cfg.view_size().x
	v.custom_minimum_size = Vector2(minf(640.0, vw - 32.0), 0)
	c.add_child(v)
	var t := Label.new()
	t.text = str(Cfg.GAME.get("name", "裂界聯軍"))
	t.add_theme_font_size_override("font_size", 40 if Cfg.narrow() else 56)
	t.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	v.add_child(t)
	var sub := Label.new()
	sub.text = "Godot 試作版（原型 %s）" % Cfg.build
	sub.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	sub.add_theme_color_override("font_color", Color(0.8, 0.8, 0.85))
	v.add_child(sub)
	var tag := Label.new()
	tag.text = str(Cfg.GAME.get("tag", ""))
	tag.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	tag.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	v.add_child(tag)
	var hero := TextureRect.new()
	hero.texture = Cfg.tex("h2_f")
	hero.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	hero.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	hero.custom_minimum_size = Vector2(0, 120)
	v.add_child(hero)
	var pick := Label.new()
	pick.text = "選你的年級："
	v.add_child(pick)
	var row := HBoxContainer.new()
	row.alignment = BoxContainer.ALIGNMENT_CENTER
	row.add_theme_constant_override("separation", 12)
	v.add_child(row)
	for g in Cfg.GRADES:
		var b := Button.new()
		b.text = "%s\nLv %d–%d" % [Cfg.GRADE_SHORT.get(g, "") if Cfg.narrow() else Cfg.GRADE_NAME.get(g, ""), (g - 1) * 10 + 1, g * 10]
		b.custom_minimum_size = Vector2(132 if Cfg.narrow() else 190, 76)
		b.pressed.connect(_pick.bind(g))
		row.add_child(b)
	_info = Label.new()
	_info.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_info.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_info.add_theme_color_override("font_color", Color(0.8, 0.85, 0.8))
	v.add_child(_info)
	var reset := Button.new()
	reset.text = "清除存檔重新開始"
	reset.pressed.connect(_reset)
	v.add_child(reset)
	_show_info()


func _show_info() -> void:
	_info.text = "存檔：冒險等級 Lv %d、卡牌 %d 張、卡塵 %d、累計答對 %d/%d 題" % [GS.lv, GS.cards.size(), GS.dust, GS.total_correct, GS.total_answered]


func _pick(g: int) -> void:
	GS.grade = g
	GS.save_game()
	start.emit()


func _reset() -> void:
	GS.reset_game()
	_show_info()
