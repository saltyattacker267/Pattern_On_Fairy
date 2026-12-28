// 효과음 설정 (기획서 1.1). 음원 파일 없이 audio/SoundSynth.js가 아래 값으로 합성한다. 모든 값은 [임시값]이며 듣고 조정한다.
// 듣기: tests/sound_preview.html
// - vol: 소리 크기 (0 ~ 1), gapMs: 같은 소리를 다시 낼 수 있는 최소 간격, prio: 동시 재생이 꽉 차도 가장 오래된 소리를 끊고 낸다
// - layers: 겹쳐 쓰는 소리 층. at: 시작 (초), dur: 길이, amp: 층의 크기, attack: 커지는 시간, decay: 작아지는 빠르기 (작을수록 짧다)
//   - 음 (freq): to를 쓰면 freq에서 to로 미끄러진다. tone: 음색 이름 (tones), vibHz·vib: 떨림 빠르기·폭 (음높이 비율)
//   - 바람·마찰 (noise: true): from → to 높이로 옮겨 가는 거친 소리, q: 음높이가 또렷한 정도
// - 휴대폰 스피커는 200Hz 아래가 거의 들리지 않으므로, 묵직한 소리에도 200Hz 위의 층을 함께 넣는다.
(function (POF) {
  'use strict';

  POF.Sound = {
    volumeDefault: 0.7,   // 처음 효과음 음량 (0 ~ 1)
    volumeStep: 0.1,      // 설정 화면에서 한 번에 바뀌는 양
    maxVoices: 12,        // 동시에 나는 소리 수
    ropeTicks: 4,         // 밧줄 경고 구간(combat.ropeWarnSec) 동안 경고음 횟수
    // 노드를 이을 때마다 올라가는 음 (첫 노드 기준 반음 수, 5음 음계라 어떻게 이어도 어울린다)
    nodeScale: [0, 2, 4, 7, 9, 12, 14, 16, 19, 21],
    feverScale: [0, 2, 4, 7, 9, 12, 14, 16, 19], // 피버 난타: 탭할수록 올라가고 끝에서는 마지막 두 음을 번갈아 낸다
    // 누르면 버튼 소리를 내는 메뉴 요소
    clickSelector: 'button, .ui-stage-card, .ui-slot, .ui-tile, .ui-codex-art, .ui-equip-icon',

    // 음색: [기본음 대비 높이, 크기] 목록. 높은 배음일수록 빨리 사라진다
    tones: {
      harp:  [[1, 1], [2, 0.5], [3, 0.22], [4, 0.1]],
      bell:  [[1, 1], [2, 0.55], [3.01, 0.3], [4.22, 0.18], [5.43, 0.08]],
      glass: [[1, 1], [2.76, 0.35], [5.4, 0.14]],
      soft:  [[1, 1], [2, 0.18]],
      horn:  [[1, 1], [2, 0.7], [3, 0.5], [4, 0.3], [5, 0.18]]
    },

    // label: 미리 듣기 페이지에 쓰는 이름
    sounds: {
      // 메뉴
      click: { label: '버튼', vol: 0.32, gapMs: 40, layers: [
        { freq: 1175, dur: 0.12, amp: 1, attack: 0.002, decay: 0.03, tone: 'glass' }
      ] },
      summonGather: { label: '소환: 가루가 모임', vol: 0.4, gapMs: 200, layers: [
        { noise: true, from: 700, to: 4200, q: 3, dur: 1.15, amp: 0.45, attack: 0.9, decay: 0.12 },
        { freq: 330, to: 660, dur: 1.15, amp: 0.5, attack: 0.9, decay: 0.15, tone: 'soft', vibHz: 7, vib: 0.01 }
      ] },
      summonReveal0: { label: '소환 결과: 일반', vol: 0.5, gapMs: 200, prio: true, layers: [
        { freq: 784, dur: 0.7, amp: 0.8, attack: 0.002, decay: 0.2, tone: 'bell' },
        { at: 0.07, freq: 1175, dur: 0.7, amp: 0.6, attack: 0.002, decay: 0.2, tone: 'glass' }
      ] },
      summonReveal1: { label: '소환 결과: 고급', vol: 0.58, gapMs: 200, prio: true, layers: [
        { freq: 587, dur: 1, amp: 0.7, attack: 0.002, decay: 0.28, tone: 'bell' },
        { at: 0.08, freq: 880, dur: 1, amp: 0.7, attack: 0.002, decay: 0.28, tone: 'bell' },
        { at: 0.16, freq: 1175, dur: 1, amp: 0.6, attack: 0.002, decay: 0.3, tone: 'glass' }
      ] },
      summonReveal2: { label: '소환 결과: 5성', vol: 0.68, gapMs: 200, prio: true, layers: [
        { noise: true, from: 5200, to: 900, q: 1.2, dur: 0.7, amp: 0.35, attack: 0.004, decay: 0.16 },
        { freq: 294, dur: 1.6, amp: 0.6, attack: 0.004, decay: 0.45, tone: 'horn' },
        { freq: 587, dur: 1.6, amp: 0.6, attack: 0.002, decay: 0.42, tone: 'bell' },
        { at: 0.1, freq: 740, dur: 1.5, amp: 0.6, attack: 0.002, decay: 0.42, tone: 'bell' },
        { at: 0.2, freq: 880, dur: 1.5, amp: 0.6, attack: 0.002, decay: 0.42, tone: 'bell' },
        { at: 0.32, freq: 1175, dur: 1.5, amp: 0.7, attack: 0.002, decay: 0.5, tone: 'glass' }
      ] },

      // 입력
      node: { label: '노드 잇기', vol: 0.4, gapMs: 0, layers: [
        { freq: 523, dur: 0.3, amp: 1, attack: 0.002, decay: 0.08, tone: 'harp' },
        { freq: 1569, dur: 0.16, amp: 0.2, attack: 0.001, decay: 0.03, tone: 'glass' }
      ] },
      miss: { label: '오입력', vol: 0.5, gapMs: 80, layers: [
        { freq: 311, to: 208, dur: 0.24, amp: 0.8, attack: 0.003, decay: 0.08, tone: 'horn' },
        { freq: 330, to: 220, dur: 0.24, amp: 0.5, attack: 0.003, decay: 0.08, tone: 'soft' }
      ] },

      // 공격
      dash: { label: '돌진', vol: 0.24, gapMs: 60, layers: [
        { noise: true, from: 900, to: 3600, q: 1.4, dur: 0.2, amp: 1, attack: 0.12, decay: 0.04 }
      ] },
      hit: { label: '타격', vol: 0.6, gapMs: 50, prio: true, layers: [
        { noise: true, from: 3800, to: 900, q: 0.9, dur: 0.16, amp: 0.8, attack: 0.001, decay: 0.03 },
        { freq: 420, to: 150, dur: 0.2, amp: 1, attack: 0.001, decay: 0.05, tone: 'soft' },
        { freq: 1397, dur: 0.22, amp: 0.22, attack: 0.001, decay: 0.06, tone: 'glass' }
      ] },
      crit: { label: '치명타', vol: 0.78, gapMs: 50, prio: true, layers: [
        { noise: true, from: 5600, to: 700, q: 0.8, dur: 0.32, amp: 0.9, attack: 0.001, decay: 0.06 },
        { freq: 520, to: 110, dur: 0.36, amp: 1, attack: 0.001, decay: 0.09, tone: 'soft' },
        { at: 0.015, freq: 1175, dur: 0.6, amp: 0.4, attack: 0.001, decay: 0.16, tone: 'bell' },
        { at: 0.05, freq: 1760, dur: 0.6, amp: 0.28, attack: 0.001, decay: 0.16, tone: 'glass' }
      ] },
      kill: { label: '처치', vol: 0.45, gapMs: 90, layers: [
        { noise: true, from: 2600, to: 500, q: 1.6, dur: 0.4, amp: 0.6, attack: 0.004, decay: 0.1 },
        { freq: 988, dur: 0.4, amp: 0.45, attack: 0.002, decay: 0.1, tone: 'glass' },
        { at: 0.06, freq: 1319, dur: 0.4, amp: 0.45, attack: 0.002, decay: 0.1, tone: 'glass' }
      ] },
      bossKill: { label: '보스 처치', vol: 0.8, gapMs: 300, prio: true, layers: [
        { noise: true, from: 2400, to: 220, q: 0.8, dur: 1.2, amp: 0.9, attack: 0.002, decay: 0.28 },
        { freq: 300, to: 70, dur: 0.9, amp: 1, attack: 0.002, decay: 0.24, tone: 'horn' },
        { at: 0.12, freq: 784, dur: 1.1, amp: 0.35, attack: 0.002, decay: 0.3, tone: 'bell' }
      ] },
      cutin: { label: '동료 스킬 컷인', vol: 0.55, gapMs: 150, prio: true, layers: [
        { noise: true, from: 600, to: 5000, q: 1.6, dur: 0.42, amp: 0.7, attack: 0.22, decay: 0.07 },
        { at: 0.04, freq: 440, dur: 0.5, amp: 0.4, attack: 0.002, decay: 0.14, tone: 'harp' },
        { at: 0.1, freq: 659, dur: 0.5, amp: 0.4, attack: 0.002, decay: 0.14, tone: 'harp' },
        { at: 0.16, freq: 988, dur: 0.5, amp: 0.4, attack: 0.002, decay: 0.14, tone: 'harp' }
      ] },
      skillHit: { label: '동료 스킬 적중', vol: 0.8, gapMs: 100, prio: true, layers: [
        { noise: true, from: 7000, to: 1200, q: 1, dur: 0.5, amp: 1, attack: 0.001, decay: 0.09 },
        { freq: 620, to: 130, dur: 0.45, amp: 0.9, attack: 0.001, decay: 0.11, tone: 'soft' },
        { freq: 2093, dur: 0.7, amp: 0.25, attack: 0.001, decay: 0.2, tone: 'glass' }
      ] },
      buff: { label: '동료 스킬 강화', vol: 0.6, gapMs: 100, prio: true, layers: [
        { freq: 392, to: 784, dur: 0.5, amp: 0.6, attack: 0.05, decay: 0.16, tone: 'soft' },
        { at: 0.08, freq: 587, dur: 0.6, amp: 0.5, attack: 0.002, decay: 0.18, tone: 'bell' },
        { at: 0.18, freq: 880, dur: 0.6, amp: 0.5, attack: 0.002, decay: 0.18, tone: 'bell' }
      ] },
      feverStart: { label: '피버 시작', vol: 0.75, gapMs: 300, prio: true, layers: [
        { noise: true, from: 500, to: 6000, q: 1.2, dur: 0.6, amp: 0.5, attack: 0.35, decay: 0.09 },
        { freq: 587, dur: 0.9, amp: 0.6, attack: 0.002, decay: 0.22, tone: 'bell' },
        { at: 0.1, freq: 740, dur: 0.9, amp: 0.6, attack: 0.002, decay: 0.22, tone: 'bell' },
        { at: 0.2, freq: 880, dur: 0.9, amp: 0.6, attack: 0.002, decay: 0.22, tone: 'bell' },
        { at: 0.3, freq: 1175, dur: 0.9, amp: 0.7, attack: 0.002, decay: 0.26, tone: 'bell' }
      ] },
      feverBolt: { label: '피버 난타', vol: 0.42, gapMs: 45, layers: [
        { noise: true, from: 4200, to: 1500, q: 1.2, dur: 0.1, amp: 0.4, attack: 0.001, decay: 0.02 },
        { freq: 587, dur: 0.2, amp: 1, attack: 0.001, decay: 0.05, tone: 'harp' }
      ] },
      feverEnd: { label: '피버 종료', vol: 0.5, gapMs: 300, prio: true, layers: [
        { freq: 880, dur: 0.6, amp: 0.6, attack: 0.002, decay: 0.16, tone: 'bell' },
        { at: 0.12, freq: 587, dur: 0.7, amp: 0.6, attack: 0.002, decay: 0.2, tone: 'bell' }
      ] },

      // 위험
      hurt: { label: '피격', vol: 0.75, gapMs: 100, prio: true, layers: [
        { noise: true, from: 1500, to: 300, q: 0.8, dur: 0.3, amp: 0.8, attack: 0.001, decay: 0.06 },
        { freq: 260, to: 105, dur: 0.34, amp: 1, attack: 0.001, decay: 0.09, tone: 'horn' }
      ] },
      rope: { label: '밧줄 경고 1회', vol: 0.34, gapMs: 80, layers: [
        { freq: 932, dur: 0.09, amp: 1, attack: 0.001, decay: 0.022, tone: 'soft' },
        { noise: true, from: 5000, to: 3500, q: 2, dur: 0.08, amp: 0.4, attack: 0.001, decay: 0.02 }
      ] },
      bossSiren: { label: '보스 등장', vol: 0.62, gapMs: 500, prio: true, layers: [
        { freq: 196, to: 294, dur: 0.62, amp: 0.8, attack: 0.18, decay: 0.2, tone: 'horn', vibHz: 5, vib: 0.012 },
        { at: 0.55, freq: 196, to: 294, dur: 0.75, amp: 0.9, attack: 0.18, decay: 0.24, tone: 'horn', vibHz: 5, vib: 0.012 },
        { noise: true, from: 300, to: 900, q: 1, dur: 1.2, amp: 0.3, attack: 0.5, decay: 0.3 }
      ] },
      gimmickWarn: { label: '기믹 예고', vol: 0.5, gapMs: 200, prio: true, layers: [
        { freq: 466, dur: 0.3, amp: 0.8, attack: 0.004, decay: 0.09, tone: 'bell' },
        { at: 0.16, freq: 466, dur: 0.4, amp: 0.8, attack: 0.004, decay: 0.12, tone: 'bell' },
        { at: 0.16, freq: 659, dur: 0.4, amp: 0.5, attack: 0.004, decay: 0.12, tone: 'bell' }
      ] },
      assault: { label: '측면 강습', vol: 0.55, gapMs: 200, prio: true, layers: [
        { noise: true, from: 3200, to: 500, q: 1.3, dur: 0.5, amp: 1, attack: 0.06, decay: 0.13 },
        { freq: 520, to: 230, dur: 0.45, amp: 0.4, attack: 0.03, decay: 0.13, tone: 'horn' }
      ] },
      defeat: { label: '패배', vol: 0.62, gapMs: 500, prio: true, layers: [
        { freq: 440, dur: 0.8, amp: 0.7, attack: 0.004, decay: 0.22, tone: 'harp' },
        { at: 0.22, freq: 349, dur: 0.8, amp: 0.7, attack: 0.004, decay: 0.22, tone: 'harp' },
        { at: 0.46, freq: 294, dur: 1.3, amp: 0.8, attack: 0.004, decay: 0.4, tone: 'harp' },
        { at: 0.46, freq: 220, dur: 1.3, amp: 0.4, attack: 0.02, decay: 0.4, tone: 'soft' }
      ] },

      // 성공
      block: { label: '방어 성공', vol: 0.65, gapMs: 80, prio: true, layers: [
        { noise: true, from: 6000, to: 2500, q: 1.4, dur: 0.12, amp: 0.6, attack: 0.001, decay: 0.02 },
        { freq: 698, dur: 0.6, amp: 0.9, attack: 0.001, decay: 0.15, tone: 'bell' },
        { freq: 1047, dur: 0.6, amp: 0.5, attack: 0.001, decay: 0.15, tone: 'glass' }
      ] },
      groggy: { label: '그로기 시작', vol: 0.6, gapMs: 300, prio: true, layers: [
        { noise: true, from: 1800, to: 350, q: 1, dur: 0.6, amp: 0.7, attack: 0.002, decay: 0.14 },
        { at: 0.1, freq: 880, to: 587, dur: 0.8, amp: 0.6, attack: 0.01, decay: 0.24, tone: 'soft', vibHz: 9, vib: 0.03 }
      ] },
      clear: { label: '스테이지 클리어', vol: 0.72, gapMs: 500, prio: true, layers: [
        { at: 0.2, freq: 523, dur: 1, amp: 0.6, attack: 0.002, decay: 0.26, tone: 'bell' },
        { at: 0.34, freq: 659, dur: 1, amp: 0.6, attack: 0.002, decay: 0.26, tone: 'bell' },
        { at: 0.48, freq: 784, dur: 1, amp: 0.6, attack: 0.002, decay: 0.26, tone: 'bell' },
        { at: 0.66, freq: 1047, dur: 1.4, amp: 0.8, attack: 0.002, decay: 0.42, tone: 'bell' },
        { at: 0.66, freq: 523, dur: 1.4, amp: 0.4, attack: 0.01, decay: 0.42, tone: 'horn' }
      ] }
    }
  };
})(window.POF = window.POF || {});
