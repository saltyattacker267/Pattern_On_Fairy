// 밸런스 및 레이아웃 파라미터 (Data-Driven)
// [임시값] 표기 항목은 기획서에 수치가 정의되지 않아 검증용으로 둔 값이다.
(function (POF) {
  'use strict';

  POF.Balance = {
    // 논리 해상도(9:16) 및 3-Tier 레이아웃
    view: {
      width: 540,
      height: 960,
      // 2026-12-13 UI 개편 (사용자 시안 'UI 예시.png'): 상단·중단을 배경 구분 없이 한 화면으로 잇고,
      // 캐릭터 백뷰를 크게 그려 컨트롤 존 경계에서 잘리게 한다. 몬스터 정보(이름·HP·밧줄·콤보)는 헤더 아래로 압축.
      topRatio: 0.47,        // 몬스터 필드 (캐릭터 백뷰 윗선까지)
      midRatio: 0.18,        // 플레이어 필드 (캐릭터 백뷰, 컨트롤 존 위치는 0.65 유지)
      botRatio: 0.35,        // 컨트롤 존
      fieldTop: 120,         // 몬스터 필드 그리드 영역 상단 (위쪽은 진행 헤더 + 몬스터 정보)
      fieldBottom: 440,      // 몬스터 필드 그리드 영역 하단 (아래쪽은 캐릭터 백뷰)
      headSubY: 48,          // 헤더 아래 줄: 보스 경고(왼쪽), 경과 시간(오른쪽)
      infoNameY: 48,         // 몬스터 이름 (가운데)
      hpBarY: 65,            // 몬스터 HP 막대 위쪽 (체력 숫자는 막대 안에)
      hpBarH: 12,
      ropeY: 88,             // 밧줄 공격 타이머
      comboY: 103,           // 콤보 (밧줄 아래 가운데)
      swarmSpriteRatio: 0.8, // 무리 소형 몬스터 크기 = 필드 칸 크기 x 비율
      bossSpriteRatio: 3.0,  // 보스 페이즈 일러스트 크기 = 필드 칸 크기 x 비율 (3x3 칸)
      charTop: 447,          // 캐릭터 백뷰 이미지 위쪽 (아래는 컨트롤 존 경계에서 잘림)
      heroHeight: 245,       // [조정 대상] 주인공 백뷰 이미지 높이 (가로는 이미지 비율)
      heroX: 221,            // 주인공 중심 x. 백뷰가 완전 후면이 아니라서 가운데보다 왼쪽 (사용자 시안 의도)
      playerHpY: 604,        // 플레이어 HP 막대 위쪽 (캐릭터 발치에 겹침, 숫자는 막대 안에)
      playerHpH: 12,
      controlFrameInset: 4,  // 컨트롤 존 테두리 안쪽 여백 (잘린 캐릭터와 터치 패드 경계)
      gridSpacing: 100,      // 하단 드로잉 그리드 노드 간격
      nodeHitRadius: 36,     // 노드 터치 판정 반경
      partyPanelPad: 12,     // 컨트롤 존 좌우 동료 패널 바깥 여백 (화면 가장자리 쪽)
      partnerBackHeight: 245, // [조정 대상] 동료 백뷰 이미지 높이 (주인공과 같은 크기)
      partnerBackX: [78, 465], // [조정 중] 동료 백뷰 중심 x (1번 왼쪽 끝, 2번 오른쪽 끝, 화면 가장자리에서 일부 잘림. 2번은 몬스터를 보는 방향이 자연스럽게 439→465)
      // 슬롯별 백뷰 고개 방향: 화면 안쪽을 바라보게 왼쪽 슬롯은 오른쪽을 보는 _right, 오른쪽 슬롯은 _left (2026-12-13 사용자 결정)
      partnerBackFacing: ['right', 'left'],
      partyPanelW: 80        // [조정 중] 동료 패널 가로 폭 (2026-12-12 사용자 피드백: 110은 터치 패드가 비좁게 느껴져 축소)
    },

    // 아웃게임·전투 공통 UI
    ui: {
      resumeCountdownSec: 5  // 일시정지 후 진행을 누르면 이 시간 카운트다운 뒤 전투 재개 (2026-12-13 사용자 결정)
    },

    // 진행·해금 (2026-12-13 사용자 결정)
    // 해금 규칙: 1스테이지는 처음부터 열림, 나머지는 이전 스테이지를 클리어하면 열림.
    progress: {
      unlockAll: true        // [테스트] true면 모든 스테이지를 열어 둔다 (해금 규칙 미적용)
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
      critChance: 0,         // 기본 치명타 확률 (장비 부옵션 보너스는 전투 시작 때 더함, config/equipment.js)
      critMultiplier: 2.0,   // 치명타 시 기본 공격력 배율 (기획서 4.1, 추가 피해 버프는 배율 밖에서 더함)
      missRopeBurnSec: 0.5,  // [임시값] 오입력 시 밧줄 공격 타이머 감소 (2026-12-12 하트 1.0 차감에서 변경, 기획서 4.1 미갱신)
      staggerAddSec: 1.0,    // [조정 중] 피격 후 체력이 남으면 공격 타이머 잔여 시간 가산 (기획서 4.3은 0.5, 2026-12-10 플레이 피드백으로 1.0 시험)
      holdRepeatSec: 1.5,    // 홀딩 연타 주기 (기획서 4.1)
      // 요정 섬광 돌진 + 끝 노드 타격 폭발. 종료 후 모핑/이동/페이즈 전환/처치 반응
      // [조정 중] 기획서 4.3은 0.15초, 2026-12-10 플레이 피드백(연출 시간 부족)으로 0.30초, 2026-12-11 1.5배 0.45초 시험
      strikeSec: 0.45,
      strikeDashRatio: 0.45, // strikeSec 중 주인공이 끝 노드까지 날아가는 구간 비율 (나머지는 타격 폭발)
      strikeReturnSec: 0.18, // [조정 중, 2026-12-11 1.5배] 돌진 후 주인공 원위치 점멸 복귀 연출
      ropeWarnSec: 1.0,      // [임시값] 밧줄 공격 타이머 잔여 시간이 이 값 이하면 붉은 경고 (기획서 1.2)
      playerMaxHp: 5.0,      // [임시값] 기획서 미정의. 장비 최대 HP 보너스를 더한다 (기본 장비 3부위 +1.5)
      resultDelaySec: 1.5    // [임시값] 클리어/게임오버 후 재시작 대기
    },

    // 콤보 및 동료 에너지 (기획서 4.2)
    // 콤보: 타격(홀딩 연타 포함)마다 +1, keepSec 안에 다음 타격이 없거나 Miss면 0.
    //   타격 연출 중, 몬스터 등장 대기, 보스 연출, 기믹 예고 중에는 콤보 타이머 정지 (기획서 4.2 유예 + 3.5 공정성 규칙)
    // 에너지: 타격마다 편성 동료 전원 같은 점수 (energyBase + 콤보 보너스) x (1 + 장비 에너지 효율)
    //   게이지 최대치는 동료마다 다르다: 칸 수(partners.js gaugeCells) x cellPoints
    //   (2026-12-12 사용자 결정: 1타 = n점 x 버프, 동료마다 게이지 크기로 충전 속도 차별화)
    combo: {
      keepSec: 2.0,           // 콤보 유지 제한 (기획서 4.2)
      partySlots: 2,          // 편성 동료 슬롯 수 (기획서 4.4, 1번·2번 동료)
      cellPoints: 20,         // [임시값] 게이지 1칸 점수 (기본 타격 점수와 같게: 콤보 보너스·버프 없이 1타 = 1칸)
      defaultCells: 5,        // 동료 데이터에 칸 수가 지정되지 않았을 때 게이지 칸 수 (5칸 = 100, 기획서 4.2 기준)
      energyBase: 20,
      // 콤보 보너스: 콤보 수가 bonusFrom[i] 이상이면 bonusAdd[i] (0~4 +0 / 5~9 +1 / 10~14 +2 / 15 이상 +3 상한)
      bonusFrom: [0, 5, 10, 15],
      bonusAdd: [0, 1, 2, 3],
      energyEfficiency: 0     // 기본 에너지 획득 효율 (장비 부옵션 보너스는 전투 시작 때 더함)
    },

    // 동료 스킬 공통 (기획서 4.4). 동료별 스킬 수치는 partners.js
    skill: {
      cutinSec: 0.5,          // [조정 중] 액티브 컷인 시간 (전투 정지). 기획서 0.35초 x 약 1.5배 (2026-12-12 사용자 승인)
      dimAlpha: 0.4,          // 액티브 컷인 중 화면 어둡게
      missImmuneSec: 0.3,     // 스킬 효과 적용 후 오입력 페널티 무시 시간
      passiveBannerSec: 1.4,  // [임시값] 패시브 발동 서브 컷인 표시 시간 (상단 몬스터 필드 구석, 전투 정지·화면 가림 없음)
      flickMinPx: 40          // [임시값] 7번·9번 노드에서 위로 이만큼 밀어 올리면 플릭 (노드 판정 반경 바깥 기준)
    },

    // 열정·피버 (기획서 4.5)
    // 게임 모드별 규칙. 전투(StageCombat)는 setMode로 받은 모드 설정을 따른다 (기본 stage).
    // fever: 열정·피버 사용 여부. 2026-12-13 사용자 결정: 피버는 무한 모드 전용
    //   (스테이지 모드 보스전에서 발동하면 보스가 아무것도 못 하고 죽음). 무한 모드는 아직 미구현.
    modes: {
      stage:   { id: 'stage', fever: false },
      endless: { id: 'endless', fever: true }
    },

    fever: {
      passionMax: 100,        // 열정 최대치 (도달 시 스테이지당 1회 피버)
      passionPerDamage: 10,   // [임시값] 몬스터에게 준 피해 1.0당 열정 (1스테이지 총 HP 약 13.5 → 보스전 무렵 발동)
      passionEfficiency: 0,   // 열정 획득 효율 (무한 모드 전용. 장비 옵션에서는 제외, 2026-12-13 사용자 결정)
      introSec: 0.5,          // 1부 진입 연출 (전투 정지, 입력 잠금)
      tapSec: 5.0,            // [조정 중] 2부 탭 난타 시간 (기획 2.0초 → 2026-12-13 실기기 피드백 "손맛 부족"으로 5.0초)
      boltDamage: 0.5,        // 탭 1회 피해 (주인공·동료가 번갈아 1발, 2026-12-12 사용자 결정)
      healTaps: 5,            // 2부에서 이 횟수 이상 탭하면 종료 시 회복
      healAmount: 1.0,        // 회복량 (하트)
      boltSec: 0.16,          // 투사체 비행 시간 (연출)
      heroColor: '#FFD86B',   // 주인공 투사체·컷인 색
      heroCard: { cx: 0.44, top: 0.06, faceY: 0.18 } // 주인공 컷인 크롭 (assets.heroCutin 기준 비율)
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
      // 마도서 은폐 (5스테이지 오버로드 / 보이드 버그 예습): 3x3의 가로줄 또는 세로줄 하나를 통째로 가린다
      conceal: {
        pageInSec: 0.2,        // [임시값] 마도서 페이지(무리는 공허 안개)가 덮이는 연출 시간
        swarmPreviewSec: 0.75  // [임시값] 무리 은폐 전 가릴 줄을 보여주는 시간 (기획서 약 0.5초의 1.5배)
      },
      // 순간이동 (보스 데이터 teleport: true, 5스테이지 오버로드): 피격 이동을 미끄러짐 대신 사라짐 -> 나타남으로 표시
      teleport: {
        sec: 0.36              // [임시값] 사라졌다가 새 위치에 나타나기까지 (절반씩)
      },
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
      keyLabelStorageKey: 'pof.keyLabelMode', // 마지막에 쓴 키 표시 방식 저장 키 (localStorage)
      // 동료 스킬 (기획서 4.4): 슬롯별 플릭 시작 노드 (1번 동료 7번, 2번 동료 9번) 및 스킬 키 -> 동료 슬롯 (0: 1번, 1: 2번)
      // NumLock은 OS·브라우저에 따라 동작하지 않을 수 있어 숫자패드 / 병행, 텐키리스용 숫자열 1/2
      // 한 손 노드 + 다른 손 스킬 (2026-12-12 사용자 요청): 숫자패드 노드 + 숫자열 1/2, QWE/ASD/ZXC 노드 + 화살표 좌/우
      skillNodes: [7, 9],
      skillKeyMap: { NumLock: 0, NumpadDivide: 0, NumpadMultiply: 1, Digit1: 0, Digit2: 1, ArrowLeft: 0, ArrowRight: 1 }
    },

    // 스프라이트 경로 (파일이 없으면 임시 벡터 그림으로 대체되며, 파일을 넣으면 코드 수정 없이 교체된다)
    assets: {
      monsterPrefix: 'assets/monsters/monster_', // + 아이디 + .png
      bossPrefix: 'assets/bosses/boss_',         // + 스테이지번호 + _phase_ + 페이즈(1~3) + .png
      hero: 'assets/characters/fairy/fairy_battle_back.png', // 주인공 전투 백뷰 (기획서 1.3)
      heroCutin: 'assets/characters/fairy/fairy_base.png',   // 주인공 기본 일러스트 (피버 컷인 얼굴 크롭)
      partnerCutinPrefix: 'assets/characters/partners/cutin_', // + 동료 아이디 + .png (초상화·컷인은 얼굴 영역 크롭)
      partnerBackPrefix: 'assets/characters/partners/battle_back_', // + 동료 아이디 + _left/_right + .png (중단 필드 동료 백뷰, 이미지가 바라보는 방향)
      ext: '.png'
    },

    // 메뉴 UI 부품 이미지 (기획서 3.6). 불러온 부품만 적용되고, 없는 부품은 css/style.css의 기존 모양을 그대로 쓴다
    // slice: 9-slice로 자르는 모서리 크기 (원본 이미지 px) / width: 화면에 그리는 모서리 크기 (논리 해상도 px) / widthSmall: 작은 버튼·정보 패널용
    uiSkin: {
      prefix: 'assets/ui/ui_', // + 부품 이름 + .png
      ext: '.png',
      parts: {
        btn_primary:     { slice: 145, width: 18, widthSmall: 12 },
        btn_secondary:   { slice: 140, width: 18, widthSmall: 12 },
        btn_danger:      { slice: 160, width: 18, widthSmall: 12 },
        panel_base:      { slice: 185, width: 40, widthSmall: 28 },
        header_title:    { slice: 150, width: 16 },
        panel_resource:  { slice: 115, width: 12 },
        gauge_bar_frame: { slice: 125, width: 8 },
        gauge_bar_fill:  {},
        icon_stamina:    {},
        icon_gem:        {},
        btn_home:        {},
        btn_pause:       {},
        btn_lobby_menu:      { slice: 112, width: 18 },
        panel_stage_card:    { slice: 100, width: 20 },
        panel_party_slot:    { slice: 140, width: 20 },
        panel_codex_tile:    { slice: 122, width: 14 },
        panel_summon_banner: { slice: 118, width: 22 },
        panel_quest_row:     { slice: 62, width: 16 },
        panel_result:        { slice: 106, width: 26 }
      },
      stageSkyPrefix: 'assets/backgrounds/bg_stage_', // 스테이지 카드 안 그림: + 번호 + _sky.png
      summonBanner: ['roxana', 'kasumi', 'camilla', 'ada'] // 소환 배너에 세우는 동료 (컷인 일러스트)
    },

    // 전투 HUD 부품 이미지 (js/render/HudSkin.js, 경로는 uiSkin과 같은 prefix·ext)
    // slice: 원본에서 모서리로 자르는 폭(이미지 px), width: 화면에서의 모서리 폭(논리 px)
    hudSkin: {
      bakeScale: 3, // 구워 두는 그림의 해상도 배율 (고해상도 휴대폰에서도 또렷하게)
      parts: {
        header_battle:          { slice: 84, width: 9 },
        gauge_monster_hp_frame: { slice: 100, width: 7.5 },
        gauge_monster_hp_fill:  {},
        gauge_player_hp_frame:  { slice: 100, width: 7.5 },
        gauge_player_hp_fill:   {},
        panel_partner:          { slice: 114, width: 13 },
        gauge_energy_frame:     { slice: 118, width: 6.5 },
        gauge_energy_fill:      {},
        panel_combo:            { slice: 86, width: 7 }
      },
      header: { x: 44, y: 2, w: 492, h: 34, padX: 14, alpha: 0.85 }, // 진행 헤더 (왼쪽 위는 일시정지 버튼)
      hpFrameOut: 5,           // HP 막대보다 틀이 바깥으로 나가는 폭
      hpTrack: '#1B1F2B',      // HP·에너지 막대의 빈 부분
      combo: { w: 132, h: 27, dy: 4, alpha: 0.85 }, // 콤보 틀 (dy: 콤보 글자 중심에서 틀 중심까지)
      partnerFrameOut: 3,      // 동료 패널보다 틀이 바깥으로 나가는 폭
      partnerInset: 7,         // 틀에 가리는 안쪽 폭 (이름 띠를 이만큼 올린다)
      energy: { w: 6, gap: 7, padY: 4, frameOut: 4 } // 에너지 게이지 (gap: 패널과의 간격, 노드 쪽에 둔다)
    }
  };
})(window.POF = window.POF || {});
