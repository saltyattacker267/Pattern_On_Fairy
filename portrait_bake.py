"""메뉴용 작은 캐릭터 그림을 굽는다 (2026-12-30 사용자 결정: 원본을 바로 줄여 보이면 선이 자글거린다).

사용법: py -V:3.13 portrait_bake.py
- 동료 cutin_[아이디].png -> assets/characters/portraits/[아이디].png, 주인공 fairy_base.png -> hero.png
- 원본 그림을 바꾸면 다시 실행한다. 원본은 바꾸지 않는다.
"""
import glob
import os

from PIL import Image

WIDTH = 640
PREFIX = "cutin_"
OUT = "assets/characters/portraits"


def bake(src, name):
    im = Image.open(src).convert("RGBa")  # 투명도를 곱한 상태로 줄여야 가장자리 색이 번지지 않는다
    im = im.resize((WIDTH, round(im.height * WIDTH / im.width)), Image.LANCZOS).convert("RGBA")
    path = f"{OUT}/{name}.png"
    im.save(path, optimize=True)
    print(path, im.size, f"{os.path.getsize(path) // 1024}KB")


os.chdir(os.path.dirname(os.path.abspath(__file__)))
os.makedirs(OUT, exist_ok=True)
bake("assets/characters/fairy/fairy_base.png", "hero")
for f in sorted(glob.glob(f"assets/characters/partners/{PREFIX}*.png")):
    bake(f, os.path.basename(f)[len(PREFIX):-4])
