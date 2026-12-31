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


def bell(f, sec):  # 작은 청동 종. 높은 울림일수록 빨리 사라지고, 살짝 어긋난 두 음이 겹쳐 맑게 떨린다
    k = np.arange(int(1.5 * R)) / R
    y = 0
    for ratio, amp, d in ((1, 1, 1), (1.0025, 0.6, 1), (2.41, 0.42, 0.5), (3.9, 0.22, 0.28), (5.6, 0.1, 0.14)):
        y = y + amp * np.sin(2 * np.pi * f * ratio * k) * np.exp(-k / (sec * d))
    return y * np.minimum(1, k / 0.0015) / 2.3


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


def ring_band(x, lo, hi):  # 되풀이해도 이음매가 없게 거르는 band
    f = np.fft.rfftfreq(len(x), 1 / R)
    y = np.fft.irfft(np.fft.rfft(x) / np.sqrt(1 + (lo / np.maximum(f, 1)) ** 6) / np.sqrt(1 + (f / hi) ** 6), len(x))
    return y / abs(y).max()


def ring(x, sec, grain=0.24):  # 짧은 녹음을 조각내 겹쳐, 이음매 없이 되풀이되는 sec초짜리로 늘린다
    r = np.random.default_rng(5)
    n, g = int(sec * R), int(grain * R)
    hop = n // round(n / (g / 4))
    out = np.zeros(n)
    for i in range(0, n - hop // 2, hop):
        a = r.integers(0, len(x) - g)
        out[(i + np.arange(g)) % n] += x[a:a + g] * np.hanning(g)
    return out / abs(out).max()


def ropes():  # 밧줄 타는 소리 후보 (되풀이용). 녹음에 고른 박자와 음을 섞어 현실감을 던다 (2026-12-30 사용자 요청)
    hiss = ring(load('fuse.wav')[int(0.05 * R):int(0.48 * R)], 2.0)
    n, f = len(hiss), int(0.1 * R)
    x = load('fire_crackle.wav')
    pop = x[:n].copy()
    pop[:f] = pop[:f] * np.linspace(0, 1, f) + x[n:n + f] * np.linspace(1, 0, f)
    pop = ring_band(pop, 500, 6000)
    k = np.arange(n) / R
    pulse = 0.35 + 0.65 * np.exp(-(k * 8 % 1) * 2.2)  # 1초에 8번 "치치치칙"
    r = np.random.default_rng(7)
    dots = np.zeros(n)  # 음이 있는 불똥 "톡톡". 다섯 음 안에서만 골라 어긋나게 들리지 않는다
    m = int(0.09 * R)
    t = np.arange(m) / R
    for i in range(16):
        if r.random() < 0.7:
            q = r.choice([784, 880, 1047, 1175, 1319]) * (1 + 0.5 * np.exp(-t / 0.006))
            at = int(i * 0.125 * R)
            dots[(at + np.arange(m)) % n] += r.uniform(0.5, 1) * np.sin(2 * np.pi * np.cumsum(q) / R) * np.exp(-t / 0.018) * np.minimum(1, t / 0.001)
    whistle = ring_band(hiss, 1500, 1700) * pulse
    return {'D': np.tanh(0.8 * ring_band(hiss, 500, 3200) * pulse + 0.5 * pop + 0.45 * dots),
            'E': np.tanh(0.35 * ring_band(hiss, 500, 3000) * pulse + 0.55 * whistle + 0.8 * dots)}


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
    s['rope'] = ropes()['D']
    big = boom(0.8)
    # 동료 스킬: 낮은 충격 뒤 숨을 고르는 바람(컷인), 이어서 참격(적중)
    n = int(0.46 * R)
    t = np.linspace(0, 1, n)
    wind = band(np.random.default_rng(4).standard_normal(n), 200, 1100) * np.where(t < 0.75, (t / 0.75) ** 1.6, ((1 - t) / 0.25) ** 1.4)
    s['cutin'] = mix([(0, 1, big), (0.08, 0.6, wind / abs(wind).max())], 1.15, 0.55)
    s['skillHit'] = mix([(0, 0.9, swing(0.1, 1500, 8000)), (0.05, 1.2, short(c[0], 0.1, 0.4)), (0.05, 1, short(pitch(c[3], 0.78), 0.08, 0.35)),
                         (0.05, 0.55, boom(1.0))], 2.4, 0.6)
    s['buff'] = mix([(0, 0.9, short(w('fire_3'), 0.35, 0.7)), (0, 0.6, pitch(w('spell'), 0.85)), (0, 0.35, damp(w('bong'), 0.2))], 1.6, 0.7)
    # 완충: 처마 끝 풍경이 바람에 흔들려 두세 번 부딪힌다
    s['ready'] = mix([(0, 1, bell(1760, 0.55)), (0.13, 0.5, bell(1760, 0.5)), (0.36, 0.28, bell(1760, 0.5))], 0.5, 1.5)
    # 보스 처치 (그로기도 함께 쓴다): "쿵"(slam) 층을 뺐다. 다른 충격과 이어져 "쿵쿵"으로 들려 거슬렸다 (2026-12-31 사용자 결정: 쿵 소리는 한 번만)
    # 뺀 것 - 보스 처치: (0.45, 0.5, bright(w('slam')))
    # 칼날도 뺐고, 자갈처럼 들리던 돌 부서짐(rock)은 큰 바위(boulder)로 바꿨다 (2026-12-31 사용자 결정)
    s['bossKill'] = mix([(0, 1, bright(w('explosion'))), (0, 0.2, thump(160, 50, 0.12)), (0.08, 0.9, bright(pitch(w('roar_2'), 0.9))),
                         (0, 0.8, band(w('boulder'), 120, 20000))], 2.4, 1.5)
    s['gimmickWarn'] = mix([(0, 1, warm(pitch(w('gong'), 0.75))), (0, 0.9, big), (0.22, 0.9, big)], 1.4, 1.0)
    s['assault'] = mix([(0, 1, bright(w('roar_1'))), (0, 0.8, swing(0.34, 400, 4500))], 2.0, 0.5)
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


# 게임에 넣는 소리 (2026-12-31 사용자 선택). 보스 처치만 위 녹음을 쓰고, 나머지는 sound_inst_bake.py의 악기 소리를 쓴다
KEEP = ('bossKill',)  # 그로기도 이 소리를 함께 쓴다
PICKS = {  # 게임 이름: (묶음, 그 안의 이름). 묶음 - 가: 하프와 류트, 나: 손북과 마림바, 다: 피리와 종, 완충: sound_inst_bake.py의 ready
    'node1': ('가', 'node1'), 'node2': ('가', 'node2'), 'node3': ('가', 'node3'),
    'hit1': ('가', 'hit1'), 'hit2': ('가', 'hit2'), 'hit3': ('가', 'hit3'),
    'crit': ('가', 'crit'), 'kill': ('가', 'kill'), 'cutin': ('가', 'skillHit'), 'ready': ('완충', 'ready4'),
    'clear': ('가', 'clear'), 'summonGather': ('가', 'summonGather'), 'summonReveal1': ('가', 'summonReveal1'),
    'hurt': ('나', 'hurt'), 'rope': ('나', 'rope'), 'gimmickWarn': ('나', 'gimmickWarn'), 'click': ('나', 'click'),
    'block': ('다', 'block'), 'defeat': ('다', 'defeat')
}


if __name__ == '__main__':
    import sound_inst_bake as inst
    made = build()
    baked = {k: pack(made[k]) for k in KEEP}
    sets = {'가': inst.strings(), '나': inst.drums(), '다': inst.winds(), '완충': inst.ready()}
    done = {k: inst.finish(name, sets[group][name]) for k, (group, name) in PICKS.items()}
    top = {}  # 번갈아 내는 소리(node1~3, hit1~3)는 vol 하나를 함께 쓰므로 가장 큰 것에 맞춘다
    for k, (peak, wave16) in done.items():
        top[k.rstrip('123')] = max(peak, top.get(k.rstrip('123'), 0))
    for k, (peak, wave16) in done.items():
        x = np.frombuffer(base64.b64decode(wave16), '<i2') * (peak / top[k.rstrip('123')])
        baked[k] = base64.b64encode(np.round(x).astype('<i2').tobytes()).decode()
    for k, peak in top.items():
        print('%s vol %.2f' % (k, peak))  # sound.js의 vol에 적으면 비교 페이지에서 들은 크기와 같다
    lines = ["    %s: '%s'" % (k, text) for k, text in baked.items()]
    with open(OUT, 'w', encoding='utf-8', newline='\n') as f:
        f.write('// sound_bake.py가 만든 파일이다. 직접 고치지 않는다. 출처: assets/sounds/CREDITS.md\n'
                '// index.html을 파일로 열어도 소리가 나도록 녹음을 글자로 바꿔 담았다 (16비트 모노, 초당 %d).\n' % OUT_RATE +
                "(function (POF) {\n  'use strict';\n  POF.SoundData = {\n" + ',\n'.join(lines) + '\n  };\n})(window.POF = window.POF || {});\n')
    print('[SUCCESS] %s (%dKB)' % (OUT, os.path.getsize(OUT) // 1024))
