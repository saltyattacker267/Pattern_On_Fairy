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
      missRopeBurnSec: 0.5,  // [임시값] 오입력 시 밧줄 공격 타이머 감소 (2026-12-12 하트 1.0 차감에서 변경, 기획서 4.1 미갱신)
      staggerAddSec: 1.0,    // [조정 중] 피격 후 체력이 남으면 공격 타이머 잔여 시간 가산 (기획서 4.3은 0.5, 2026-12-10 플레이 피드백으로 1.0 시험)
      holdRepeatSec: 1.5,    // 홀딩 연타 주기 (기획서 4.1)
      // 요정 섬광 돌진 + 끝 노드 타격 폭발. 종료 후 모핑/이동/페이즈 전환/처치 반응
      // [조정 중] 기획서 4.3은 0.15초, 2026-12-10 플레이 피드백(연출 시간 부족)으로 0.30초, 2026-12-11 1.5배 0.45초 시험
      strikeSec: 0.45,
      strikeDashRatio: 0.45, // strikeSec 중 주인공이 끝 노드까지 날아가는 구간 비율 (나머지는 타격 폭발)
      strikeReturnSec: 0.18, // [조정 중, 2026-12-11 1.5배] 돌진 후 주인공 원위치 점멸 복귀 연출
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
      openingNormal: 3,      // [임시값] 첫 N웨이브는 일반 몬스터 고정 (waveMix.normal에서 차감, 나머지만 무작위 섞기)
      spawnDelaySec: 0.45,   // [임시값] 처치 후 다음 몬스터 등장까지 대기 (2026-12-11 1.5배)
      moveSec: 0.15,         // 보스 위치 이동(미끄러짐) 트랜지션 (기획서 4.3은 0.10, 2026-12-11 1.5배 시험)
      // 무리 대형 이동 연출 (기획서 4.3 Formation Shift) [조정 대상] 시간 값은 2026-12-11 1.5배 적용
      formation: {
        shiftSec: 0.42,      // 몬스터 1마리의 포물선 이동 시간
        staggerSec: 0.075,   // 몬스터별 출발 시점 어긋남 간격
        jumpHeight: 0.45,    // 포물선 높이 (칸 크기 비율)
        hopSec: 0.33,        // 같은 대형 재추첨 시 제자리 점프 / 남는 몬스터 움찔 시간
        hopHeight: 0.18,     // 제자리 점프 높이 (칸 크기 비율)
        shakeSec: 0.225,     // 피격 흔들림 시간
        shakePx: 5,          // 피격 흔들림 폭
        dissolveSec: 0.525,  // 처치 시 공허 입자 흩어짐 시간 (spawnDelaySec 안에서 재생)
        // 강습 기믹 예습 대형 변환: 일반 대형 변화보다 빠르게 이동 + 잔상 (2026-12-12 사용자 요청)
        gimmickSpeed: 4.0,      // 이동 속도 배율 (4배속, 2배속은 부족 피드백)
        ghostIntervalSec: 0.016, // [임시값] 이동 중 잔상을 찍는 간격 (약 1프레임)
        ghostLifeSec: 0.25       // [임시값] 잔상이 사라지는 시간
      },
      // 무작위 무리 대형 프로필 (기획서 6.1). 몬스터 데이터의 formation 키로 참조한다.
      // shapes: 모양 종류별 추첨 가중치. 대형은 목록 순서대로 처음 맞는 종류에 속한다 (FormationGen).
      //   line 직선 / bend 이웃 칸으로만 꺾임 / jump 이웃이 아닌 칸 건너뛰기 포함
      //   목록에 없는 종류의 대형은 나오지 않는다.
      // stayProb: 피격 시 현재 대형 유지 확률 (Soft Pity, 인덱스: 연속 유지 횟수). 바뀔 때는 직전 대형 제외.
      formations: {
        normal: {
          size: 3,
          stayProb: [0.5, 0.25, 0],
          // 도약(jump)은 일반 등급에 어렵고 직관성이 떨어져 제외 (2026-12-12 사용자 피드백, 예: 1-2-7)
          shapes: [
            { shape: 'line', label: '직선 대형', weight: 0.60 }, // [임시값]
            { shape: 'bend', label: '꺾임 대형', weight: 0.40 }  // [임시값]
          ]
        },
        // 중갑: 네모나게 뭉치는 대형 위주
        armored: {
          size: 4,
          stayProb: [0.5, 0.25, 0],
          shapes: [
            { shape: 'square', label: '네모 대형', weight: 0.45 },    // [임시값] 2x2 블록
            { shape: 'orth', label: '붙은 블록 대형', weight: 0.40 }, // [임시값] 가로·세로로 맞붙음
            { shape: 'bend', label: '대각 섞임 대형', weight: 0.15 }  // [임시값] 대각 이웃 포함
          ]
        },
        // 암살 (속공형): 가운데를 관통하는 대각 베기 위주. 네모는 중갑 전용으로 제외
        assassin: {
          size: 4,
          stayProb: [0.5, 0.25, 0],
          exclude: ['square'],
          shapes: [
            { shape: 'diagSlash', label: '대각 베기 대형', weight: 0.60 }, // [임시값] 1-5-9 / 3-5-7 + 이웃 1칸
            { shape: 'orth', label: '붙은 블록 대형', weight: 0.15 },      // [임시값]
            { shape: 'bend', label: '대각 섞임 대형', weight: 0.25 }       // [임시값]
          ]
        },
        // 강습: 지그재그 위주. 네모는 중갑 전용으로 제외
        // (보스 기믹 반전/회전 시 대형이 바뀌어야 하는 조건(기획서 6.4)은 보스 기믹 구현 시 스테이지별로 적용 예정)
        assault: {
          size: 5,
          stayProb: [0.5, 0.25, 0],
          exclude: ['square'],
          shapes: [
            { shape: 'zigzag', label: '계단 지그재그 대형', weight: 0.40 },     // [임시값]
            { shape: 'zigzagPart', label: 'S자 꺾임 대형', weight: 0.35 },     // [임시값] S·Z자 4칸 + 1칸
            { shape: 'bend', label: '꺾임 대형', weight: 0.25 }                // [임시값]
          ]
        }
      },
      // 폼 모핑 시 현재 폼 유지 확률 (기획서 4.3 Soft Pity). 키: 폼 개수, 인덱스: 연속 유지 횟수
      formStayProb: {
        2: [0.5, 0.25, 0],
        3: [1 / 3, 1 / 6, 0]
      }
    },

    // 보스 등장 및 페이즈 전환 연출 (기획서 3.5). 연출 중 타이머 정지 및 입력 잠금.
    // [조정 중] 2026-12-11 플레이 피드백(너무 빠름)으로 기획서 수치의 1.5배 시험 (기획서: 2.0 / 0.8 / 1.6 / 0.5)
    boss: {
      introSec: 3.0,         // 등장 연출 전체 길이
      introAlertSec: 1.2,    // ① 경보 구간 끝 (화면 Dim, 룬 문양 띠, WARNING 점멸, 미세 진동)
      introAppearSec: 2.4,   // ② 등장 구간 끝 (확대 상태에서 안착, 이름 카드 슬라이드 인). 이후 ③ 준비
      introCardInSec: 0.375, // ② 시작부터 이름 카드 슬라이드 인 시간
      introCardOutSec: 0.3,  // ③ 시작부터 이름 카드 퇴장 시간
      introShakePx: 4,       // [임시값] 경보 구간 미세 화면 진동 폭
      introZoom: 1.6,        // [임시값] 등장 시작 시 보스 확대 배율
      phaseShiftSec: 0.75,   // 페이즈 전환 연출 (섬광 + PHASE N)
      // 형태 변환 기믹 (기획서 6.3). 예고 중에는 몬스터 필드를 가리고 입력 잠금·타이머 정지, 예고가 끝나는 순간 궤적이 바뀐다.
      gimmickWarnSec: 1.2,   // [조정 중] 발동 예고 모션 (기획서 약 0.5초, 2026-12-12 플레이 피드백 "너무 짧음"으로 1.2초 시험)
      gimmickFlipSec: 0.2,   // [임시값] 좌우 반전 시 보스 이미지가 뒤집히는 연출 시간
      // 도약 이동 (보스 데이터 leap: true, 4스테이지 키메라): 피격 이동을 미끄러짐 대신 포물선 도약으로 표시
      leap: {
        sec: 0.3,              // [임시값] 도약 이동 시간 (미끄러짐 moveSec 대신)
        height: 0.8            // [임시값] 도약 높이 (필드 칸 크기 비율)
      },
      // 측면 강습 + 발톱 방어 (2스테이지 와이번 / 그리폰 예습, 2026-12-12 사용자 확정 A안)
      sideAssault: {
        exitSec: 0.5,          // [임시값] 보스 화면 밖 이탈
        enterSec: 0.5,         // [임시값] 보스 반대쪽 진입
        guardRingSec: 1.5,     // [임시값] 보스 발톱 방어 밧줄 (짧은 속공)
        swarmGuardRingSec: 2.0, // [임시값] 무리(강습 예습) 발톱 방어 밧줄
        blockFxSec: 0.4,       // [임시값] 방어 성공 연출
        guardHideSec: 0.1,     // [임시값] 방어 시작 시 보스 그림이 사라지는 시간 (방어 중에는 발톱만 표시)
        swarmGuardAlpha: 0.2   // [임시값] 방어 중 무리 몬스터 투명도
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
