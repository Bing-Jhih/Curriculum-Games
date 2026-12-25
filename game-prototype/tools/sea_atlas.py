#!/usr/bin/env python3
"""把各界的地磚拼成一條小圖，寫進 index.html 的 SWTEX（大世界的地面要讀像素，內嵌才不會被瀏覽器擋，也不用另外載入）。
用法：python3 tools/sea_atlas.py          在 game-prototype 裡跑，重做全部
有 assets/sea/<界>/atlas.png 就用裡面的 g_<界>_*（位置看 index.html 的 SEA_ATLAS）；還沒重畫的界用現有的 t_* 地磚調色。"""
import base64, io, json, os, re
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = os.path.join(ROOT, 'assets')
KEYS = 'abpcdws'
WORLDS = ['town', 'rune', 'gear', 'tide', 'forest', 'ridge', 'law', 'ancient', 'tech', 'sun', 'art', 'camp']
WILD = dict(gear=(16, 64, 24, .2), tide=(10, 60, 70, .22), rune=(60, 80, 110, .08), forest=(12, 54, 40, .12), ridge=(80, 66, 20, .1),
            law=(96, 64, 14, .07), ancient=(70, 40, 14, .07), tech=(20, 50, 70, .08), sun=(60, 90, 10, .07), art=(110, 30, 110, .07), camp=(20, 50, 14, .1))
WATER = dict(rune='t_rune_w', tech='t_tech_w')

def tile(n):
    im = Image.open(os.path.join(A, n + '.png')).convert('RGBA')
    bg = Image.new('RGBA', im.size, (90, 120, 60, 255)); bg.alpha_composite(im)
    return bg.convert('RGB').resize((48, 48), Image.NEAREST)

def tint(im, c):
    return Image.blend(im, Image.new('RGB', im.size, c[:3]), c[3])

def old(w):
    if w.startswith('d_'):
        return old(w[2:])
    if w in ('town', 'gear', 'tide'):
        a, b, c, d = tile('t_grass'), tile('t_grass2'), tile('t_cobble'), tile('t_cobble2')
        p = tile('t_sand')
    else:
        a, b, c, d = (tile(f't_{w}_{k}') for k in 'abcd')
        p = Image.blend(a, c, .5)
    if w in WILD:
        a, b = tint(a, WILD[w]), tint(b, WILD[w])
    return dict(a=a, b=b, p=p, c=c, d=d, w=tile(WATER.get(w, 't_water')), s=tile('t_soil'))

def new(w):
    z = w[2:] if w.startswith('d_') else w  # 地下城的地磚併在那一界的合圖裡
    f, pos = os.path.join(A, 'sea', z, 'atlas.png'), ATLAS.get(z, {})
    if not os.path.exists(f) or f'g_{w}_a' not in pos:
        return None
    t, im = old(w), Image.open(f).convert('RGB')
    for k in KEYS:
        if f'g_{w}_{k}' in pos:
            x, y = pos[f'g_{w}_{k}']; t[k] = im.crop((x, y, x + 48, y + 48))
    return t

p = os.path.join(ROOT, 'index.html'); h = open(p, encoding='utf8').read()
m = re.search(r'const SEA_ATLAS=(\{.*?\n?\});', h, re.S)
ATLAS = json.loads(re.sub(r',\s*\}', '}', m.group(1)))

lines = []
for w in WORLDS + ['d_' + k for k in WORLDS[1:]]:  # d_<界> 是地下城，還沒畫的界不放，遊戲會先用那一界的地磚
    if w.startswith('d_') and f'g_{w}_a' not in ATLAS.get(w[2:], {}):
        continue
    t = new(w) or old(w)
    s = Image.new('RGB', (48 * len(KEYS), 48))
    for i, k in enumerate(KEYS):
        s.paste(t[k], (48 * i, 0))
    s = s.quantize(96, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    buf = io.BytesIO(); s.save(buf, 'PNG', optimize=True)
    lines.append(f" {w}:'data:image/png;base64,{base64.b64encode(buf.getvalue()).decode()}'")
out = "/*SWTEX*/const SWTEX={\n" + ",\n".join(lines) + "};/*/SWTEX*/"
h2, n = re.subn(r"/\*SWTEX\*/.*?/\*/SWTEX\*/", lambda m: out, h, flags=re.S)
if n != 1:
    raise SystemExit('index.html 裡找不到 SWTEX 標記')
open(p, 'w', encoding='utf8').write(h2); print('SWTEX', len(out), 'bytes')
