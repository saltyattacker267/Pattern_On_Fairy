// 효과음 설정 (기획서 1.1). 배경 음악에 어울리는 악기 녹음(files)을 쓴다 (2026-12-31 사용자 결정). 모든 값은 [임시값]이며 듣고 조정한다.
// 듣기: tests/sound_preview.html
// - vol: 소리 크기 (0 ~ 1), gapMs: 같은 소리를 다시 낼 수 있는 최소 간격, prio: 동시 재생이 꽉 차도 가장 오래된 소리를 끊고 낸다
// - delaySec: 이만큼 늦게 낸다 (같은 순간에 나는 다른 소리와 겹치지 않게)
// - files: 녹음 이름 (assets/sounds/sound_data.js). 여러 개면 번갈아 낸다. 소리 자체는 sound_bake.py에서 고친다
// - layers: files 대신 audio/SoundSynth.js로 합성할 때 겹쳐 쓰는 소리 층 (지금은 쓰는 소리가 없다). at: 시작 (초), dur: 길이, amp: 층의 크기, attack: 커지는 시간, decay: 작아지는 빠르기 (작을수록 짧다)
//   - 음 (freq): to를 쓰면 freq에서 to로 미끄러진다. tone: 음색 이름 (tones), vibHz·vib: 떨림 빠르기·폭 (음높이 비율)
//   - 바람·마찰 (noise: true): from → to 높이로 옮겨 가는 거친 소리, q: 음높이가 또렷한 정도
// - 휴대폰 스피커는 200Hz 아래가 거의 들리지 않으므로, 묵직한 소리에도 200Hz 위의 층을 함께 넣는다.
(function (POF) {
  'use strict';

  POF.Sound = {
    volumeDefault: 0.5,   // 처음 효과음 음량 (0 ~ 1)
    mixGain: 0.8,         // 효과음 전체 크기 배율. 배경 음악보다 앞서지 않게 줄였다 (2026-12-31 사용자 요청). 설정 화면의 음량과 별개다
    // 안드로이드 앱에서 휴대폰 스피커로 들을 때만 켜는 효과음 보정 (2027-01-01 사용자 결정). 이어폰·블루투스·PC·배경 음악은 그대로다
    speaker: {
      lowHz: 400,         // 이 높이 아래를
      lowDb: -4,          // 이만큼 줄인다 (dB)
      gain: 1.7,          // 전체를 키우는 배율 [임시값]
      softFrom: 0.6,      // 이 크기를 넘으면 부드럽게 눌러
      ceiling: 0.95       // 이 크기를 넘지 않게 한다
    },
    volumeStep: 0.1,      // 설정 화면에서 한 번에 바뀌는 양
    maxVoices: 12,        // 동시에 나는 소리 수
    ropeFrom: 0.45,       // 밧줄 타는 소리: 공격 combat.ropeWarnSec초 전에 이 크기(vol의 비율)로 시작해 공격 직전 1이 된다
    ropeRise: 0,          // 공격 직전까지 높아지는 음 (반음 수). 음이 미끄러지면 배경 음악과 어긋나므로 크기만 커진다
    ropeFadeSec: 0.02,    // 밧줄이 멈추면 소리가 잦아드는 빠르기 (뚝 끊기면 잡음이 난다)
    // 누르면 버튼 소리를 내는 메뉴 요소
    clickSelector: 'button, .ui-stage-card, .ui-slot, .ui-tile, .ui-codex-art, .ui-equip-icon',

    // 배경 음악 (audio/MusicPlayer.js). 출처와 다듬은 방법은 assets/music/CREDITS.md
    music: {
      volumeDefault: 0.5,  // 처음 음악 음량 (0 ~ 1)
      fadeSec: 0.8,        // 곡이 바뀔 때 겹치는 시간
      feverRate: 1.5,      // 피버 때 빠르기. 음높이는 그대로 (2026-12-31 사용자 결정)
      feverInSec: 0.35,    // 빨라지는 데 걸리는 시간
      feverOutSec: 0.7,    // 원래 빠르기로 돌아오는 시간
      pauseVolume: 0.4,    // 일시정지 때 음량 비율
      pauseFadeSec: 0.6,
      // restart: 다시 나올 때 처음부터 (없으면 멈춘 자리부터 잇는다)
      tracks: {
        lobby: { src: 'assets/music/lobby.ogg' },
        battle: { src: 'assets/music/battle.ogg' },
        boss: { src: 'assets/music/boss.ogg', restart: true }
      }
    },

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
      // 소리 종류가 많으면 겹쳐서 불편하므로 꼭 필요한 순간에만 낸다 (2026-12-31 사용자 결정).
      // 돌진, 피버 시작·종료, 스킬 강화, 보스 등장에는 소리가 없다. 스킬 적중은 hit, 측면 강습은 gimmickWarn, 그로기는 bossKill을 함께 쓴다
      // 메뉴
      click: { label: '버튼', vol: 0.41, gapMs: 40, files: ['click'] },
      summonGather: { label: '소환: 가루가 모임', vol: 0.24, gapMs: 200, files: ['summonGather'] },
      summonReveal1: { label: '소환 결과', vol: 0.39, gapMs: 200, prio: true, files: ['summonReveal1'] },

      // 입력
      node: { label: '노드 잇기', vol: 0.22, gapMs: 0, files: ['node1', 'node2', 'node3'] },

      // 공격
      hit: { label: '타격, 스킬 적중', vol: 0.63, gapMs: 50, prio: true, files: ['hit1', 'hit2', 'hit3'] },
      crit: { label: '치명타', vol: 0.73, gapMs: 50, prio: true, files: ['crit'] },
      kill: { label: '처치', vol: 0.63, gapMs: 90, prio: true, files: ['kill'] },
      bossKill: { label: '보스 처치, 그로기', vol: 0.50, gapMs: 300, prio: true, files: ['bossKill'] },
      cutin: { label: '동료 스킬 컷인', vol: 0.91, gapMs: 150, prio: true, files: ['cutin'] },
      ready: { label: '동료 게이지 완충', vol: 0.36, gapMs: 200, delaySec: 0.35, prio: true, files: ['ready'] },

      // 위험
      hurt: { label: '피격', vol: 0.88, gapMs: 100, prio: true, files: ['hurt'] },
      rope: { label: '밧줄 타는 소리 (이어짐)', vol: 0.37, gapMs: 80, files: ['rope'] },
      gimmickWarn: { label: '기믹 예고, 측면 강습', vol: 0.87, gapMs: 200, prio: true, files: ['gimmickWarn'] },
      defeat: { label: '패배', vol: 0.29, gapMs: 500, delaySec: 0.5, prio: true, files: ['defeat'] },

      // 성공
      block: { label: '방어 성공', vol: 0.84, gapMs: 80, prio: true, files: ['block'] },
      clear: { label: '스테이지 클리어', vol: 0.75, gapMs: 500, delaySec: 0.9, prio: true, files: ['clear'] }
    }
  };
})(window.POF = window.POF || {});
