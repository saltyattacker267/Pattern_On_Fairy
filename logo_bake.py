"""게임 로고(Pattern on Fairy)와 PRESS START 글자 이미지를 굽는다 (2026-12-29 사용자 요청: 켈틱풍 글꼴).

사용법: py -V:3.13 logo_bake.py <글꼴 폴더> [로고 글꼴 파일 이름] [저장 폴더]
- 글꼴은 Google Fonts의 공개 글꼴(SIL OFL, 상업 이용 가능): UncialAntiqua-Regular.ttf, Metamorphous-Regular.ttf
  https://github.com/google/fonts/tree/main/ofl/uncialantiqua , .../metamorphous
- 결과가 그림이라 게임에는 글꼴 파일을 넣지 않는다.
"""
import math
import os
import sys

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

SS = 2            # 크게 그려 줄이는 배율
W, H = 1000, 640  # 로고 크기 (게임 화면 폭 540의 약 2배)
FILL = (250, 236, 203)    # 글자 색: 부드러운 크림색 단색 (2026-12-29 사용자 결정, 금속 그라데이션에서 바꿈)
LINE = (62, 54, 104)      # 테두리 색


def grow(mask, px):
    return mask.filter(ImageFilter.MaxFilter(px * 2 + 1)) if px < 12 else mask.filter(ImageFilter.GaussianBlur(px * 0.55)).point(lambda v: min(255, int(v * 6)))


def braid(size, x0, x1, cy, amp, wave, thick):
    """두 가닥이 위아래로 엇갈려 꼬인 켈틱 매듭 띠"""
    gold = Image.new("L", size, 0)
    d = ImageDraw.Draw(gold)
    n = max(1, round((x1 - x0) / wave))
    step = (x1 - x0) / n

    def stroke(sign, a, b, t, fill):
        m = int(60 * (b - a)) + 2
        for i in range(m + 1):
            u = a + (b - a) * i / m
            x, y = x0 + step * u, cy + sign * amp * math.sin(math.pi * u)
            d.ellipse((x - t / 2, y - t / 2, x + t / 2, y + t / 2), fill=fill)
    for s in (1, -1):
        stroke(s, 0, n, thick, 255)
    for k in range(1, n):
        over = 1 if k % 2 else -1  # 번갈아 위로 지나간다
        stroke(over, k - 0.13, k + 0.13, thick * 1.9, 0)
        stroke(over, k - 0.42, k + 0.42, thick, 255)
    return gold


def fit(path, text, width):
    size = 40
    while ImageFont.truetype(path, size + 4).getlength(text) < width:
        size += 4
    return ImageFont.truetype(path, size)


def finish(mask, out, size):
    """바깥부터: 부드러운 그림자, 테두리, 단색 글자"""
    img = Image.new("RGBA", mask.size, FILL + (0,))
    for m, color, k in ((grow(mask, 6 * SS).filter(ImageFilter.GaussianBlur(9 * SS)), LINE, 0.55),
                        (grow(mask, 4 * SS), LINE, 1.0),
                        (mask, FILL, 1.0)):
        layer = Image.new("RGBA", mask.size, color + (0,))
        layer.putalpha(m.point(lambda v: int(v * k)))
        img = Image.alpha_composite(img, layer)
    img = img.resize(size, Image.LANCZOS)
    img.save(out)
    return img


def word(d, text, font, cx, base):
    """한 낱말을 그린다. 언셜체의 t는 c처럼 읽히므로 가로획 위로 기둥을 세운다"""
    x = cx - font.getlength(text) / 2
    d.text((x, base), text, font=font, fill=255, anchor="ls")
    if "Uncial" not in font.path:
        return
    em = font.size
    for i, ch in enumerate(text):
        if ch != "t":
            continue
        gx = x + font.getlength(text[:i])
        box = d.textbbox((gx, base), ch, font=font, anchor="ls")
        sx, top, t = box[0] + (box[2] - box[0]) * 0.40, box[1], em * 0.052
        d.polygon([(sx - t, top + em * 0.12), (sx - t * 1.25, top - em * 0.13), (sx + t * 1.35, top - em * 0.20), (sx + t, top + em * 0.12)], fill=255)


def logo(font, out):
    size = (W * SS, H * SS)
    mask = Image.new("L", size, 0)
    d = ImageDraw.Draw(mask)
    big = fit(font, "Pattern", W * SS * 0.92)
    small = ImageFont.truetype(font, int(big.size * 0.42))
    cx = W * SS / 2
    word(d, "Pattern", big, cx, int(H * SS * 0.355))
    word(d, "Fairy", big, cx, int(H * SS * 0.835))
    y = H * SS * 0.505
    d.text((cx, y), "on", font=small, fill=255, anchor="mm")
    half = small.getlength("on") / 2 + 34 * SS
    for a, b in ((W * SS * 0.13, cx - half), (cx + half, W * SS * 0.87)):
        mask = ImageChops.lighter(mask, braid(size, a, b, y, 13 * SS, 46 * SS, 8 * SS))
        dd = ImageDraw.Draw(mask)
        for x in (a, b):  # 매듭 양 끝의 구슬 (패턴의 노드)
            dd.ellipse((x - 9 * SS, y - 9 * SS, x + 9 * SS, y + 9 * SS), fill=255)
    return finish(mask, out, (W, H))


def press(font, out):
    w, h = 640, 110
    mask = Image.new("L", (w * SS, h * SS), 0)
    d = ImageDraw.Draw(mask)
    f = ImageFont.truetype(font, 58 * SS)
    text = "PRESS START"
    gap = 5 * SS
    x = (w * SS - f.getlength(text) - gap * (len(text) - 1)) / 2
    for ch in text:
        d.text((x, h * SS / 2), ch, font=f, fill=255, anchor="lm")
        x += f.getlength(ch) + gap
    return finish(mask, out, (w, h))


if __name__ == "__main__":
    fonts = sys.argv[1]
    name = sys.argv[2] if len(sys.argv) > 2 else "UncialAntiqua-Regular.ttf"
    out = sys.argv[3] if len(sys.argv) > 3 else os.path.join("assets", "ui")
    logo(os.path.join(fonts, name), os.path.join(out, "logo.png"))
    press(os.path.join(fonts, "Metamorphous-Regular.ttf"), os.path.join(out, "press_start.png"))
