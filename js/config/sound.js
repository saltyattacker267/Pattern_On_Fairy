// 효과음 설정 (기획서 1.1). 대부분 녹음(files)이고, 소환 결과만 audio/SoundSynth.js가 합성한다(layers). 모든 값은 [임시값]이며 듣고 조정한다.
// 듣기: tests/sound_preview.html
// - vol: 소리 크기 (0 ~ 1), gapMs: 같은 소리를 다시 낼 수 있는 최소 간격, prio: 동시 재생이 꽉 차도 가장 오래된 소리를 끊고 낸다
// - files: 녹음 이름 (assets/sounds/sound_data.js). 여러 개면 번갈아 낸다. 소리 자체는 sound_bake.py에서 고친다
// - layers: 겹쳐 쓰는 소리 층. at: 시작 (초), dur: 길이, amp: 층의 크기, attack: 커지는 시간, decay: 작아지는 빠르기 (작을수록 짧다)
//   - 음 (freq): to를 쓰면 freq에서 to로 미끄러진다. tone: 음색 이름 (tones), vibHz·vib: 떨림 빠르기·폭 (음높이 비율)
//   - 바람·마찰 (noise: true): from → to 높이로 옮겨 가는 거친 소리, q: 음높이가 또렷한 정도
// - 휴대폰 스피커는 200Hz 아래가 거의 들리지 않으므로, 묵직한 소리에도 200Hz 위의 층을 함께 넣는다.
(function (POF) {
  'use strict';

  POF.Sound = {
    volumeDefault: 0.5,   // 처음 효과음 음량 (0 ~ 1)
    volumeStep: 0.1,      // 설정 화면에서 한 번에 바뀌는 양
    maxVoices: 12,        // 동시에 나는 소리 수
    ropeFrom: 0.45,       // 밧줄 타는 소리: 공격 combat.ropeWarnSec초 전에 이 크기(vol의 비율)로 시작해 공격 직전 1이 된다
    ropeRise: 4,          // 공격 직전까지 높아지는 음 (반음 수)
    ropeFadeSec: 0.02,    // 밧줄이 멈추면 소리가 잦아드는 빠르기 (뚝 끊기면 잡음이 난다)
    // 누르면 버튼 소리를 내는 메뉴 요소
    clickSelector: 'button, .ui-stage-card, .ui-slot, .ui-tile, .ui-codex-art, .ui-equip-icon',

    // 배경 음악 (audio/MusicPlayer.js). 출처와 다듬은 방법은 assets/music/CREDITS.md
    music: {
      volumeDefault: 0.5,  // 처음 음악 음량 (0 ~ 1)
      fadeSec: 0.8,        // 곡이 바뀔 때 겹치는 시간
      feverRate: 1.25,     // 피버 때 빠르기. 음높이는 그대로 (2026-12-31 사용자 결정)
      feverInSec: 0.35,    // 빨라지는 데 걸리는 시간
      feverOutSec: 0.7,    // 원래 빠르기로 돌아오는 시간
      pauseVolume: 0.4,    // 일시정지 때 음량 비율
      pauseFadeSec: 0.6,
      // restart: 다시 나올 때 처음부터 (없으면 멈춘 자리부터 잇는다)
      tracks: {
        lobby: { src: 'assets/music/lobby.ogg' },
        battle: { src: 'assets/music/battle.ogg' },
        boss: { src: 'assets/music/boss.ogg', restart: true }
      },
      // 설정 화면에 적는 만든 사람 (로비 곡은 작곡가가 이름 표기를 부탁했다)
      credits: [
        '메인 화면: A New Town — The Cynic Project / cynicmusic.com / pixelsphere.org',
        "전투·보스: The Bard's Tale, Battle — RandomMind"
      ]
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
      // 메뉴
      click: { label: '버튼', vol: 0.4, gapMs: 40, files: ['click'] },
      summonGather: { label: '소환: 가루가 모임', vol: 0.4, gapMs: 200, files: ['summonGather'] },
      summonReveal1: { label: '소환 결과', vol: 0.58, gapMs: 200, prio: true, layers: [
        { freq: 587, dur: 1, amp: 0.7, attack: 0.002, decay: 0.28, tone: 'bell' },
        { at: 0.08, freq: 880, dur: 1, amp: 0.7, attack: 0.002, decay: 0.28, tone: 'bell' },
        { at: 0.16, freq: 1175, dur: 1, amp: 0.6, attack: 0.002, decay: 0.3, tone: 'glass' }
      ] },

      // 입력
      node: { label: '노드 잇기', vol: 0.3, gapMs: 0, files: ['node1', 'node2', 'node3'] },

      // 공격
      dash: { label: '돌진', vol: 0.3, gapMs: 60, files: ['dash'] },
      hit: { label: '타격', vol: 0.8, gapMs: 50, prio: true, files: ['hit1', 'hit2', 'hit3'] },
      crit: { label: '치명타', vol: 0.98, gapMs: 50, prio: true, files: ['crit'] },
      kill: { label: '처치', vol: 0.8, gapMs: 90, prio: true, files: ['kill'] },
      bossKill: { label: '보스 처치', vol: 0.95, gapMs: 300, prio: true, files: ['bossKill'] },
      cutin: { label: '동료 스킬 컷인', vol: 0.75, gapMs: 150, prio: true, files: ['cutin'] },
      skillHit: { label: '동료 스킬 적중', vol: 0.95, gapMs: 100, prio: true, files: ['skillHit'] },
      ready: { label: '동료 게이지 완충', vol: 0.6, gapMs: 200, prio: true, files: ['ready'] },
      buff: { label: '동료 스킬 강화', vol: 0.65, gapMs: 100, prio: true, files: ['buff'] },
      feverStart: { label: '피버 시작', vol: 0.85, gapMs: 300, prio: true, files: ['feverStart'] },
      feverEnd: { label: '피버 종료', vol: 0.65, gapMs: 300, prio: true, files: ['feverEnd'] },

      // 위험
      hurt: { label: '피격', vol: 0.85, gapMs: 100, prio: true, files: ['hurt'] },
      rope: { label: '밧줄 타는 소리 (이어짐)', vol: 0.45, gapMs: 80, files: ['rope'] },
      bossSiren: { label: '보스 등장', vol: 0.75, gapMs: 500, prio: true, files: ['bossSiren'] },
      gimmickWarn: { label: '기믹 예고', vol: 0.75, gapMs: 200, prio: true, files: ['gimmickWarn'] },
      assault: { label: '측면 강습', vol: 0.7, gapMs: 200, prio: true, files: ['assault'] },
      defeat: { label: '패배', vol: 0.75, gapMs: 500, prio: true, files: ['defeat'] },

      // 성공
      block: { label: '방어 성공', vol: 0.88, gapMs: 80, prio: true, files: ['block'] },
      groggy: { label: '그로기 시작', vol: 0.75, gapMs: 300, prio: true, files: ['groggy'] },
      clear: { label: '스테이지 클리어', vol: 0.95, gapMs: 500, prio: true, files: ['clear'] }
    }
  };
})(window.POF = window.POF || {});
