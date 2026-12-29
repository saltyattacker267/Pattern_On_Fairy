"""동료 스킬 이름을 붓글씨 그림으로 굽는다 (컷인용, 2026-12-29 사용자 요청: 글꼴을 넣고 크고 화려하게).

사용법: py -V:3.13 -I skill_text_bake.py <글꼴 폴더>
- 스킬 이름과 상징색은 js/config/partners.js에서 읽는다. 이름을 바꾸면 다시 실행한다.
- 글꼴: East Sea Dokdo (SIL OFL, 상업 이용 가능) https://github.com/google/fonts/tree/main/ofl/eastseadokdo
- 결과: assets/ui/skill_<동료 아이디>.png (글꼴 파일은 게임에 넣지 않는다)
"""
import io
import os
import re
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H = 1000, 300   # 게임에서는 절반 크기로 그린다
SS = 2


def bake(font_path, text, color, out):
    size = 420
    while True:
        font = ImageFont.truetype(font_path, size)
        box = font.getbbox(text)
        if box[2] - box[0] <= W * SS * 0.88 and box[3] - box[1] <= H * SS * 0.66:
            break
        size -= 6
    mask = Image.new("L", (W * SS, H * SS), 0)
    ImageDraw.Draw(mask).text(((W * SS - box[0] - box[2]) / 2, (H * SS - box[1] - box[3]) / 2), text, font=font, fill=255,
                              stroke_width=2 * SS, stroke_fill=255)
    mask = mask.resize((W, H), Image.LANCZOS)
    dark = tuple(int(c * 0.22) for c in color)
    img = Image.new("RGBA", (W, H), color + (0,))
    thick = mask.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(1))
    edge = mask.filter(ImageFilter.MaxFilter(17)).filter(ImageFilter.GaussianBlur(1.5))
    glow = edge.filter(ImageFilter.GaussianBlur(16)).point(lambda v: min(255, int(v * 1.25)))
    for m, c in ((glow, color), (edge, color), (thick, dark), (mask, (255, 255, 255))):
        layer = Image.new("RGBA", (W, H), c + (0,))
        layer.putalpha(m)
        img = Image.alpha_composite(img, layer)
    img.save(out)


if __name__ == "__main__":
    src = io.open("js/config/partners.js", encoding="utf-8").read()
    font = os.path.join(sys.argv[1], "EastSeaDokdo-Regular.ttf")
    found = re.findall(r"id: '(\w+)', name: '[^']+', color: '#(\w{6})'.*?active: \{[^}]*label: '([^']+)'", src.split("\n    party:")[0], re.S)
    for pid, color, label in found:
        bake(font, label + "!", tuple(int(color[i:i + 2], 16) for i in (0, 2, 4)), "assets/ui/skill_%s.png" % pid)
        print(pid, label)
