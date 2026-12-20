extends Node
## 主程式：切換畫面（標題 → 交界城 ↔ 野外 ↔ 戰鬥、卡牌頁）。畫面都用程式組出來，場景檔只有 main.tscn。

const WalkMap := preload("res://scripts/walk_map.gd")
const Battle := preload("res://scripts/battle.gd")
const TitleScreen := preload("res://scripts/title_screen.gd")
const CardsScreen := preload("res://scripts/cards_screen.gd")

var walk
var battle
var overlay
var _fight_mon: Dictionary = {}

const GAME_FONT := "res://fonts/game_font.ttf"
const GAME_FONT_FB := "res://fonts/game_font_fallback.ttf"   # 補 − ⌫ 這幾個中文字型沒有的符號
const SHORT_WIDE := 600.0    # 大螢幕：短邊當成幾個邏輯像素（桌機 1280×720 會放大 1.2 倍）
const SHORT_PHONE := 460.0   # 手機：短邊當成幾個邏輯像素（iPhone 直拿字大約 17px）


## 依螢幕大小決定介面縮放：短邊固定成幾個邏輯像素，手機和電腦的字都看得清楚
func _fit_screen() -> void:
	var root := get_tree().root
	var px := Vector2(root.size)
	if px.x <= 0 or px.y <= 0:
		return
	var sc := maxf(1.0, DisplayServer.screen_get_scale())
	var css := px / sc
	var short := minf(css.x, css.y)
	var want := SHORT_WIDE if short >= 700.0 else SHORT_PHONE
	var k := want / short
	root.content_scale_size = Vector2i(int(round(css.x * k)), int(round(css.y * k)))


func _ready() -> void:
	var th := Theme.new()
	# 網頁版讀不到系統字型：有 res://fonts/game_font.ttf（本機自己放的中文字型）就用它，沒有就用系統字型
	if ResourceLoader.exists(GAME_FONT):
		var gf: Font = load(GAME_FONT)
		if ResourceLoader.exists(GAME_FONT_FB):
			gf.fallbacks = [load(GAME_FONT_FB)]
		th.default_font = gf
	else:
		var font := SystemFont.new()
		font.font_names = PackedStringArray(["Noto Sans CJK TC", "Noto Sans TC", "Microsoft JhengHei", "PingFang TC", "Heiti TC", "sans-serif"])
		th.default_font = font
	th.default_font_size = 20
	get_tree().root.theme = th
	get_tree().root.size_changed.connect(_fit_screen)
	_fit_screen()
	RenderingServer.set_default_clear_color(Color(0.13, 0.16, 0.2))
	show_title()


func _clear() -> void:
	for n in [walk, battle, overlay]:
		if n != null and is_instance_valid(n):
			n.queue_free()
	walk = null
	battle = null
	overlay = null


func show_title() -> void:
	_clear()
	var t = TitleScreen.new()
	t.start.connect(func(): go_town("start"))
	overlay = _layer(t)


## 全畫面的介面放在自己的 CanvasLayer，才不會跟著地圖鏡頭跑
func _layer(ctrl: Control) -> CanvasLayer:
	var l := CanvasLayer.new()
	l.layer = 5
	l.add_child(ctrl)
	add_child(l)
	return l


func go_town(where: String) -> void:
	_clear()
	GS.heal_full()
	GS.save_game()
	var sp: Array = Cfg.SPOT.get("town", {}).get(where, [16, 18])
	walk = WalkMap.new()
	walk.map_id = "town"
	walk.spawn = Vector2i(int(sp[0]), int(sp[1]))
	if where == "start":
		walk.msg_on_enter = "歡迎來到%s！走到城南的大門可以出城，去齒輪界（數學）或潮港界（英語）。方向鍵或 WASD 走路，也可以點地面。" % Cfg.GAME.get("city", "交界城")
	_connect_walk()
	add_child(walk)


func go_world(id: String) -> void:
	_clear()
	var w := Cfg.world(id)
	walk = WalkMap.new()
	walk.map_id = id
	var rows: Array = Cfg.MAPS.get(id, [])
	walk.spawn = Vector2i(int(Cfg.SPOT.get("world", {}).get("x", 17)), rows.size() - int(Cfg.SPOT.get("world", {}).get("fromBottom", 3)))
	walk.msg_on_enter = "你走進了%s。草叢裡的%s都看得到，走過去碰到就開打。打贏 %d 場就能打開北邊的結界，往南走出去就回%s。" % [
		w.get("name", ""), w.get("foe", "怪物"), int(Cfg.FIELD.get("wins", 3)), Cfg.GAME.get("city", "交界城")]
	_connect_walk()
	add_child(walk)


func _connect_walk() -> void:
	walk.encounter.connect(_on_encounter)
	walk.enter_world.connect(go_world)
	walk.leave_field.connect(func(): go_town("back"))
	walk.open_cards.connect(show_cards)
	walk.back_title.connect(show_title)


func _on_encounter(mon: Dictionary) -> void:
	_fight_mon = mon
	walk.set_active(false)
	battle = Battle.new()
	battle.world_id = walk.map_id
	battle.foes_in = [(mon["foe"] as Dictionary).duplicate(true)]
	battle.finished.connect(_on_battle_end)
	add_child(battle)


func _on_battle_end(result: String, info: Dictionary) -> void:
	if battle:
		battle.queue_free()
		battle = null
	if result == "lose":
		go_town("back")
		return
	walk.on_battle_end(result, _fight_mon)
	if result == "flee":
		walk.note(str(info.get("msg", "")))


func show_cards() -> void:
	walk.set_active(false)
	var c = CardsScreen.new()
	c.closed.connect(_on_cards_closed)
	overlay = _layer(c)


func _on_cards_closed() -> void:
	if overlay:
		overlay.queue_free()
		overlay = null
	walk.set_active(true)
