// 밸런스 및 레이아웃 파라미터 (Data-Driven)
// [임시값] 표기 항목은 기획서에 수치가 정의되지 않아 검증용으로 둔 값이다.
(function (POF) {
  'use strict';

  POF.Balance = {
    // 논리 해상도(9:16) 및 3-Tier 레이아웃
    view: {
      width: 540,
      height: 960,
      topRatio: 0.40,        // 몬스터 필드
      midRatio: 0.25,        // 플레이어 필드
      botRatio: 0.35,        // 컨트롤 존
      fieldTop: 64,          // 몬스터 필드 그리드 영역 상단 (위쪽은 진행 헤더)
      fieldBottom: 336,      // 몬스터 필드 그리드 영역 하단 (아래쪽은 HP 바 + 밧줄 공격 타이머)
      swarmSpriteRatio: 0.8, // 무리 소형 몬스터 크기 = 필드 칸 크기 x 비율
      bossSpriteRatio: 3.0,  // 보스 페이즈 일러스트 크기 = 필드 칸 크기 x 비율 (3x3 칸)
      heroHeight: 165,       // [조정 대상] 중단 플레이어 필드 주인공 백뷰 표시 높이 (가로는 이미지 비율)
      heroBottomGap: 46,     // 플레이어 필드 하단에서 주인공 발끝까지 간격 (아래쪽은 플레이어 HP)
      gridSpacing: 100,      // 하단 드로잉 그리드 노드 간격
      nodeHitRadius: 36      // 노드 터치 판정 반경
    },

    pattern: {
      closeMinNodes: 3       // 시작점 복귀(닫힘)를 허용하기 위한 최소 고유 노드 수
    },

    time: {
      normalScale: 1.0,      // 드로잉 중에도 1.0배속 유지 (기획서 4.1, 슬로우 없음)
      maxDeltaSec: 0.1       // 탭 전환 등으로 인한 큰 프레임 간격 제한
    },

    combat: {
      baseAttack: 0.5,       // 기본 공격력 (하트 반 쪽)
      missPenalty: 1.0,      // 오입력 시 플레이어 하트 감소량
      staggerAddSec: 1.0,    // [조정 중] 피격 후 체력이 남으면 공격 타이머 잔여 시간 가산 (기획서 4.3은 0.5, 2026-12-10 플레이 피드백으로 1.0 시험)
      holdRepeatSec: 1.5,    // 홀딩 연타 주기 (기획서 4.1)
      // 요정 섬광 돌진 + 끝 노드 타격 폭발. 종료 후 모핑/이동/페이즈 전환/처치 반응
      // [조정 중] 기획서 4.3은 0.15초, 2026-12-10 플레이 피드백(연출 시간 부족)으로 0.30초 시험
      strikeSec: 0.30,
      strikeDashRatio: 0.45, // strikeSec 중 주인공이 끝 노드까지 날아가는 구간 비율 (나머지는 타격 폭발)
      strikeReturnSec: 0.12, // 돌진 후 주인공 원위치 점멸 복귀 연출
      ropeWarnSec: 1.0,      // [임시값] 밧줄 공격 타이머 잔여 시간이 이 값 이하면 붉은 경고 (기획서 1.2)
      playerMaxHp: 5.0,      // [임시값] 기획서 미정의
      resultDelaySec: 1.5    // [임시값] 클리어/게임오버 후 재시작 대기
    },

    // 등급별 공격 링 타이머(최대 상한) 및 공격 피해량 (기획서 6.1)
    // attackDamage: [임시값] 스테이지 모드 미정의, 등급 구분 없이 1.0
    grades: {
      normal:   { label: '일반', ringSec: 3.0, attackDamage: 1.0 },
      armored:  { label: '중갑', ringSec: 3.0, attackDamage: 1.0 },
      assassin: { label: '암살', ringSec: 2.5, attackDamage: 1.0 },
      assault:  { label: '강습', ringSec: 3.0, attackDamage: 1.0 },
      boss:     { label: '보스', ringSec: 3.0, attackDamage: 1.0 }
    },

    stage: {
      // 1 ~ 9 웨이브 등급 비율 (순서는 스테이지 시작 시 무작위 섞기), 마지막 웨이브는 보스
      waveMix: { normal: 5, elite: 2, assault: 2 },
      spawnDelaySec: 0.3,    // [임시값] 처치 후 다음 몬스터 등장까지 대기
      moveSec: 0.10,         // 보스 위치 이동(미끄러짐) 트랜지션 (기획서 4.3)
      // 무리 대형 이동 연출 (기획서 4.3 Formation Shift) [조정 대상]
      formation: {
        shiftSec: 0.28,      // 몬스터 1마리의 포물선 이동 시간
        staggerSec: 0.05,    // 몬스터별 출발 시점 어긋남 간격
        jumpHeight: 0.45,    // 포물선 높이 (칸 크기 비율)
        hopSec: 0.22,        // 같은 대형 재추첨 시 제자리 점프 / 남는 몬스터 움찔 시간
        hopHeight: 0.18,     // 제자리 점프 높이 (칸 크기 비율)
        shakeSec: 0.15,      // 피격 흔들림 시간
        shakePx: 5,          // 피격 흔들림 폭
        dissolveSec: 0.35    // 처치 시 공허 입자 흩어짐 시간 (spawnDelaySec 안에서 재생)
      },
      // 폼 모핑 시 현재 폼 유지 확률 (기획서 4.3 Soft Pity). 키: 폼 개수, 인덱스: 연속 유지 횟수
      formStayProb: {
        2: [0.5, 0.25, 0],
        3: [1 / 3, 1 / 6, 0]
      }
    },

    input: {
      ghostTouchGuardMs: 80, // 릴리즈 직후 재터치(고스트 터치) 무시 시간
      keyMissLockMs: 300,    // [임시값] 키보드 오입력 직후 입력 무시 시간 (남은 키 연타로 인한 연속 Miss 방지)
      // 키보드 물리 키 -> 노드 번호 (노드 번호가 숫자패드 배치와 같으므로 숫자패드 숫자 = 노드 번호)
      keyMap: {
        Numpad7: 7, Numpad8: 8, Numpad9: 9,
        Numpad4: 4, Numpad5: 5, Numpad6: 6,
        Numpad1: 1, Numpad2: 2, Numpad3: 3,
        KeyQ: 7, KeyW: 8, KeyE: 9,
        KeyA: 4, KeyS: 5, KeyD: 6,
        KeyZ: 1, KeyX: 2, KeyC: 3
      },
      // 노드별 키 표시 (기획서 4.1). 인덱스 = 노드 번호 (0번 미사용)
      keyLabels: {
        digit:  ['', '1', '2', '3', '4', '5', '6', '7', '8', '9'],
        letter: ['', 'Z', 'X', 'C', 'A', 'S', 'D', 'Q', 'W', 'E']
      },
      keyLabelStorageKey: 'pof.keyLabelMode' // 마지막에 쓴 키 표시 방식 저장 키 (localStorage)
    },

    // 스프라이트 경로 (파일이 없으면 임시 벡터 그림으로 대체되며, 파일을 넣으면 코드 수정 없이 교체된다)
    assets: {
      monsterPrefix: 'assets/monsters/monster_', // + 아이디 + .png
      bossPrefix: 'assets/bosses/boss_',         // + 스테이지번호 + _phase_ + 페이즈(1~3) + .png
      hero: 'assets/characters/fairy/fairy_battle_back.png', // 주인공 전투 백뷰 (기획서 1.3)
      ext: '.png'
    }
  };
})(window.POF = window.POF || {});
