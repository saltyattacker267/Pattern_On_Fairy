# 악기 녹음으로 만든 효과음 후보 3묶음을 tests/sound_inst_data.js로 묶는다 (2026-12-31 사용자 요청: 배경 음악과 같은 악기로 효과음 만들기).
# 사용법: py -V:3.13 sound_inst_bake.py   (numpy 필요). 듣기: tests/sound_inst.html
# 재료: assets/_raw/sounds/inst/<악기>_<음높이 x100>.wav (출처는 assets/sounds/CREDITS.md). 음높이는 MIDI 번호 (62 = 레, 69 = 라)
# 음은 레·미·솔·라·도만 쓴다. 배경 음악 세 곡에 모두 자주 나오는 음이라 언제 울려도 어긋나게 들리지 않는다.
import base64
import glob
import os
import wave

import numpy as np

ROOT = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(ROOT, 'assets', '_raw', 'sounds', 'inst')
OUT = os.path.join(ROOT, 'tests', 'sound_inst_data.js')
R = 44100
OUT_RATE = 32000  # js/audio/SoundFx.js의 RATE와 같다

# 소리마다 목표 크기 (dB, 가장 큰 0.1초의 평균). 배경 음악은 약 -21dB이다. 자주 나는 소리일수록 작게 둔다
LEVEL = {'click': -25, 'summonGather': -24, 'summonReveal1': -19, 'node': -25, 'dash': -28, 'hit': -18, 'crit': -14.5,
         'kill': -17, 'bossKill': -13.5, 'cutin': -18, 'skillHit': -14.5, 'ready': -20, 'buff': -19, 'feverStart': -15,
         'feverEnd': -19, 'hurt': -16, 'rope': -26, 'gimmickWarn': -16, 'assault': -18, 'defeat': -17, 'block': -17,
         'groggy': -17, 'clear': -15}


def load(path):
    with wave.open(path, 'rb') as w:
        return np.frombuffer(w.readframes(w.getnframes()), '<i2') / 32768.0


BANK = {}
for p in sorted(glob.glob(os.path.join(RAW, '*.wav'))):
    inst, num = os.path.basename(p)[:-4].split('_')
    BANK.setdefault(inst, []).append((int(num), load(p)))


def band(x, lo, hi):
    n = len(x) + 4096
    f = np.fft.rfftfreq(n, 1 / R)
    g = 1 / np.sqrt(1 + (lo / np.maximum(f, 1)) ** 4) / np.sqrt(1 + (f / hi) ** 4)
    return np.fft.irfft(np.fft.rfft(x, n) * g, n)[:len(x)]


def note(inst, midi, sec=0.3):  # 가장 가까운 음의 녹음을 정확한 높이로 옮기고, 여운을 sec초로 줄인다
    num, x = min(BANK[inst], key=lambda s: abs(s[0] / 100 - midi))
    y = np.interp(np.arange(0, len(x) - 1, 2 ** ((midi - num / 100) / 12)), np.arange(len(x)), x)
    return y * np.exp(-np.arange(len(y)) / R / sec)


def drum(inst, i=0, sec=0.15, ratio=1.0):  # ratio가 작을수록 낮다
    x = BANK[inst][i % len(BANK[inst])][1]
    y = np.interp(np.arange(0, len(x) - 1, ratio), np.arange(len(x)), x)
    y = 0.6 * y + 0.8 * band(y, 220, 3000)  # 휴대폰 스피커에서도 들리게 중음을 더한다
    return y / abs(y).max() * np.exp(-np.arange(len(y)) / R / sec)


def mix(parts, dur):  # parts: (시작 초, 크기, 소리)
    out = np.zeros(int(dur * R))
    for at, g, x in parts:
        i = int(at * R)
        n = min(len(x), len(out) - i)
        out[i:i + n] += g * x[:n]
    n = int(min(0.12, dur / 3) * R)
    out[-n:] *= np.linspace(1, 0, n) ** 2
    return out


def run(inst, notes, gap, sec, at=0, g=1.0, grow=0.0):  # 음을 차례로 이어 낸다. grow: 뒤로 갈수록 커지는 정도
    m = max(len(notes) - 1, 1)
    return [(at + i * gap, g * (1 - grow + grow * i / m), note(inst, p, sec)) for i, p in enumerate(notes)]


def loop(x, steps, n):  # 되풀이할 때 끊기지 않게 끝에 남은 여운을 앞으로 넘긴다
    out = np.zeros(n)
    for i, g in enumerate(steps):
        out[(int(i * n / len(steps)) + np.arange(len(x))) % n] += g * x
    return out


def strings():  # 가. 하프와 류트: 로비 곡의 하프, 전투 곡의 류트
    s = {}
    for i, p in enumerate((74, 69, 76)):
        s['node%d' % (i + 1)] = mix([(0, 1, note('lute', p, 0.12))], 0.3)
    s['dash'] = mix(run('harp', (69, 74, 76), 0.03, 0.1), 0.28)
    for i, (a, b) in enumerate(((50, 57), (52, 57), (50, 62))):
        s['hit%d' % (i + 1)] = mix([(0, 0.9, note('lute', a, 0.2)), (0, 0.7, note('lute', b, 0.2)), (0, 0.8, drum('frame', i, 0.09))], 0.45)
    s['crit'] = mix(run('harp', (50, 57, 62, 69, 74), 0.012, 0.4) + [(0, 1, drum('framelow', 0, 0.16))], 0.9)
    s['kill'] = mix(run('lute', (69, 62, 57), 0.055, 0.3) + [(0.11, 0.7, drum('frame', 1, 0.12))], 0.7)
    s['bossKill'] = mix(run('harp', (38, 50, 57, 62, 69, 74, 81), 0.05, 1.0) + [(0, 1.1, drum('bass', 0, 0.5)), (0.3, 0.7, drum('framelow', 1, 0.3))], 2.4)
    s['cutin'] = mix(run('harp', (57, 60, 62, 64, 67, 69, 72, 74, 76), 0.032, 0.35, grow=0.6), 0.9)
    s['skillHit'] = mix(run('harp', (45, 50, 57, 62, 69), 0.01, 0.55) + [(0, 1.1, drum('framelow', 1, 0.22)), (0, 0.6, note('lute', 50, 0.4))], 1.1)
    s['ready'] = mix(run('harp', (81, 86), 0.11, 0.6), 1.0)
    s['buff'] = mix(run('harp', (62, 69, 74, 76), 0.07, 0.5), 1.0)
    s['feverStart'] = mix(run('harp', (50, 52, 55, 57, 60, 62, 64, 67, 69, 72, 74, 76, 79, 81), 0.035, 0.6, grow=0.5) + [(0.46, 1, drum('framelow', 0, 0.3)), (0.46, 0.8, note('harp', 62, 0.9))], 1.6)
    s['feverEnd'] = mix(run('harp', (81, 76, 74, 69, 64, 62), 0.07, 0.5), 1.1)
    s['hurt'] = mix([(0, 1, note('lute', 38, 0.22)), (0, 0.8, note('lute', 45, 0.18)), (0, 1, drum('framelow', 0, 0.12))], 0.5)
    s['rope'] = loop(note('lute', 69, 0.03), (1, 0.55, 0.75, 0.55, 1, 0.55, 0.75, 0.55), R)
    s['gimmickWarn'] = mix([(t, g, note('lute', p, 0.35)) for t, g, p in ((0, 1, 50), (0, 0.7, 57), (0.2, 0.8, 50), (0.4, 1, 52), (0.4, 0.8, 57))] + [(0, 0.7, drum('framelow', 0, 0.2)), (0.4, 0.8, drum('framelow', 1, 0.25))], 1.1)
    s['assault'] = mix(run('lute', (50, 57, 62, 69, 74), 0.045, 0.2, grow=0.5) + [(0.18, 0.8, drum('frame', 0, 0.15))], 0.6)
    s['defeat'] = mix(run('harp', (69, 67, 64, 62, 57, 50), 0.22, 0.9), 2.4)
    s['block'] = mix([(0, 1, note('lute', 74, 0.22)), (0, 0.9, note('lute', 81, 0.2)), (0, 0.7, drum('wood', 1, 0.07))], 0.5)
    s['groggy'] = mix(run('harp', (76, 74, 69, 67, 64, 62), 0.05, 0.4) + [(0.28, 0.9, drum('framelow', 1, 0.25))], 1.1)
    s['clear'] = mix(run('harp', (62, 69, 74, 76, 81), 0.12, 1.0) + run('harp', (50, 57, 62, 69, 74, 81), 0.015, 1.3, 0.72, 0.9), 2.8)
    s['click'] = mix([(0, 1, note('harp', 74, 0.12))], 0.3)
    s['summonGather'] = mix(run('harp', (62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 86, 88), 0.09, 0.25, grow=0.7), 1.15)
    s['summonReveal1'] = mix(run('harp', (62, 69, 74, 81), 0.03, 0.8), 1.3)
    return s


def drums():  # 나. 손북과 마림바: 박자를 맞추는 소리라 음악의 음과 부딪히지 않는다
    s = {}
    for i, p in enumerate((74, 69, 76)):
        s['node%d' % (i + 1)] = mix([(0, 1, note('mar', p, 0.09))], 0.25)
    s['dash'] = mix([(0, 0.6, drum('wood', 0, 0.04)), (0.05, 1, drum('wood', 0, 0.04, 1.12))], 0.2)
    for i in range(3):
        s['hit%d' % (i + 1)] = mix([(0, 1, drum(('darb', 'framelow', 'darb')[i], i, 0.14, (1, 1.1, 0.94)[i])), (0, 0.35, note('mar', (62, 57, 62)[i], 0.15))], 0.4)
    s['crit'] = mix([(0, 1, drum('framelow', 0, 0.2)), (0, 0.8, drum('darb', 1, 0.2, 0.85))] + run('mar', (62, 69, 74), 0.01, 0.3, g=0.5), 0.7)
    s['kill'] = mix([(0, 0.8, drum('darb', 0, 0.12, 1.15)), (0.09, 1, drum('framelow', 1, 0.2, 0.9))] + run('mar', (69, 62), 0.09, 0.25, g=0.4), 0.6)
    s['bossKill'] = mix([(t, g, drum('framelow', i, 0.25)) for i, (t, g) in enumerate(((0, 0.6), (0.12, 0.7), (0.24, 0.85)))] + [(0.4, 1.2, drum('bass', 0, 0.6)), (0.4, 0.9, drum('frameopen', 0, 0.5))] + run('mar', (50, 57, 62, 69), 0.02, 0.8, 0.4, 0.5), 2.0)
    s['cutin'] = mix([(i * 0.055, 0.35 + 0.08 * i, drum('darb', i, 0.08, 0.9 + 0.03 * i)) for i in range(7)] + [(0.4, 1, drum('framelow', 0, 0.2))], 0.8)
    s['skillHit'] = mix([(0, 1.1, drum('bass', 0, 0.35)), (0, 1, drum('framelow', 0, 0.3)), (0.02, 0.6, drum('darb', 0, 0.2, 0.8))] + run('mar', (50, 62), 0.01, 0.5, g=0.5), 0.9)
    s['ready'] = mix(run('mar', (81, 86), 0.11, 0.35), 0.8)
    s['buff'] = mix(run('mar', (62, 69, 74, 76), 0.07, 0.35), 0.8)
    s['feverStart'] = mix([(i * 0.05, 0.3 + 0.07 * i, drum('darb', i, 0.08, 0.85 + 0.03 * i)) for i in range(10)] + [(0.52, 1.1, drum('bass', 0, 0.4)), (0.52, 0.9, drum('framelow', 0, 0.3))] + run('mar', (62, 69, 74, 81), 0.015, 0.6, 0.52, 0.5), 1.4)
    s['feverEnd'] = mix(run('mar', (81, 76, 74, 69, 64, 62), 0.07, 0.3), 0.9)
    s['hurt'] = mix([(0, 1, drum('framelow', 0, 0.14, 0.75)), (0, 0.6, drum('bass', 0, 0.12))], 0.45)
    s['rope'] = loop(drum('wood', 0, 0.03), (1, 0.45, 0.7, 0.45, 1, 0.45, 0.7, 0.45), R)
    s['gimmickWarn'] = mix([(0, 1, drum('framelow', 0, 0.22, 0.85)), (0.2, 0.7, drum('framelow', 1, 0.15, 0.85)), (0.4, 1.1, drum('bass', 0, 0.4)), (0.4, 0.8, drum('framelow', 0, 0.3, 0.85))], 1.1)
    s['assault'] = mix([(i * 0.05, 0.5 + 0.12 * i, drum('darb', i, 0.1, 0.9 + 0.06 * i)) for i in range(5)], 0.5)
    s['defeat'] = mix(run('mar', (69, 67, 64, 62, 57, 50), 0.22, 0.6) + [(1.1, 0.7, drum('bass', 0, 0.6))], 2.2)
    s['block'] = mix([(0, 1, drum('wood', 1, 0.08)), (0, 0.8, drum('wood', 2, 0.08, 0.8)), (0, 0.5, note('mar', 74, 0.2))], 0.4)
    s['groggy'] = mix(run('mar', (76, 74, 69, 67, 64, 62), 0.05, 0.25, g=0.6) + [(0.28, 1, drum('frameopen', 0, 0.35))], 0.9)
    s['clear'] = mix(run('mar', (62, 69, 74, 76, 81), 0.12, 0.6, g=0.7) + run('mar', (62, 69, 74, 81), 0.015, 0.9, 0.72, 0.6) + [(0.72, 0.9, drum('bass', 0, 0.6)), (0.36, 0.5, drum('darb', 0, 0.15)), (0.6, 0.6, drum('darb', 1, 0.15))], 2.2)
    s['click'] = mix([(0, 1, drum('wood', 0, 0.04))], 0.15)
    s['summonGather'] = mix(run('mar', (62, 69) * 11, 0.048, 0.12, grow=0.75), 1.15)
    s['summonReveal1'] = mix(run('mar', (62, 69, 74, 81), 0.04, 0.6), 1.1)
    return s


def winds():  # 다. 피리와 종: 전투 곡의 피리, 맑은 손종. 맞는 순간에는 부드러운 북을 조금 섞는다
    s = {}
    for i, p in enumerate((74, 69, 76)):
        s['node%d' % (i + 1)] = mix([(0, 1, note('chime', p, 0.13))], 0.32)
    s['dash'] = mix([(0, 0.7, note('rec', 74, 0.05)), (0.05, 1, note('rec', 76, 0.06))], 0.2)
    for i, p in enumerate((62, 64, 62)):
        s['hit%d' % (i + 1)] = mix([(0, 0.8, note('chime', p, 0.22)), (0, 0.4, note('chime', p + (7, 5, 12)[i], 0.15)), (0, 0.8, drum('frame', i, 0.1, 0.9))], 0.45)
    s['crit'] = mix(run('chime', (62, 69, 74, 81), 0.008, 0.45, g=0.7) + [(0, 1, drum('framelow', 0, 0.16))], 0.9)
    s['kill'] = mix([(0, 0.8, note('sop', 81, 0.12)), (0.08, 0.9, note('sop', 86, 0.2)), (0, 0.8, drum('frame', 1, 0.12, 0.9))], 0.5)
    s['bossKill'] = mix(run('chime', (62, 69, 74, 81, 86), 0.07, 1.1, g=0.8) + [(0, 1.1, drum('bass', 0, 0.5)), (0.35, 0.6, note('recs', 74, 0.8)), (0.35, 0.5, note('recs', 69, 0.8))], 2.2)
    s['cutin'] = mix(run('sop', (74, 76, 79, 81, 86), 0.05, 0.14, grow=0.5), 0.6)
    s['skillHit'] = mix(run('chime', (62, 69, 74), 0.01, 0.6, g=0.8) + [(0, 1.1, drum('framelow', 1, 0.22)), (0, 0.7, drum('bass', 0, 0.25))], 1.0)
    s['ready'] = mix(run('chime', (81, 86), 0.11, 0.6), 1.0)
    s['buff'] = mix(run('rec', (74, 76, 81), 0.09, 0.2) + [(0.18, 0.5, note('chime', 81, 0.5))], 0.9)
    s['feverStart'] = mix(run('sop', (74, 76, 79, 81, 84, 86, 88), 0.06, 0.15, g=0.8, grow=0.4) + run('chime', (62, 69, 74, 81), 0.01, 0.8, 0.44, 0.8) + [(0.44, 1, drum('framelow', 0, 0.3))], 1.4)
    s['feverEnd'] = mix(run('chime', (81, 76, 74, 69), 0.09, 0.5), 1.0)
    s['hurt'] = mix([(0, 1, drum('framelow', 0, 0.13, 0.85)), (0, 0.6, note('chime', 62, 0.12))], 0.45)
    s['rope'] = loop(note('chime', 74, 0.035), (1, 0.4, 0.65, 0.4, 1, 0.4, 0.65, 0.4), R)
    s['gimmickWarn'] = mix([(0, 1, note('recs', 69, 0.25)), (0.2, 0.8, note('recs', 69, 0.12)), (0.4, 1, note('recs', 64, 0.5)), (0, 0.8, drum('framelow', 0, 0.2)), (0.4, 0.9, drum('framelow', 1, 0.25))], 1.0)
    s['assault'] = mix(run('sop', (86, 81, 79, 76, 74), 0.045, 0.12) + [(0.18, 0.9, drum('frame', 0, 0.15))], 0.5)
    s['defeat'] = mix([(t, 1, note('recs', p, d)) for t, p, d in ((0, 69, 0.3), (0.35, 67, 0.3), (0.7, 64, 0.35), (1.15, 62, 0.9))], 2.4)
    s['block'] = mix([(0, 1, note('chime', 81, 0.3)), (0, 0.6, note('chime', 86, 0.25)), (0, 0.8, drum('wood', 1, 0.07))], 0.6)
    s['groggy'] = mix(run('rec', (76, 74, 69, 67, 64), 0.07, 0.12) + [(0.33, 0.9, drum('framelow', 1, 0.25)), (0.33, 0.6, note('chime', 62, 0.4))], 1.0)
    s['clear'] = mix([(t, 0.9, note('sop', p, d)) for t, p, d in ((0, 74, 0.2), (0.14, 81, 0.2), (0.28, 86, 0.2), (0.42, 88, 0.3))] + run('chime', (62, 69, 74, 81, 86), 0.02, 1.2, 0.72, 0.8), 2.4)
    s['click'] = mix([(0, 1, note('chime', 81, 0.07))], 0.22)
    s['summonGather'] = mix([(0, 0.6, BANK['windchime'][0][1][:int(1.15 * R)] * np.linspace(0.1, 1, int(1.15 * R)))] + run('chime', (74, 76, 79, 81, 86, 88), 0.18, 0.4, g=0.5, grow=0.6), 1.15)
    s['summonReveal1'] = mix(run('chime', (74, 81, 86), 0.06, 0.7), 1.3)
    return s


def ready():  # 동료 게이지 완충 새 후보 (2026-12-31 사용자 요청). 사용자가 ready4를 골랐다
    return {
        'ready1': mix(run('vib', (74, 81, 86), 0.012, 0.5), 1.2),
        'ready2': mix(run('vib', (74, 81, 86), 0.085, 0.4), 1.1),
        'ready3': mix(run('harp', (69, 72, 74, 76, 79, 81), 0.028, 0.18, g=0.6, grow=0.4) + [(0.17, 1, note('vib', 86, 0.5)), (0.17, 0.5, note('vib', 81, 0.5))], 1.2),
        'ready4': mix(run('harp', (62, 69, 74, 81), 0.014, 0.55), 1.1),
        'ready5': mix(run('glock', (86, 93), 0.07, 0.4) + [(0, 0.6, note('vib', 74, 0.4))], 1.0),
        'ready6': mix([(0, 0.8, note('rec', 81, 0.07)), (0.1, 1, note('recs', 86, 0.18)), (0.1, 0.5, note('harp', 74, 0.4)), (0.1, 0.4, note('harp', 69, 0.4))], 0.8)
    }


def finish(key, x):  # 귀에 날카로운 높은 소리를 깎고 크기를 맞춘다
    ring = key == 'rope'
    x = band(np.concatenate([x, x, x]), 70, 5500)[len(x):2 * len(x)] if ring else band(x, 70, 5500)
    if not ring:
        n = int(0.002 * R)
        x[:n] *= np.linspace(0, 1, n)  # 시작에서 "틱" 하는 잡음 방지
    ear = band(x, 250, 6000)  # 휴대폰 스피커에서 들리는 범위로 크기를 잰다
    w = int(0.1 * R)
    c = np.cumsum(np.concatenate([[0], ear ** 2, np.zeros(w)]))
    x = x * 10 ** (LEVEL['ready' if key.startswith('ready') else key.rstrip('123') if key[:4] in ('node', 'hit1', 'hit2', 'hit3') else key] / 20) / np.sqrt((c[w:] - c[:-w]).max() / w)
    peak = abs(x).max()
    if peak > 0.98:  # 넘치는 꼭대기만 부드럽게 누른다
        x = np.tanh(x / 0.98) * 0.98
        peak = abs(x).max()
    n = int(len(x) * OUT_RATE / R)
    x = np.interp(np.arange(n) * R / OUT_RATE, np.arange(len(x)), x)
    if not ring:
        x[-1] = 0
    return peak, base64.b64encode(np.round(x / abs(x).max() * 32767).astype('<i2').tobytes()).decode()


if __name__ == '__main__':
    out = []
    for build in (strings, drums, winds):
        rows = []
        for k, x in build().items():
            peak, text = finish(k, x)
            rows.append("%s:{v:%.3f,d:'%s'}" % (k, peak, text))
        out.append('{' + ',\n'.join(rows) + '}')
    with open(OUT, 'w', encoding='utf-8', newline='\n') as f:
        f.write('// sound_inst_bake.py가 만든 파일이다. 직접 고치지 않는다 (v: 최대 크기, d: 16비트 모노, 초당 %d)\nwindow.INST=[' % OUT_RATE + ',\n'.join(out) + '];\n')
    print('[SUCCESS] %s (%dKB)' % (OUT, os.path.getsize(OUT) // 1024))
