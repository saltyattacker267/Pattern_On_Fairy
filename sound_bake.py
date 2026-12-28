# 녹음한 소리를 겹쳐 전투 효과음을 만들고 assets/sounds/sound_data.js로 묶는다.
# 사용법: py -V:3.13 sound_bake.py   (numpy 필요)
# 재료: assets/_raw/sounds/*.wav (출처는 assets/sounds/CREDITS.md). 크기와 재생 간격은 js/config/sound.js에서 조정한다.
import base64
import os
import wave

import numpy as np

ROOT = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(ROOT, 'assets', '_raw', 'sounds')
OUT = os.path.join(ROOT, 'assets', 'sounds', 'sound_data.js')
R = 44100         # 재료의 초당 표본 수
OUT_RATE = 32000  # 저장할 표본 수. js/audio/SoundFx.js의 RATE와 같아야 한다
DRIVE = 2.6       # 거친 정도
LOW = 0.22        # 묵직한 충격 층의 크기. 크면 둔탁해진다
rng = np.random.default_rng(3)  # 만들 때마다 같은 결과가 나오게 고정


def load(name):
    with wave.open(os.path.join(RAW, name), 'rb') as w:
        return np.frombuffer(w.readframes(w.getnframes()), '<i2') / 32768.0


def band(x, lo, hi):
    n = len(x) + 4096
    f = np.fft.rfftfreq(n, 1 / R)
    g = 1 / np.sqrt(1 + (lo / np.maximum(f, 1)) ** 6) / np.sqrt(1 + (f / hi) ** 6)
    return np.fft.irfft(np.fft.rfft(x, n) * g, n)[:len(x)]


def damp(x, sec):
    return x * np.exp(-np.arange(len(x)) / R / sec)


def short(x, sec, dur):  # 여운을 줄이고 dur초에서 끊는다
    y = damp(x, sec)[:int(dur * R)]
    return y * np.minimum(1, np.linspace(1, 0, len(y)) * 4)


def pitch(x, ratio):
    return np.interp(np.arange(0, len(x) - 1, ratio), np.arange(len(x)), x)


def swing(dur, lo, hi):  # 칼이 바람을 가르는 소리
    n = int(dur * R)
    x = band(rng.standard_normal(n), lo, hi) * np.sin(np.pi * np.linspace(0, 1, n) ** 1.8) ** 2
    return x / abs(x).max()


def thump(f0, f1, sec):  # 몸에 닿는 충격
    n = int(0.25 * R)
    k = np.arange(n) / R
    f = f1 + (f0 - f1) * np.exp(-k / 0.025)
    c = band(rng.standard_normal(n), 300, 2200) * np.exp(-k / 0.018)
    return np.sin(2 * np.pi * np.cumsum(f) / R) * np.exp(-k / sec) + 0.7 * c / abs(c).max()


def crumble(dur, sec):  # 무너지는 소리
    n = int(dur * R)
    return band(rng.standard_normal(n), 200, 1800) * np.exp(-np.arange(n) / R / sec) / 3


def mix(parts, drive, dur):  # parts: (시작 초, 크기, 소리)
    out = np.zeros(max(int(a * R) + len(x) for a, g, x in parts))
    for a, g, x in parts:
        i = int(a * R)
        out[i:i + len(x)] += g * x
    out = band(np.tanh(out / abs(out).max() * drive), 60, 14000)[:int(dur * R)]
    n = int(0.06 * R)
    out[-n:] *= np.linspace(1, 0, n)
    return out


def warm(x, hi=2600):  # 귀가 아픈 높은 소리를 깎고 휴대폰에서 들리는 중음을 더한다
    y = band(x, 70, hi) + 0.9 * band(x, 250, hi)
    return y / abs(y).max()


def boom(f):  # 북, 폭발, 충격을 겹친 큰 한 방. f가 작을수록 낮다
    y = mix([(0, 1, pitch(load('drum.wav'), 0.9 * f)), (0, 0.8, thump(210 * f, 60 * f, 0.13)),
             (0, 0.9, band(pitch(load('explosion.wav'), 0.7 * f), 120, 2600)), (0, 0.5, band(load('punch_2.wav'), 150, 2500))], 1.8, 0.6)
    y /= abs(y).max()
    m = band(np.tanh(4 * y), 260, 2800)
    y = 0.45 * y + m / abs(m).max()
    return y / abs(y).max()


def build():
    c = [load('clash_%d.wav' % i) for i in (1, 2, 3, 4)]
    s = {}
    for i in range(3):
        s['node%d' % (i + 1)] = mix([(0, 0.5, swing(0.05, 2500, 8000)), (0.015, 0.7, damp(c[i], 0.022))], 1.2, 0.16)
        s['hit%d' % (i + 1)] = mix([(0, 1, damp(c[i], 0.2)), (0, LOW, thump(170, 70, 0.05))], DRIVE, 0.45)
    s['dash'] = swing(0.2, 1200, 6000)
    s['crit'] = mix([(0, 1, short(c[0], 0.055, 0.3)), (0, 0.8, short(pitch(c[3], 0.84), 0.05, 0.3)),
                     (0, 0.6, short(pitch(c[1], 1.12), 0.03, 0.2)), (0, LOW * 0.7 + 0.08, thump(260, 95, 0.035))], DRIVE * 1.5, 0.3)
    s['block'] = mix([(0, 1, short(pitch(c[1], 1.1), 0.045, 0.24)), (0.006, 0.7, short(c[3], 0.04, 0.22)),
                      (0, LOW * 0.6 + 0.12, thump(300, 150, 0.025))], DRIVE * 1.3, 0.25)
    s['kill'] = mix([(0, 0.6, swing(0.16, 700, 5000)), (0.06, 1, damp(c[2], 0.18)),
                     (0.06, LOW * 1.4, thump(150, 45, 0.1)), (0.1, 0.5, crumble(0.35, 0.08))], DRIVE, 0.55)

    # 칼 소리 말고 나머지 전투 소리
    w = lambda name: load(name + '.wav')
    bright = lambda x: band(x, 220, 20000)  # 휴대폰에서 안 들리는 저음을 덜어 낸다
    s['hurt'] = mix([(0, 1, band(short(c[1], 0.03, 0.15), 200, 2200)), (0, 0.5, bright(w('punch_2')))], 1.6, 0.2)
    s['rope'] = mix([(0, 1, bright(w('wood_hit'))), (0, 0.35, w('tick'))], 1.6, 0.16)
    big = boom(0.8)
    # 동료 스킬: 낮은 충격 뒤 숨을 고르는 바람(컷인), 이어서 참격(적중)
    n = int(0.46 * R)
    t = np.linspace(0, 1, n)
    wind = band(np.random.default_rng(4).standard_normal(n), 200, 1100) * np.where(t < 0.75, (t / 0.75) ** 1.6, ((1 - t) / 0.25) ** 1.4)
    s['cutin'] = mix([(0, 1, big), (0.08, 0.6, wind / abs(wind).max())], 1.15, 0.55)
    s['skillHit'] = mix([(0, 0.9, swing(0.1, 1500, 8000)), (0.05, 1.2, short(c[0], 0.1, 0.4)), (0.05, 1, short(pitch(c[3], 0.78), 0.08, 0.35)),
                         (0.05, 0.55, boom(1.0))], 2.4, 0.6)
    s['buff'] = mix([(0, 0.9, short(w('fire_3'), 0.35, 0.7)), (0, 0.6, pitch(w('spell'), 0.85)), (0, 0.35, damp(w('bong'), 0.2))], 1.6, 0.7)
    s['bossKill'] = mix([(0, 1, bright(w('explosion'))), (0, 0.8, short(c[3], 0.12, 0.4)), (0, 0.2, thump(160, 50, 0.12)),
                         (0.08, 0.9, bright(pitch(w('roar_2'), 0.9))), (0.12, 0.9, w('rock')), (0.45, 0.5, bright(w('slam')))], 2.4, 1.5)
    s['gimmickWarn'] = mix([(0, 1, warm(pitch(w('gong'), 0.75))), (0, 0.9, big), (0.22, 0.9, big)], 1.4, 1.0)
    s['assault'] = mix([(0, 1, bright(w('roar_1'))), (0, 0.8, swing(0.34, 400, 4500))], 2.0, 0.5)
    s['groggy'] = mix([(0, 0.9, bright(w('slam'))), (0, 0.6, short(c[2], 0.06, 0.3)), (0.05, 0.6, w('metal_fall')), (0.1, 0.8, bright(w('groan')))], 1.8, 0.95)
    s['bossSiren'] = mix([(0, 1, warm(w('boss_music'), 3200)), (0, 0.8, big)], 1.15, 2.6)
    s['clear'] = mix([(0, 1, warm(w('war'), 3500)), (0, 0.8, big)], 1.15, 2.6)
    s['defeat'] = mix([(0, 1, warm(w('defeat_music'), 2600)), (0, 0.5, big)], 1.15, 2.6)

    # 피버: 힘이 차오르다 불꽃이 터진다
    n = int(0.25 * R)
    rise = band(rng.standard_normal(n), 900, 7000) * np.linspace(0, 1, n) ** 2.2
    fire = short(w('fire_2')[int(0.35 * R):], 0.3, 0.7)
    fire /= abs(fire).max()
    s['feverStart'] = mix([(0, 0.6, rise / abs(rise).max()), (0.24, 1, fire), (0.24, 0.9, short(pitch(c[0], 1.15), 0.14, 0.5)),
                           (0.24, 0.5, boom(1.0))], 1.7, 1.0)
    glow = band(fire, 200, 2500)[:int(0.35 * R)]
    s['feverEnd'] = mix([(0, 0.8, glow / abs(glow).max()), (0, 0.6, short(pitch(c[2], 0.9), 0.08, 0.3))], 1.4, 0.4)

    # 메뉴
    s['click'] = mix([(0, 1, band(w('stone'), 200, 4000)), (0, 0.35, damp(w('clink'), 0.02))], 1.3, 0.1)
    n = int(1.15 * R)
    rise = np.linspace(0.05, 1, n) ** 1.6
    s['summonGather'] = mix([(0, 1, warm(rng.standard_normal(n), 2200) * rise), (0, 0.8, np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(w('spell'))), warm(w('spell'))[::-1]) * rise)], 1.3, 1.15)
    return s


def pack(x):
    n = int(len(x) * OUT_RATE / R)
    x = np.interp(np.arange(n) * R / OUT_RATE, np.arange(len(x)), x)
    x[-1] = 0
    return base64.b64encode(np.round(x / abs(x).max() * 32767).astype('<i2').tobytes()).decode()


if __name__ == '__main__':
    baked = build()
    lines = ["    %s: '%s'" % (k, pack(x)) for k, x in baked.items()]
    with open(OUT, 'w', encoding='utf-8', newline='\n') as f:
        f.write('// sound_bake.py가 만든 파일이다. 직접 고치지 않는다. 출처: assets/sounds/CREDITS.md\n'
                '// index.html을 파일로 열어도 소리가 나도록 녹음을 글자로 바꿔 담았다 (16비트 모노, 초당 %d).\n' % OUT_RATE +
                "(function (POF) {\n  'use strict';\n  POF.SoundData = {\n" + ',\n'.join(lines) + '\n  };\n})(window.POF = window.POF || {});\n')
    print('[SUCCESS] %s (%dKB)' % (OUT, os.path.getsize(OUT) // 1024))
