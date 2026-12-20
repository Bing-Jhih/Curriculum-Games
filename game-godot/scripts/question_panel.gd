extends PanelContainer
## 題目面板：選擇題、數字題（按鍵輸入，可以打分數 3/8）、排句子題；提示三段、答對答錯回饋。
## 對應原型 ask / renderQ / judge。按「繼續」才送出 answered，讓戰鬥照原型在「繼續」時結算。

signal answered(ok: bool, fast: bool, q: Dictionary)

var q: Dictionary = {}
var effect_provider: Callable          # func(ok: bool, fast: bool) -> String：答完要顯示的效果說明
var _t0 := 0
var _done := false
var _ok := false
var _fast := false
var _hint := 0
var _inp := ""
var _pick: Array = []
var _gone: Array = []

var _title: Label
var _code: Label
var _scroll: ScrollContainer
var _qtext: RichTextLabel
var _hints: RichTextLabel
var _fb: RichTextLabel
var _ans: VBoxContainer
var _hint_btn: Button
var _ok_btn: Button
var _go_btn: Button
var _iv: Label


func _ready() -> void:
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0.99, 0.97, 0.91)
	sb.border_color = Color(0.55, 0.42, 0.2)
	sb.set_border_width_all(3)
	sb.set_corner_radius_all(14)
	sb.set_content_margin_all(14)
	add_theme_stylebox_override("panel", sb)
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 8)
	add_child(v)
	var head := HBoxContainer.new()
	v.add_child(head)
	_title = Label.new()
	_title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_title.add_theme_color_override("font_color", Color(0.45, 0.3, 0.08))
	head.add_child(_title)
	_code = Label.new()
	_code.add_theme_color_override("font_color", Color(0.45, 0.45, 0.45))
	_code.add_theme_font_size_override("font_size", 15)
	head.add_child(_code)
	_scroll = ScrollContainer.new()
	_scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	v.add_child(_scroll)
	var sv := VBoxContainer.new()
	sv.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_scroll.add_child(sv)
	_qtext = _rich(22, Color(0.15, 0.12, 0.08))
	sv.add_child(_qtext)
	_hints = _rich(17, Color(0.45, 0.33, 0.06))
	sv.add_child(_hints)
	_fb = _rich(18, Color(0.15, 0.12, 0.08))
	sv.add_child(_fb)
	_ans = VBoxContainer.new()
	_ans.add_theme_constant_override("separation", 6)
	v.add_child(_ans)
	var tools := HBoxContainer.new()
	tools.add_theme_constant_override("separation", 8)
	v.add_child(tools)
	_hint_btn = Button.new()
	_hint_btn.pressed.connect(_on_hint)
	tools.add_child(_hint_btn)
	var sp := Control.new()
	sp.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	tools.add_child(sp)
	_ok_btn = Button.new()
	_ok_btn.text = "確定"
	_ok_btn.pressed.connect(_on_order_ok)
	tools.add_child(_ok_btn)
	_go_btn = Button.new()
	_go_btn.text = "繼續"
	_go_btn.custom_minimum_size = Vector2(140, 44)
	_go_btn.pressed.connect(_on_go)
	tools.add_child(_go_btn)


func _rich(size: int, col: Color) -> RichTextLabel:
	var r := RichTextLabel.new()
	r.bbcode_enabled = true
	r.fit_content = true
	r.scroll_active = false
	r.selection_enabled = false
	r.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	r.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	r.add_theme_font_size_override("normal_font_size", size)
	r.add_theme_font_size_override("bold_font_size", size)
	r.add_theme_color_override("default_color", col)
	return r


## 顯示一題。title 是上方的小標，例如「普通攻擊・分數加減」
func show_question(question: Dictionary, title: String) -> void:
	q = question
	_t0 = Time.get_ticks_msec()
	_done = false
	_hint = 0
	_inp = ""
	_pick = []
	_gone = []
	_title.text = title
	var code := str(q.get("code", ""))
	_code.text = ("課綱 " + code) if code != "" else ""
	_qtext.text = str(q.get("q", ""))
	_hints.text = ""
	_fb.text = ""
	_go_btn.visible = false
	visible = true
	_render_answer()
	_scroll.scroll_vertical = 0


func _render_answer() -> void:
	for c in _ans.get_children():
		c.queue_free()
	var t: String = q.get("t", "")
	_ok_btn.visible = t == "o" and not _done
	_hint_btn.visible = not _done
	_hint_btn.text = "嗶嗶提示 %d/3" % _hint
	if t == "c":
		var grid := GridContainer.new()
		var long := false
		for c in q.get("ch", []):
			if str(c).length() > 12:
				long = true
		grid.columns = 1 if long or Cfg.narrow() else 2
		grid.add_theme_constant_override("h_separation", 8)
		grid.add_theme_constant_override("v_separation", 6)
		_ans.add_child(grid)
		var ch: Array = q.get("ch", [])
		for i in ch.size():
			var b := Button.new()
			b.text = "%d. %s" % [i + 1, ch[i]]
			b.custom_minimum_size = Vector2(0, 46)
			b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
			b.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
			b.disabled = _done or _gone.has(i)
			if _done:
				if i == int(q.get("a", -1)):
					b.modulate = Color(0.6, 1.0, 0.6)
			b.pressed.connect(_judge.bind(i))
			grid.add_child(b)
	elif t == "n":
		var row := HBoxContainer.new()
		_ans.add_child(row)
		_iv = Label.new()
		_iv.text = _inp if _inp != "" else " "
		_iv.custom_minimum_size = Vector2(220, 44)
		_iv.add_theme_font_size_override("font_size", 26)
		_iv.add_theme_color_override("font_color", Color(0.1, 0.1, 0.1))
		var ivbg := StyleBoxFlat.new()
		ivbg.bg_color = Color(1, 1, 1)
		ivbg.border_color = Color(0.55, 0.42, 0.2)
		ivbg.set_border_width_all(2)
		ivbg.set_corner_radius_all(6)
		ivbg.set_content_margin_all(6)
		_iv.add_theme_stylebox_override("normal", ivbg)
		_iv.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
		row.add_child(_iv)
		var u := Label.new()
		u.text = str(q.get("unit", ""))
		u.add_theme_color_override("font_color", Color(0.2, 0.15, 0.08))
		row.add_child(u)
		var pad := GridContainer.new()
		pad.columns = 4
		pad.add_theme_constant_override("h_separation", 4)
		pad.add_theme_constant_override("v_separation", 4)
		_ans.add_child(pad)
		for k in ["7", "8", "9", "⌫", "4", "5", "6", "−", "1", "2", "3", "/", "0", ".", "清除", "確定"]:
			var b := Button.new()
			b.text = k
			b.custom_minimum_size = Vector2(76, 46)
			b.disabled = _done
			b.pressed.connect(_key.bind(k))
			pad.add_child(b)
	elif t == "o":
		var line := HFlowContainer.new()
		line.custom_minimum_size = Vector2(0, 44)
		_ans.add_child(line)
		for j in _pick.size():
			var b := Button.new()
			b.text = str(_pick[j].get("x", ""))
			b.disabled = _done
			b.pressed.connect(_unpick.bind(j))
			line.add_child(b)
		var sep := HSeparator.new()
		_ans.add_child(sep)
		var pool := HFlowContainer.new()
		_ans.add_child(pool)
		for w in q.get("w", []):
			if _pick.has(w):
				continue
			var b := Button.new()
			b.text = str(w.get("x", ""))
			b.disabled = _done
			b.pressed.connect(_pick_word.bind(w))
			pool.add_child(b)


func _pick_word(w) -> void:
	_pick.append(w)
	_render_answer()


func _unpick(j: int) -> void:
	_pick.remove_at(j)
	_render_answer()


func _on_order_ok() -> void:
	if _done:
		return
	if _pick.size() == (q.get("w", []) as Array).size():
		var words: Array = []
		for w in _pick:
			words.append(w.get("x", ""))
		_judge(words)


func _key(k: String) -> void:
	if _done or q.get("t", "") != "n":
		return
	if k == "確定":
		if _inp != "":
			_judge(_inp)
		return
	if k == "⌫":
		_inp = _inp.substr(0, maxi(0, _inp.length() - 1))
	elif k == "清除":
		_inp = ""
	elif _inp.length() < 9:
		_inp += k
	if _iv:
		_iv.text = _inp if _inp != "" else " "


func _input(event: InputEvent) -> void:
	var ke := event as InputEventKey
	if ke == null or not visible or _done or not ke.pressed or ke.echo:
		return
	var t: String = q.get("t", "")
	var ch := char(ke.unicode) if ke.unicode > 0 else ""
	if t == "n":
		var k := ""
		if ch != "" and "0123456789./".contains(ch):
			k = ch
		elif ch == "-":
			k = "−"
		elif ke.keycode == KEY_BACKSPACE:
			k = "⌫"
		elif ke.keycode == KEY_ENTER or ke.keycode == KEY_KP_ENTER:
			k = "確定"
		if k != "":
			get_viewport().set_input_as_handled()
			_key(k)
	elif t == "c" and ch != "" and "1234".contains(ch):
		var i := int(ch) - 1
		if i < (q.get("ch", []) as Array).size() and not _gone.has(i):
			get_viewport().set_input_as_handled()
			_judge(i)


func _on_hint() -> void:
	if _done or _hint >= 3:
		return
	_hint += 1
	var t: String = q.get("t", "")
	if _hint == 3 and t == "c":
		var wrong: Array = []
		for i in (q.get("ch", []) as Array).size():
			if i != int(q.get("a", -1)):
				wrong.append(i)
		wrong.shuffle()
		_gone = wrong.slice(0, 2)
	var hs: Array = q.get("h", [])
	var lines: Array = []
	var names := ["重點", "例題", "步驟"]
	for i in _hint:
		var txt := ""
		if i < hs.size():
			txt = str(hs[i])
		elif i == 2:
			if t == "c":
				txt = "嗶嗶幫你刪掉了兩個錯的選項。"
			elif t == "o":
				var a: Array = q.get("a", [])
				txt = "開頭是：" + " ".join(PackedStringArray(a.slice(0, 2))) + " …"
		if txt != "":
			lines.append("[b]%s：[/b]%s" % [names[i], txt])
	lines.append("[color=#8a6d1c][font_size=14]用了提示一樣能出招。[/font_size][/color]")
	_hints.text = "\n".join(PackedStringArray(lines))
	q["hint"] = _hint
	_render_answer()


func _judge(v) -> void:
	if _done:
		return
	_done = true
	_ok = QB.judge(q, v)
	var secs := (Time.get_ticks_msec() - _t0) / 1000.0
	_fast = _ok and secs <= float(Cfg.QUESTION_FAST.get(q.get("t", "c"), 10.0))
	q["hint"] = _hint
	GS.total_answered += 1
	if _ok:
		GS.total_correct += 1
	elif not q.get("lit", false):
		QB.give_back(q)
	var t: String = q.get("t", "")
	var ans := ""
	if t == "c":
		ans = str((q.get("ch", []) as Array)[int(q.get("a", 0))])
	else:
		ans = str(q.get("ans", ""))
	var extra := ""
	if effect_provider.is_valid():
		extra = str(effect_provider.call(_ok, _fast))
	var head := "答對了！快答加成" if _fast else ("答對了！" if _ok else "差一點！")
	var col := "#2f7d32" if _ok else "#b3402e"
	var s := "[color=%s][font_size=22][b]%s[/b][/font_size][/color]\n" % [col, head]
	if not _ok:
		s += "正確答案：[b]%s[/b]\n" % ans
	if str(q.get("ex", "")) != "":
		s += str(q.get("ex", "")) + "\n"
	if extra != "":
		s += "[b]%s[/b]" % extra
	_fb.text = s
	_go_btn.visible = true
	_render_answer()
	_go_btn.grab_focus()
	await get_tree().process_frame
	_scroll.scroll_vertical = int(_scroll.get_v_scroll_bar().max_value)


func _on_go() -> void:
	visible = false
	answered.emit(_ok, _fast, q)
