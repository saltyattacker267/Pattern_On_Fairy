"""앱용 게임 폴더(dist/www) 만들기. 원본과 HTML 버전은 건드리지 않는다.

사용법: py -V:3.13 app_build.py
- index.html, css, js, 게임에서 쓰는 assets만 복사한다 (assets/_raw, assets/test 제외)
- PNG를 WebP로 바꾸고 코드의 .png 경로도 .webp로 바꾼다. 변환한 그림은 dist/webp_cache에 두고 바뀐 것만 다시 만든다
- 프로토타입 앱 설정(APP_CONFIG)을 넣고 디버그 버튼을 숨긴다
PC와 모바일 앱이 이 폴더를 함께 쓴다.
"""
import hashlib
import os
import shutil
import sys
from concurrent.futures import ThreadPoolExecutor

from PIL import Image

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, 'dist', 'www')
CACHE = os.path.join(ROOT, 'dist', 'webp_cache')
SKIP_DIRS = {'_raw', 'test'}
SKIP_FILES = {'app_icon_lantern.png', 'CREDITS.md'}
QUALITY = 92

# 화면에 작게 그려져 절반 크기로도 충분한 그림 (높이 상한 px). 휴대폰 메모리를 줄인다
MAX_HEIGHT = [('assets/characters/partners/battle_back_', 1200), ('assets/characters/fairy/fairy_battle_back', 1200)]
# 선이 또렷해야 하고 9조각으로 이어 붙이는 그림은 손실 없이 바꾼다
LOSSLESS = ('assets/ui/',)

# 앱(프로토타입) 설정. 정식 출시 때는 Outgame.rateSet과 시작 피로도도 바꾼다 (docs/handoff_code.md "배포 전 확인")
APP_CONFIG = """  <style>#debugBar { display: none !important; }</style>
  <script>
    POF.Balance.progress.unlockAll = false; // 앞 스테이지를 깨야 다음이 열린다
    POF.Outgame.build = 'proto';            // 퀘스트를 모두 받으면 바로 다시 시작
  </script>
"""


def convert(rel):
    """PNG 1장을 WebP로 바꿔 넣는다. (원본 크기, 바뀐 크기)"""
    src = os.path.join(ROOT, rel)
    with open(src, 'rb') as f:
        data = f.read()
    limit = next((h for p, h in MAX_HEIGHT if rel.startswith(p)), 0)
    lossless = rel.startswith(LOSSLESS)
    key = hashlib.sha1(data + f'{QUALITY}/{limit}/{lossless}'.encode()).hexdigest()
    cached = os.path.join(CACHE, key + '.webp')
    if not os.path.exists(cached):
        img = Image.open(src)
        img = img.convert('RGBA' if 'A' in img.getbands() or 'transparency' in img.info else 'RGB')
        if limit and img.height > limit:
            size = (round(img.width * limit / img.height), limit)
            # 투명한 곳의 색이 가장자리에 번지지 않게 알파를 곱한 상태로 줄인다
            img = img.convert('RGBa').resize(size, Image.LANCZOS).convert('RGBA') if img.mode == 'RGBA' else img.resize(size, Image.LANCZOS)
        img.save(cached + '.tmp', 'WEBP', quality=100 if lossless else QUALITY, lossless=lossless, method=4 if lossless else 6)
        os.replace(cached + '.tmp', cached)
    dst = os.path.join(OUT, rel[:-4] + '.webp')
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    shutil.copyfile(cached, dst)
    return len(data), os.path.getsize(cached)


def main():
    if os.path.isdir(OUT):
        shutil.rmtree(OUT)
    os.makedirs(OUT)
    os.makedirs(CACHE, exist_ok=True)

    pngs = []
    for top in ('css', 'js', 'assets'):
        for folder, dirs, files in os.walk(os.path.join(ROOT, top)):
            dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
            for name in files:
                rel = os.path.relpath(os.path.join(folder, name), ROOT).replace('\\', '/')
                if name in SKIP_FILES:
                    continue
                if name.endswith('.png'):
                    pngs.append(rel)
                    continue
                dst = os.path.join(OUT, rel)
                os.makedirs(os.path.dirname(dst), exist_ok=True)
                if top in ('css', 'js'):
                    with open(os.path.join(ROOT, rel), encoding='utf-8', newline='') as f:
                        text = f.read()
                    with open(dst, 'w', encoding='utf-8', newline='') as f:
                        f.write(text.replace('.png', '.webp'))
                else:
                    shutil.copyfile(os.path.join(ROOT, rel), dst)

    with open(os.path.join(ROOT, 'index.html'), encoding='utf-8') as f:
        html = f.read()
    mark = '  <script src="assets/sounds/sound_data.js"></script>\n'
    if html.count(mark) != 1:
        sys.exit('[FAIL] index.html에서 앱 설정을 넣을 자리를 찾지 못했습니다')
    html = html.replace(mark, APP_CONFIG + mark).replace('Pattern on Fairy - Prototype', 'Pattern on Fairy')
    shutil.copyfile(os.path.join(ROOT, 'app', 'app_shell.js'), os.path.join(OUT, 'app_shell.js'))
    shutil.copyfile(os.path.join(ROOT, 'app', 'licenses.txt'), os.path.join(OUT, 'licenses.txt'))  # 글꼴과 오픈 소스 라이선스 고지
    html = html.replace('</body>', '  <script src="app_shell.js"></script>\n</body>')
    with open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(html)

    with ThreadPoolExecutor(os.cpu_count()) as pool:
        sizes = list(pool.map(convert, pngs))
    total = sum(os.path.getsize(os.path.join(d, n)) for d, _, fs in os.walk(OUT) for n in fs)
    print(f'[SUCCESS] 그림 {len(sizes)}장 {sum(s[0] for s in sizes) / 1e6:.0f}MB → {sum(s[1] for s in sizes) / 1e6:.0f}MB, 폴더 전체 {total / 1e6:.0f}MB: {OUT}')


if __name__ == '__main__':
    main()
