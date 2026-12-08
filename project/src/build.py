#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""雪夜贺卡 v2：AI 分层背景 + 视差 + 独白，单文件自包含"""
import base64, io, os, sys, json
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
ALT = len(sys.argv) > 1 and sys.argv[1] == "alt"
OUT = os.path.join(HERE, "雪夜贺卡_v2b.html" if ALT else "雪夜贺卡_v2.html")

NAME = "pumpkin"          # 收礼人昵称
DATE = "二〇二六 · 冬"

PHOTO_FILES = [("p1.png","那年冬天"),("p2.png","窗前的午后"),("p3.png","圣诞夜"),
               ("p4.png","追到的极光"),("p5.png","台灯下"),("p6.png","窗台"),
               ("p7.png","树梢的光"),("p8.png","雨夜")]
CARD_W, CARD_H = 320, 351

MONO = [
    {"e": 3.19,  "c": [{"t": 0.37, "x": "也许"}, {"t": 0.69, "x": "世界上有 5000 朵和你一模一样的花"}]},
    {"e": 7.03,  "c": [{"t": 4.09, "x": "但只有你，是我独一无二的玫瑰"}]},
    {"e": 14.19, "c": [{"t": 8.21, "x": "如果你下午四点钟来"},
                       {"t": 10.65, "x": "那么从三点钟起"},
                       {"t": 12.57, "x": "我就开始感到幸福"}]},
    {"e": 20.03, "c": [{"t": 15.93, "x": "想要和他人制造羁绊"},
                       {"t": 18.25, "x": "就要承担掉眼泪的风险"}]},
    {"e": 25.40, "c": [{"t": 21.73, "x": "我们不怕掉眼泪"},
                       {"t": 24.45, "x": "但是要值得"}]},
]

def durl(path, mime):
    return "data:%s;base64,%s" % (mime, base64.b64encode(open(path,'rb').read()).decode())

def process(path, q=78):
    im = Image.open(path).convert("RGB"); w, h = im.size
    want = CARD_W / CARD_H
    if w / h > want:
        nw = int(h * want); im = im.crop(((w - nw)//2, 0, (w + nw)//2, h))
    else:
        nh = int(w / want); im = im.crop((0, (h - nh)//2, w, (h + nh)//2))
    im = im.resize((CARD_W, CARD_H), Image.LANCZOS)
    b = io.BytesIO(); im.save(b, "JPEG", quality=q, optimize=True, progressive=True)
    return b.getvalue()

def main():
    photos = []
    for name, cap in PHOTO_FILES:
        d = process(os.path.join(ROOT, name))
        photos.append({"src": "data:image/jpeg;base64," + base64.b64encode(d).decode(), "caption": cap})
    js_items = ",\n    ".join('{src:"%s",caption:"%s"}' % (p["src"], p["caption"]) for p in photos)
    photos_js = "window.PHOTOS=[\n    %s\n  ];" % js_items

    mono_js = "window.MONO=" + json.dumps(MONO, ensure_ascii=False) + ";"

    aimg = {n: durl(os.path.join(ROOT,'out',n+'.webp'),'image/webp')
            for n in ['base','flowers','rose2','wrose','wfield',
              'flowers_p','rose2_p','wrose_p','wfield_p',
              'x_cabin','x_cabin_p','x_tree','x_tree_p','x_path','x_path_p','x_gaze','x_gaze_p',
              'x_hands','x_hands_p','x_hands2','x_hands2_p','x_room','x_room_p','x_hug','x_hug_p']}
    aimg['petal'] = durl(os.path.join(ROOT,'out','petal.png'),'image/png')
    im0 = Image.open(os.path.join(ROOT,'out','base.webp'))
    aimg_js = ("window.AIMG={iw:%d,ih:%d,far:\"%s\"};"
               % (im0.width, im0.height, aimg['base']))

    audio_js = 'window.AURAUDIO="";'
    ap = os.path.join(ROOT,'audio.mp3')
    if os.path.exists(ap):
        audio_js = "window.AURAUDIO=\"data:audio/mpeg;base64,%s\";" % base64.b64encode(open(ap,'rb').read()).decode()

    voice_js = 'window.VOICE="";'
    vp = os.path.join(ROOT,'voice.mp3')
    if os.path.exists(vp):
        voice_js = "window.VOICE=\"data:audio/mpeg;base64,%s\";" % base64.b64encode(open(vp,'rb').read()).decode()

    three = open(os.path.join(ROOT,'three.min.js'),encoding='utf-8').read()
    app = open(os.path.join(HERE,'app.js'),encoding='utf-8').read()
    tpl = open(os.path.join(HERE,'index_template.html'),encoding='utf-8').read()

    rep = {
        "{{THREE}}": three, "{{PHOTOS}}": photos_js, "{{APP}}": app,
        "{{MONO}}": mono_js, "{{AIMG}}": aimg_js, "{{AUDIO}}": audio_js + "\n" + voice_js,
        "{{FAKE}}": "",
        "{{FAR}}": aimg['base'], "{{MID}}": "", "{{NEAR}}": "", "{{BLOOM}}": "",
        "{{ROSE}}": aimg['rose2'],

        "{{ROSE_P}}": aimg['rose2_p'],

        "{{WROSE}}": aimg['wrose'], "{{WROSE_P}}": aimg['wrose_p'],
        "{{WFIELD}}": aimg['wfield'], "{{WFIELD_P}}": aimg['wfield_p'],
        "{{XCABIN}}": aimg['x_cabin'], "{{XCABIN_P}}": aimg['x_cabin_p'],
        "{{XTREE}}": aimg['x_tree'], "{{XTREE_P}}": aimg['x_tree_p'],
        "{{XPATH}}": aimg['x_path'], "{{XPATH_P}}": aimg['x_path_p'],
        "{{XGAZE}}": aimg['x_gaze'], "{{XGAZE_P}}": aimg['x_gaze_p'],
        "{{XHANDS}}": aimg['x_hands'], "{{XHANDS_P}}": aimg['x_hands_p'],
        "{{XHANDS2}}": aimg['x_hands2'], "{{XHANDS2_P}}": aimg['x_hands2_p'],
        "{{XROOM}}": aimg['x_room'], "{{XROOM_P}}": aimg['x_room_p'],
        "{{XHUG}}": aimg['x_hug'], "{{XHUG_P}}": aimg['x_hug_p'],
        "{{PETAL}}": aimg['petal'],
        "{{NAME}}": NAME, "{{DATE}}": DATE,
    }
    html = tpl
    for k, v in rep.items():
        html = html.replace(k, v)
    with open(OUT,'w',encoding='utf-8') as f: f.write(html)
    print("built:", OUT, "%.2f MiB" % (os.path.getsize(OUT)/1048576))

if __name__ == '__main__':
    sys.exit(main())
