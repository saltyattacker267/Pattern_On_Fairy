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
      bossSpriteRatio: 2.0,  // 보스 일러스트 크기 = 필드 칸 크기 x 비율 (2x2 칸, 기획서 4.6)
      charTop: 439,          // 캐릭터 백뷰 이미지 위쪽 (아래는 컨트롤 존 경계에서 잘림)
      heroHeight: 280,       // [조정 대상] 주인공 백뷰 이미지 높이 (가로는 이미지 비율)
      heroX: 212,            // 주인공 중심 x. 백뷰가 완전 후면이 아니라서 가운데보다 왼쪽 (사용자 시안 의도)
      playerHpY: 604,        // 플레이어 HP 막대 위쪽 (캐릭터 발치에 겹침, 숫자는 막대 안에)
      playerHpH: 12,
      buffX: 90,             // 버프 아이콘 (칼, 방패): 첫 아이콘 중심 x. 체력 막대 왼쪽 위에 붙인다
      buffY: 573,            // 버프 아이콘 중심 y
      buffGap: 50,           // 버프 아이콘 사이 간격
      debuffX: 34,           // 적에게 걸린 디버프 아이콘 위치 (몬스터 체력 막대 왼쪽)
      debuffY: 87,
      gridSpacing: 100,      // 하단 드로잉 그리드 노드 간격
      nodeHitRadius: 36,     // 노드 터치 판정 반경
      partyPanelPad: 12,     // 컨트롤 존 좌우 동료 패널 바깥 여백 (화면 가장자리 쪽)
      partnerBackHeight: 262, // [조정 대상] 동료 백뷰 이미지 높이. 주인공 그림은 몸이 작게 그려져 있어 주인공 쪽 값이 더 크다 (2027-01-01 사용자 결정)
      partnerSlotScale: [1, 1.06], // [조정 중] 슬롯별 크기 보정: 오른쪽은 주인공과 떨어져 있어 같은 크기도 작아 보인다 (2026-12-28)
      partnerHeadY: 22,      // charTop에서 동료 머리 윗선까지 (모든 동료 공통)
      partnerBackX: [70, 468], // [조정 중] 동료 백뷰 중심 x (1번 왼쪽 끝, 2번 오른쪽 끝, 화면 가장자리에서 일부 잘림. 2번은 몬스터를 보는 방향이 자연스럽게 439→465)
      // 슬롯별 백뷰 고개 방향: 화면 안쪽을 바라보게 왼쪽 슬롯은 오른쪽을 보는 _right, 오른쪽 슬롯은 _left (2026-12-13 사용자 결정)
      partnerBackFacing: ['right', 'left'],
      partyPanelW: 80,       // [조정 중] 동료 패널 가로 폭 (2026-12-12 사용자 피드백: 110은 터치 패드가 비좁게 느껴져 축소)
      partyFace: { size: 22.5, y: 0.25 } // [조정 중] 패널 안 얼굴: 눈에서 턱까지 px (이전 평균 크기 유지), 얼굴 높이 (패널 비율). 가로는 가운데 (2026-12-29 사용자 요청)
    },

    // 아웃게임·전투 공통 UI
    ui: {
      countdownSec: 3,       // 스테이지 시작(한 번 더·재시도 포함)과 일시정지 후 재개 때 카운트다운 (2026-12-27 사용자 결정, 이전 5초·재개만)
      warmDelaySec: 0.3,     // [임시값] 편성 화면을 연 뒤 이만큼 지나면 전투 그림을 미리 준비한다 (main.js warmStep)
      loadWaitSec: 5         // [임시값] 카운트다운이 끝나도 몬스터 이미지를 덜 불러왔으면 이만큼까지 더 기다린다
    },

    // 진행·해금 (2026-12-13 사용자 결정)
    // 해금 규칙: 1스테이지는 처음부터 열림, 나머지는 이전 스테이지를 클리어하면 열림.
    progress: {
      unlockAll: true        // [테스트] true면 모든 스테이지를 열어 둔다 (해금 규칙 미적용). 배포 빌드에서는 반드시 false (docs/handoff_code.md 배포 전 확인)
    },

    pattern: {
      closeMinNodes: 3       // 시작점 복귀(닫힘)를 허용하기 위한 최소 고유 노드 수
    },

    time: {
      normalScale: 1.0,      // 드로잉 중에도 1.0배속 유지 (기획서 4.1, 슬로우 없음)
      maxDeltaSec: 0.1       // 탭 전환 등으로 인한 큰 프레임 간격 제한
    },

    combat: {
      baseAttack: 5,         // 기본 공격력 (피해·체력은 정수 단위, 2026-12-27 사용자 결정: 이전의 10배)
      critChance: 0,         // 기본 치명타 확률 (장비 부옵션 보너스는 전투 시작 때 더함, config/equipment.js)
      critMultiplier: 2.0,   // 치명타 시 기본 공격력 배율 (기획서 4.1, 추가 피해 버프는 배율 밖에서 더함)
      missRopeBurnSec: 0.5,  // [임시값] 오입력 시 밧줄 공격 타이머 감소 (2026-12-12 하트 1.0 차감에서 변경, 기획서 4.1 미갱신)
      patternGraceSec: 0.25, // [임시값] 그을 궤적이 바뀌거나 입력 잠금이 풀린 직후, 틀린 입력을 Miss로 치지 않는 시간 (2026-12-29 사용자 승인)
      blockTrace: { holdSec: 0.15, fadeSec: 0.2 }, // [임시값] 방어·그로기 타격으로 끝난 선을 그대로 보여 주는 시간, 그 뒤 흐려지는 시간 (연출만, 2027-01-01 사용자 결정)
      staggerAddSec: 1.0,    // [조정 중] 피격 후 체력이 남으면 공격 타이머 잔여 시간 가산 (기획서 4.3은 0.5, 2026-12-10 플레이 피드백으로 1.0 시험)
      holdRepeatSec: 1.5,    // 홀딩 연타 주기 (기획서 4.1)
      // 요정 섬광 돌진 + 끝 노드 타격 폭발. 종료 후 모핑/이동/페이즈 전환/처치 반응
      // [조정 중] 기획서 4.3은 0.15초, 2026-12-10 플레이 피드백(연출 시간 부족)으로 0.30초, 2026-12-11 1.5배 0.45초 시험
      strikeSec: 0.45,
      strikeDashRatio: 0.45, // strikeSec 중 주인공이 끝 노드까지 날아가는 구간 비율 (나머지는 타격 폭발)
      strikeReturnSec: 0.18, // [조정 중, 2026-12-11 1.5배] 돌진 후 주인공 원위치 점멸 복귀 연출
      ropeWarnSec: 1.0,      // [임시값] 밧줄 공격 타이머 잔여 시간이 이 값 이하면 붉은 경고 (기획서 1.2)
      playerMaxHp: 50,       // [임시값] 기획서 미정의. 장비 최대 HP 보너스를 더한다 (기본 장비 왕관·랜턴 +10)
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
      // 액티브 컷인 모양 (2026-12-29 사용자 요청: 스킬 이름을 크고 화려하게, 일러스트는 흐리게 배경으로) [임시값]
      cutin: {
        y: 205,               // 띠 위쪽 위치 (px). 캐릭터 머리(charTop 439) 위에 놓아 캐릭터를 가리지 않는다 (2026-12-30 사용자 요청, 이전 423)
        bandH: 230,           // 띠 높이 (px)
        artAlpha: 0.5,        // 일러스트 진하기
        faceSize: 0.24,       // 얼굴 크기 (눈에서 턱까지 / 띠 높이)
        faceX: 0.3,           // 얼굴 위치 (화면 폭 비율, 동료 쪽 끝 기준)
        faceY: 0.32,          // 얼굴 위치 (띠 높이 비율)
        artDrift: 24,         // 컷인 동안 일러스트가 안쪽으로 흐르는 거리 (px)
        textW: 530,           // 스킬 이름 그림 폭 (px)
        textY: 0.64,          // 스킬 이름 가운데 높이 (띠 높이 비율)
        textInSec: 0.13,      // 스킬 이름이 크게 나타나 내려꽂히는 시간
        textFrom: 1.9         // 나타날 때 크기 (배)
      },
      missImmuneSec: 0.3,     // 스킬 효과 적용 후 오입력 페널티 무시 시간
      passiveBannerSec: 1.4,  // [임시값] 패시브 발동 서브 컷인 표시 시간 (상단 몬스터 필드 구석, 전투 정지·화면 가림 없음)
      // 게이지 완충 표시: 상단 좌우 구석의 삼각형 얼굴 + ON! (2026-12-29 사용자 요청) [임시값]
      ready: {
        y: 104,               // 삼각형 위쪽 (밧줄 아래)
        size: 92,             // 삼각형 직각변 길이 (px)
        faceSize: 0.225,      // 얼굴 크기 (눈에서 턱까지 / 직각변). 동료마다 같은 크기로 맞춘다
        faceX: 0.3,           // 얼굴 가운데 위치 (직각변 비율, 구석 기준)
        faceY: 0.33,
        textX: 0.33,          // ON! 가운데 위치 (직각변 비율). 필드 구석 몬스터를 가리지 않게 가장자리 쪽에 둔다
        textY: 0.77,
        inSec: 0.2,           // 구석에서 밀려 들어오는 시간
        outSec: 0.15,         // 스킬을 쓴 뒤 빠지는 시간
        flashSec: 0.45,       // 들어오며 번쩍이는 시간
        restAlpha: 0.9        // 그 뒤 남아 있을 때 진하기
      }
    },

    // 동료 스킬 화면 테두리 연출 (2026-12-28 사용자 요청, js/render/EdgeFx.js). [조정 중]
    edgeFx: {
      inSec: 0.2,             // 나타나는 시간
      outSec: 0.4,            // 사라지는 시간
      pulseSec: 0.9,          // 지속 시간이 없는 스킬(회복, 에너지 주입, 기절)의 표시 시간
      glowW: 70,              // 테두리 빛 번짐 폭 (px)
      glowAlpha: 0.6
    },

    // 열정·피버 (기획서 4.5)
    // 게임 모드별 규칙. 전투(StageCombat)는 setMode로 받은 모드 설정을 따른다 (기본 stage).
    // fever: 열정·피버 사용 여부. 2026-12-13 사용자 결정: 피버는 무한 모드 전용
    //   (스테이지 모드 보스전에서 발동하면 보스가 아무것도 못 하고 죽음)
    // endless (기획서 6.6): 보스를 잡을 때마다 단계(Tier) +1, 다른 스테이지의 배경·보스로 넘어간다 (순서 무작위, 강함은 단계만 따른다)
    modes: {
      stage:   { id: 'stage', fever: false },
      endless: {
        id: 'endless', fever: true,
        grid: { cols: 6, rows: 4 },   // 전 스테이지 몬스터가 섞여 나오므로 항상 가장 넓은 필드
        // 등급별 체력 = base + perTier x 강화량 (기획서 6.6). 강화량 = 단계 + tierAccel x 단계²
        hp: {
          normal:   { base: 10, perTier: 5 },
          assassin: { base: 20, perTier: 8 },
          armored:  { base: 30, perTier: 10 },
          assault:  { base: 25, perTier: 10 },
          boss:     { base: 100, perTier: 30 }
        },
        attackBase: 5,                // [임시값] 적 공격 피해 = base + perTier x 강화량 (소수점 버림)
        attackPerTier: 2.5,           // [임시값] (3 → 2.5, 2027-01-01 사용자 결정: 풀 장비로도 100마리가 어려움)
        // 뒤로 갈수록 가팔라지는 정도 (2026-12-27 사용자 피드백 "한 판이 너무 길다").
        // 체력·공격력만 올리면 잘 피하는 사람의 한 판은 거의 줄지 않아 밧줄 시간도 함께 줄인다.
        tierAccel: 0.05,              // [임시값] (0.1 → 0.05, 2027-01-01 사용자 결정)
        ropeCutPerTier: 0.03,         // [임시값] 단계마다 줄어드는 밧줄 시간 비율 (그로기 밧줄 제외)
        ropeMinRatio: 0.5,            // [임시값] 밧줄 시간 하한 (원래 시간 대비)
        introRate: 2,                 // [임시값] 두 번째 보스부터 등장 연출 재생 속도 (기획서 3.5)
        recordMax: 5,                 // 남기는 최고 기록 수 (Top 5, 처치 수 순)
        bossRestSec: 1.6              // [임시값] 보스 처치 후 다음 지역으로 넘어가는 시간
      }
    },

    fever: {
      passionMax: 200,        // [임시값] (150 → 200, 2026-12-31 사용자 결정: 피버가 너무 잦음) 열정 최대치 (도달하면 자동으로 피버, 끝나면 0부터 다시 쌓는다)
      passionPerAttack: 5,    // [임시값] 공격력만큼의 피해(일반 타격 1회)당 열정. 공격력이 올라도 빨리 차지 않는다 (2026-12-31 사용자 결정)
      passionEfficiency: 0,   // 열정 획득 효율 (무한 모드 전용. 장비 옵션에서는 제외, 2026-12-13 사용자 결정)
      introSec: 0.5,          // 1부 진입 연출 (전투 정지, 입력 잠금)
      tapSec: 5.0,            // [조정 중] 2부 탭 난타 시간 (기획 2.0초 → 2026-12-13 실기기 피드백 "손맛 부족"으로 5.0초)
      boltAtkPct: 1.0,        // 탭 1회 피해 = 공격력 x 이 비율 (주인공·동료가 번갈아 1발. 고정 5 → 공격력 비례, 2026-12-27 사용자 결정)
      healTaps: 5,            // 2부에서 이 횟수 이상 탭하면 종료 시 회복
      healPct: 2.0,           // 회복량 = 공격력 x 이 비율 (고정 10 → 공격력 비례, 2026-12-28 사용자 결정)
      outroSec: 0.8,          // [임시값] 종료 연출 (전투 정지, 연타하던 입력을 받지 않는다)
      outroImmuneSec: 0.6,    // [임시값] 종료 연출 뒤 오입력 페널티를 무시하는 시간
      boltSec: 0.16,          // 투사체 비행 시간 (연출)
      heroColor: '#FFD86B',   // 주인공 투사체·컷인 색
      heroCard: { cx: 0.44, top: 0.06, faceY: 0.18 }, // 주인공 메뉴 초상화 크롭 (assets.heroCutin 기준 비율)
      heroFace: { x: 0.475, y: 0.2, size: 0.059, look: -1 }, // 주인공 얼굴 위치 (assets.heroCutin 기준, 뜻은 partners.js의 face와 같다)
      logoY: 150,             // 진입 때 FEVER! 글자 높이 (컷인 띠 위쪽)
      // 진입 컷인 (2027-01-01 사용자 결정: 가로 띠 3줄, 캐릭터를 가리지 않는 높이) [임시값]
      cutin: {
        y: 205,               // 첫 띠 위쪽 위치 (px, 스킬 컷인과 같은 높이)
        bandH: 74,            // 띠 높이 (px)
        gap: 4,               // 띠 사이 간격 (px)
        artAlpha: 0.85,       // 일러스트 진하기
        faceSize: 0.42,       // 얼굴 크기 (눈에서 턱까지 / 띠 높이)
        faceX: 0.2,           // 얼굴 위치 (화면 폭 비율, 들어오는 쪽 끝 기준)
        faceY: 0.5,           // 얼굴 위치 (띠 높이 비율)
        artDrift: 16,         // 컷인 동안 일러스트가 안쪽으로 흐르는 거리 (px)
        nameX: 0.62,          // 이름 가운데 위치 (화면 폭 비율, 들어오는 쪽 끝 기준)
        nameW: 0.6            // 이름 최대 폭 (화면 폭 비율)
      }
    },

    // 등급별 공격 링 타이머 최대 상한 (기획서 6.1). 공격 피해는 등급이 아니라 스테이지마다 다르다 (monsters.js attackDamage)
    grades: {
      normal:   { label: '일반', ringSec: 3.0 },
      armored:  { label: '중갑', ringSec: 3.0 },
      assassin: { label: '암살', ringSec: 2.5 },
      assault:  { label: '강습', ringSec: 3.0 },
      boss:     { label: '보스', ringSec: 3.0 }
    },

    stage: {
      // 1 ~ 9 웨이브 등급 비율 (순서는 스테이지 시작 시 무작위 섞기), 마지막 웨이브는 보스
      waveMix: { normal: 5, elite: 2, assault: 2 },
      openingNormal: 3,      // [임시값] 첫 N웨이브는 일반 몬스터 고정 (waveMix.normal에서 차감, 나머지만 무작위 섞기)
      spawnDelaySec: 0.45,   // [임시값] 처치 후 다음 몬스터 등장까지 대기 (2026-12-11 1.5배)
      moveSec: 0.15,         // 보스 위치 이동(미끄러짐) 트랜지션 (기획서 4.3은 0.10, 2026-12-11 1.5배 시험)
      // 무리 위치 이동 (2026-12-27 사용자 결정): 살아남은 무리가 이 횟수만큼 맞을 때마다 3x3 구역이 다른 자리로 옮겨 간다.
      // 피해량이 아니라 타격 수로 센다. 강습(assault)은 2타마다 보스 기믹을 쓰므로 제외. 0이면 이동 없음
      swarmMoveEveryHits: 2,
      // 무리 대형 이동 연출 (기획서 4.3 Formation Shift) [조정 대상] 시간 값은 2026-12-11 1.5배 적용
      formation: {
        shiftSec: 0.42,      // 몬스터 1마리의 포물선 이동 시간
        staggerSec: 0.075,   // 몬스터별 출발 시점 어긋남 간격
        jumpHeight: 0.45,    // 포물선 높이 (칸 크기 비율)
        hopSec: 0.33,        // 같은 대형 재추첨 시 제자리 점프 / 남는 몬스터 움찔 시간
        hopHeight: 0.18,     // 제자리 점프 높이 (칸 크기 비율)
        shakeSec: 0.225,     // 피격 흔들림 시간
        shakePx: 5,          // 피격 흔들림 폭
        critShakeMult: 1.8,  // [임시값] 치명타·스킬에 맞았을 때 흔들림 배수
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
      introCardInSec: 0.25,  // 이름 카드 슬라이드 인 시간 (시작 시각은 warn.cardAt)
      introCardOutSec: 0.3,  // 연출 끝의 이름 카드 퇴장 시간
      introShakePx: 4,       // [임시값] 경보 구간 미세 화면 진동 폭
      introZoom: 1.6,        // [임시값] 등장 시작 시 보스 확대 배율
      // 경보 그림 (2026-12-31, docs/art_prompts/batch_boss_warning.md). 시간은 연출 시작 기준 초, [임시값]
      warn: {
        bandH: 52,           // 룬 사슬 띠 높이 (px)
        bandInSec: 0.28,     // 띠가 양옆에서 밀려 들어오는 시간
        bandSpeed: 70,       // 띠가 흐르는 속도 (px/초)
        ringSize: 0.8,       // 가시 고리 지름 (필드 폭과 높이 중 작은 쪽 대비)
        ringInSec: 0.4,      // 고리가 커지며 나타나는 시간
        ringSpin: 0.7,       // 고리 회전 속도 (라디안/초)
        ringGlow: 0.55,      // 고리 뒤 붉은 빛의 최대 진하기
        eyeSize: 0.56,       // 눈 폭 (고리 지름 대비)
        eyeAt: 0.3,          // 눈이 떠지기 시작하는 시각
        eyeOpenSec: 0.2,
        flashSec: 0.18,      // 등장 직전에 눈이 번쩍이는 시간
        burstSec: 0.4,       // 등장 때 고리와 눈이 커지며 흩어지는 시간
        burstScale: 1.9,
        plateW: 280,         // 글자 받침 폭 (px, 좁은 화면에서는 화면 폭의 0.9)
        plateY: 24,          // 필드 한가운데에서 받침까지 내려온 거리 (px)
        plateAt: 0.36,       // 받침이 나타나는 시각
        textAt: 0.48,        // 글자가 찍히는 시각
        textInSec: 0.14,
        cardW: 270,          // 이름 카드 폭 (px)
        cardAt: 0.3,         // 이름 카드가 들어오기 시작하는 시각. 등장이 끝날 때까지 남는다 (2026-12-31 사용자 요청)
        eyeUp: 34            // 받침과 카드 자리를 위해 고리를 올리는 거리 (px)
      },
      phaseShiftSec: 0.75,   // 페이즈 전환 연출 (섬광 + PHASE N)
      // 점감: 같은 보스에게 기절·결빙을 걸 때마다 지속시간에 곱하는 값. 둘의 횟수를 함께 세고, 마지막 값에서 더 줄지 않는다 (2027-01-01 사용자 결정)
      statusDecay: [1, 0.75, 0.5],
      // 그로기 (기획서 4.6): HP가 페이즈 기준선에 닿으면 보스 본체가 드러난다. 약점 4노드를 순서 없이 한 번 이으면 끝난다.
      groggy: {
        scatterSec: 0.4,     // [임시값] 구조물이 흩어지는 시간
        appearSec: 0.4,      // [임시값] 보스가 새 위치에서 선명해지는 시간
        ropeSec: 5.0,        // [임시값] 그로기 전용 밧줄. 다 타면 적 공격 없이 다음 페이즈로 넘어간다
        hpRatio: 0.15,       // 피해 = 최대 HP x 이 값 (치명타면 x critMultiplier). 일반 정타가 더 크면 정타 피해 (2026-12-27 사용자 결정)
        critMultiplier: 1.5
      },
      // 형태 변환 기믹 (기획서 6.3). 예고 중에는 몬스터 필드를 가리고 입력 잠금·타이머 정지, 예고가 끝나는 순간 궤적이 바뀐다.
      gimmickWarnSec: 1.2,   // [조정 중] 발동 예고 모션 (기획서 약 0.5초, 2026-12-12 플레이 피드백 "너무 짧음"으로 1.2초 시험)
      gimmickFlipSec: 0.2,   // [임시값] 좌우 반전 시 구조물이 뒤집히는 연출 시간
      // 보스 모습과 궤적 구조물 (js/render/BossView.js, 기획서 4.6) [임시값]
      view: {
        ghost: {
          speed: 70,         // 튕겨 다니는 속도 (px/초)
          speedXRatio: 1.25, // 가로가 세로보다 빠른 정도 (늘 같은 대각선만 오가지 않게)
          alpha: 0.82,       // 2026-12-29 사용자 지시로 0.7에서 올림 (너무 흐려 보임)
          blurPx: 128,       // 흐림 정도: 이 크기로 줄였다 키운다 (작을수록 흐리다). 2026-12-29에 64에서 올림
          desaturate: 0.1,   // 채도를 낮추는 정도 0~1. 2026-12-29에 0.55에서 내림
          fadeSec: 0.2       // 발톱 방어 때 숨기고 다시 나타나는 시간
        },
        // 보스 반응 (2026-12-29 사용자 승인): 구조물을 치면 충격이 보스에게 튀어 움찔하고, 공격할 때는 플레이어에게 달려든다 (시간은 attackFx) [임시값]
        react: {
          linkSec: 0.09,     // 충격 빛줄기가 구조물에서 보스까지 가는 시간
          linkFadeSec: 0.12, // 닿은 뒤 빛줄기가 사라지는 시간
          flinchSec: 0.32,   // 움찔했다가 돌아오는 시간
          flinchPush: 0.2,   // 밀려나는 거리 (칸 크기 비율, 치명타는 critMult배)
          critMult: 1.5,
          flashSec: 0.2,     // 공격한 요정의 색으로 번쩍이는 시간
          flashAlpha: 0.8,
          windupSec: 0.8,    // 밧줄이 이만큼 남으면 멈춰 서서 붉게 빛난다 (커지지는 않는다, 2026-12-29 사용자 결정)
          windupGlow: 0.6,   // 이때 뒤쪽 붉은 빛 세기
          lungeScale: 0.7,   // 달려들 때 커지는 정도
          lungeReach: 0.85   // 주인공까지 거리 중 달려드는 비율
        },
        struct: {
          buildZoom: 1.8,    // 조립될 때 매듭이 이 배율에서 줄어들며 자리 잡는다
          glowWidth: 0.55,   // 발광 폭 (칸 크기 비율)
          glowAlpha: [0.12, 0.3, 0.5] // 페이즈별 발광 세기
        },
        // 그로기 표시: 머리 위 헤롱거림(가로 폭은 칸 크기 비율)과 약점 표시 [임시값]
        groggy: {
          dizzyWidth: 0.95,
          dizzySquash: 0.42,  // 세로로 눌러 머리 위 고리처럼 보이게 하는 비율
          swayRad: 0.07,      // 좌우로 기우는 정도
          markerSize: 0.27,   // 약점 고리 반지름 (칸 크기 비율)
          markerAlpha: 0.85,  // 약점 고리 투명도 (보스 그림이 보이게)
          textSec: 1.0        // GROGGY! 글자가 떠 있는 시간
        },
        // back: 가는 구조물(거미줄)이 안개에 묻히지 않게 뒤에 까는 어두운 받침의 진하기
        // joint·scale: 칸 크기 대비 이미지 배율 (비율 유지) / from·to: 1024px 이미지에서 선분이 그려진 구간 / head: 그로기 그림에서 머리 위 위치 (0~1)
        stages: {
          1: { joint: 1.0, segment: { scale: 0.72, from: 357, to: 657 }, vertical: { scale: 1.0, from: 385, to: 636 }, glow: '#B98CFF', head: { x: 0.51, y: 0.09 } },
          2: { joint: 0.85, segment: { scale: 1.6, from: 452, to: 576 }, glow: '#FFE27A', head: { x: 0.33, y: 0.12 } },
          3: { joint: 0.95, segment: { scale: 0.7, from: 338, to: 685 }, back: 0.6, glow: '#B6FF6A', head: { x: 0.49, y: 0.07 } },
          4: { joint: 0.77, segment: { scale: 1.2, from: 430, to: 594 }, glow: '#FFB04A', head: { x: 0.33, y: 0.41 } },
          // 키메라 쌍두 공격의 두 번째 구조물 (뱀)
          snake: { joint: 0.8, segment: { scale: 0.9, from: 406, to: 618 }, glow: '#5CFF8A' },
          5: { joint: 0.79, segment: { scale: 1.2, from: 426, to: 597 }, glow: '#A07BFF', head: { x: 0.57, y: 0.08 } }
        }
      },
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
      // 쌍두 공격 (4스테이지 키메라): 측면 강습처럼 사라진 뒤 두 궤적이 동시에 온다. 이탈·진입 시간은 sideAssault와 같다.
      // pairs: 3노드 궤적 2개씩. 같은 선분을 함께 쓰지 않아야 겹쳐도 구분된다.
      dualAssault: {
        ringSec: 3.0,          // [임시값] 두 궤적이 함께 쓰는 밧줄
        burstSec: 0.35,        // [임시값] 막은 궤적이 흩어지는 시간
        pairs: [
          [[7, 5, 3], [1, 5, 9]],
          [[8, 5, 2], [4, 5, 6]],
          [[7, 5, 3], [8, 5, 2]],
          [[1, 5, 9], [4, 5, 6]],
          [[1, 5, 9], [8, 5, 2]],
          [[7, 5, 3], [4, 5, 6]],
          [[7, 5, 9], [1, 5, 3]],
          [[7, 5, 1], [9, 5, 3]]
        ]
      },
      // 측면 강습 + 발톱 방어 (2스테이지 와이번 / 그리폰 예습, 2026-12-12 사용자 확정 A안)
      sideAssault: {
        exitSec: 0.5,          // [임시값] 보스 화면 밖 이탈
        enterSec: 0.5,         // [임시값] 보스 반대쪽 진입
        diveSec: 0.35,         // [임시값] 급강하 보스(와이번)가 대각선을 가로지르며 발톱 자국을 긋는 시간 (enterSec 안)
        guardRingSec: 1.5,     // [임시값] 보스 발톱 방어 밧줄 (짧은 속공)
        swarmGuardRingSec: 2.0, // [임시값] 무리(강습 예습) 발톱 방어 밧줄
        blockFxSec: 0.4,       // [임시값] 방어 성공 연출
        guardHideSec: 0.1,     // [임시값] 방어 시작 시 보스 그림이 사라지는 시간 (방어 중에는 발톱만 표시)
        swarmGuardAlpha: 0.2   // [임시값] 방어 중 무리 몬스터 투명도
      }
    },

    input: {
      ghostTouchGuardMs: 80, // 릴리즈 직후 재터치(고스트 터치) 무시 시간
      keyChange: {           // [임시값] 궤적이 바뀐 뒤 이어서 들어온 이전 궤적의 남은 키 처리 (KeyboardInput.StrokeKeys)
        leftoverMs: 280,     // 앞 키와의 간격이 이보다 짧으면 남은 키로 보고 버린다
        doubtMs: 450         // 이보다 짧으면 받되, 어긋나도 Miss 없이 새로 시작한다
      },
      keyMissGraceMs: 300,   // [임시값] 키보드 오입력 직후 다시 Miss로 치지 않는 시간. 시작할 수 있는 키는 바로 받는다 (2026-12-29 사용자 결정)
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
      // 동료 스킬 (기획서 4.4): 터치는 좌우 동료 패널 누르기 (main.js), 키보드는 스킬 키 -> 동료 슬롯 (0: 1번, 1: 2번)
      // 숫자패드는 0과 . (2026-12-30 사용자 결정, 이전 NumLock·/·*), 텐키리스용 숫자열 1/2
      // 한 손: 가장 가까운 키 (숫자패드 노드 + 0 ., QWE/ASD/ZXC 노드 + 숫자열 1/2). 두 손: 멀리 떨어진 반대쪽 키
      // 화살표 좌/우는 키가 너무 많아 제거했다 (2026-12-29 사용자 결정)
      skillKeyMap: { Numpad0: 0, NumpadDecimal: 1, Digit1: 0, Digit2: 1 }
    },

    // 스프라이트 경로 (파일이 없으면 임시 벡터 그림으로 대체되며, 파일을 넣으면 코드 수정 없이 교체된다)
    assets: {
      monsterPrefix: 'assets/monsters/monster_', // + 아이디 + .png
      bossPrefix: 'assets/bosses/boss_',
      groggyDizzy: 'assets/bosses/fx_groggy_dizzy.png', // 그로기 헤롱거림 표시 (보스 공용)         // + 스테이지번호 + _idle / _struct_joint / _struct_segment(골렘은 _h, _v) + .png
      hero: 'assets/characters/fairy/fairy_battle_back.png', // 주인공 전투 백뷰 (기획서 1.3)
      heroCutin: 'assets/characters/fairy/fairy_base.png',   // 주인공 기본 일러스트 (피버 컷인 얼굴 크롭)
      partnerCutinPrefix: 'assets/characters/partners/cutin_', // + 동료 아이디 + .png (초상화·컷인은 얼굴 영역 크롭)
      portraitPrefix: 'assets/characters/portraits/',          // + 동료 아이디 또는 hero + .png (메뉴용 작은 그림, portrait_bake.py)
      portraitFitPx: 250,                                      // 그림 폭이 화면 픽셀로 이 값 이하면(편성 슬롯 이하) 화면 픽셀에 딱 맞춰 그린다 (PortraitFit)
      skillTextPrefix: 'assets/ui/skill_',                     // + 동료 아이디 + .png (컷인의 스킬 이름, skill_text_bake.py)
      partnerBackPrefix: 'assets/characters/partners/battle_back_', // + 동료 아이디 + _left/_right + .png (중단 필드 동료 백뷰, 이미지가 바라보는 방향)
      partnerWingPrefix: 'assets/characters/partners/wings/',      // + 동료 아이디 + _body/_left/_right + .png (날갯짓용으로 나눈 뒷모습, wing_split.py)
      ext: '.png',
      // 노드·기믹 효과 그림. box: 이미지에서 쓸 부분 [x, y, 폭, 높이], bake: 미리 줄여 둘 폭 (px)
      fx: {
        runeNode:   { path: 'assets/ui/ui_rune_node.png', box: [0, 0, 1024, 1024], bake: 192 },
        weakNode:   { path: 'assets/ui/ui_weak_node.png', box: [100, 100, 824, 824], bake: 192 },
        page:       { path: 'assets/bosses/boss_5_page.png', box: [65, 190, 1253, 380], bake: 900 },
        grimoire:   { path: 'assets/bosses/boss_5_grimoire.png', box: [31, 83, 984, 780], bake: 480 },
        rift:       { path: 'assets/bosses/boss_5_rift.png', box: [33, 139, 1310, 489], bake: 1100 },
        claw:       { path: 'assets/bosses/boss_2_claw.png', box: [40, 120, 1296, 528], bake: 1100 },
        turn:       { path: 'assets/bosses/fx_gimmick_turn.png', box: [0, 0, 1024, 1024], bake: 420 },
        mist:       { path: 'assets/bosses/fx_void_mist.png', box: [28, 76, 1325, 602], bake: 900 },
        guardBlock: { path: 'assets/bosses/fx_guard_block.png', box: [0, 0, 1024, 1024], bake: 512 },
        // 보스 투사체 (프롬프트 docs/art_prompts/batch_boss_shot.md). 그림이 없는 보스는 몸으로 달려든다
        bossShot1:  { path: 'assets/bosses/boss_1_shot.png', box: [0, 0, 1024, 1024], bake: 512 },
        bossShot2:  { path: 'assets/bosses/boss_2_shot.png', box: [0, 0, 1024, 1024], bake: 512 },
        bossShot3:  { path: 'assets/bosses/boss_3_shot.png', box: [0, 0, 1024, 1024], bake: 512 },
        bossShot4:  { path: 'assets/bosses/boss_4_shot.png', box: [0, 0, 1024, 1024], bake: 512 },
        bossShot5:  { path: 'assets/bosses/boss_5_shot.png', box: [0, 0, 1024, 1024], bake: 512 },
        portal:     { path: 'assets/bosses/fx_void_portal.png', box: [80, 80, 864, 864], bake: 640 },
        // 보스 등장 경보 (띠는 좌우로 이어 붙일 수 있게 폭 전체를 쓴다)
        warnBand:   { path: 'assets/bosses/fx_warn_band.png', box: [0, 250, 1344, 256], bake: 820 },
        warnRing:   { path: 'assets/bosses/fx_warn_ring.png', box: [12, 13, 1000, 1000], bake: 640 },
        warnEye:    { path: 'assets/bosses/fx_warn_eye.png', box: [46, 238, 930, 548], bake: 440 },
        warnPlate:  { path: 'assets/bosses/fx_warn_plate.png', box: [46, 215, 1252, 325], bake: 760 },
        bossCard:   { path: 'assets/ui/ui_boss_card.png', box: [64, 205, 1216, 335], bake: 760 },
        // 동료 스킬 (js/render/StrikeFx.js, 프롬프트 docs/art_prompts/batch_skill_fx.md)
        ward:       { path: 'assets/effects/skill_eirin_ward.png', box: [0, 0, 1024, 1024], bake: 440 },
        shield:     { path: 'assets/effects/skill_aias_shield.png', box: [12, 12, 1000, 1000], bake: 480 },
        iceShards:  { path: 'assets/effects/skill_aleksei_shards.png', box: [0, 0, 480, 480], bake: 480 }, // 결정 4종을 가로로 늘어놓은 그림
        arrow:      { path: 'assets/effects/skill_roxana_arrow.png', box: [41, 361, 949, 301], bake: 480 },
        clock:      { path: 'assets/effects/skill_ada_clock.png', box: [19, 18, 988, 988], bake: 480 },
        book:       { path: 'assets/effects/skill_scheherazade_book.png', box: [86, 76, 854, 913], bake: 420 },
        bat:        { path: 'assets/effects/skill_camilla_bat.png', box: [26, 279, 973, 465], bake: 300 }
      }
    },

    // 적 공격 연출: 달려들기와 피격 반응 (js/render/AttackFx.js, 2026-12-29 사용자 요청) [임시값]
    attackFx: {
      outSec: 0.14,          // 달려들어 닿기까지
      backSec: 0.3,          // 제자리로 돌아가는 시간 (기믹은 흩어지는 시간)
      shakeSec: 0.32,        // 맞았을 때 화면 흔들림 시간
      shakePx: 11,           // 흔들림 폭
      edgeSec: 0.55,         // 붉은 테두리가 사라지는 시간
      edgeAlpha: 0.95,
      shotSec: 0.34,         // 보스 투사체가 날아오는 시간
      shotChargeSize: 0.45,  // 던지기 전 보스 앞에 모이는 크기 (칸 크기 비율)
      shotSize: 2.6,         // 닿을 때 크기 (칸 크기 비율)
      shotFrontAt: 0.5,      // 이만큼 날아온 뒤부터 구조물보다 앞에 보인다 (그 전에는 뒤)
      // 스테이지별 투사체: style 꼬리 종류 (ShotFx), spin 도는 속도 (라디안/초), rgb 모일 때와 터질 때 빛 색
      // from: 보스 그림에서 발사되는 위치 (0~1. 골렘 가슴 균열 / 와이번 입 / 거미 입 / 키메라 뱀의 입 / 오버로드 든 손)
      shots: {
        1: { style: 'rock', spin: 5, rgb: '170,120,255', from: { x: 0.45, y: 0.29 } },
        2: { style: 'bolt', spin: 3, rgb: '255,205,80', from: { x: 0.5, y: 0.21 } },
        3: { style: 'web', spin: 1.6, rgb: '170,230,70', from: { x: 0.5, y: 0.71 } },
        4: { style: 'fire', spin: 7, rgb: '255,130,40', from: { x: 0.545, y: 0.13 } },
        5: { style: 'void', spin: -4, rgb: '150,90,255', from: { x: 0.725, y: 0.23 } }
      },
      gimmickScale: 0.8,     // 발톱·균열·쌍두가 달려들며 커지는 정도
      swarmDrop: 0.38,       // 무리가 달려드는 거리 (칸 크기 비율, 대형이 흐트러지지 않게 작게)
      swarmScale: 0.14
    },

    // 몬스터 숨쉬기 (FieldRenderer._drawSwarm, 2026-12-29 사용자 요청) [임시값]
    breath: {
      amp: 0.02,             // 커지고 작아지는 정도 (크기 비율 ±)
      sec: 3.0               // 한 번 숨 쉬는 시간 (무리 전체가 같은 박자)
    },

    // 주인공·동료 뒷모습 날갯짓 (js/render/WingFlap.js, 2026-12-30 사용자 결정값). 동료는 partners.js에 wings가 있어야 움직인다
    wingFlap: {
      // 캐릭터별 값 (partners.js의 wings, 주인공은 아래 hero): sec 한 번 치는 시간(초),
      // lag 날개 끝이 늦게 따라오는 정도(주기 비율), beats 몸이 한 번 오르내리는 동안 날개를 치는 횟수
      fold: 0.95,            // 접는 정도 (폭 비율, 모든 캐릭터 공통). 1이면 다 접힌 순간 두께가 0이 되어 날개가 사라진다
      bob: 0.01,             // 몸이 오르내리는 폭 (그림 높이 비율 ±)
      strips: 28,            // 날개를 나누는 세로 띠 수
      detail: 3,             // 화면에 보이는 크기의 몇 배로 합칠지 (1이면 흐려진다)
      hero: { sec: 0.25, lag: 0.00, beats: 4, left: { root: 0.4654, tip: 0.0290 }, right: { root: 0.5089, tip: 0.9107 }, clear: true, front: true } // 주인공 날개 위치 (wing_split.py hero, 동료는 partners.js)
    },

    // 캐릭터 다리가 터치 영역에서 흐려지는 정도 (js/render/LegFade.js, 2026-12-30 사용자 결정)
    legFade: {
      height: 100,           // 터치 영역 위쪽 끝에서 완전히 사라질 때까지의 거리 (px)
      stops: [[0, 1], [0.24, 0.6], [0.8, 0.12], [1, 0]] // [거리 비율, 캐릭터가 보이는 정도]
    },

    // 돌진 가루 (js/render/DashDust.js, 2026-12-29 사용자 요청) [임시값]
    dashDust: {
      max: 280,              // 동시에 보이는 가루 수
      spacing: 4.5,          // 지나간 거리 몇 px마다 하나씩 뿌리는지
      width: 16,             // 궤적 가운데에서 벗어나는 폭
      spread: 46,            // 옆으로 퍼지는 속도 (px/초)
      drift: 70,             // 날아간 방향으로 딸려 가는 속도
      drag: 3,               // 느려지는 정도
      fall: 38,              // 가라앉는 정도
      lifeMin: 0.4, lifeMax: 1.0, // 남아 있는 시간 (초)
      sizeMin: 1.6, sizeMax: 5,   // 가루 반지름
      starRatio: 0.22,       // 별 모양 비율
      grainAlpha: 0.9,
      glowSize: 3.4,         // 빛의 크기 (가루 반지름의 배수)
      glowAlpha: 0.75,
      burst: 20,             // 노드에 닿을 때 튀는 가루 수
      burstSpeed: 190,
      lineWidth: 4,          // 가운데 빛줄기 굵기 (이전 10)
      headGlow: 0.55,        // 날아가는 캐릭터를 감싸는 빛 세기
      headRadius: 78
    },

    // 원거리 동료(partners.js의 ranged) 대신 날아가는 그림자 (FieldRenderer, 2026-12-30 사용자 결정) [임시값]
    rangedShade: {
      small: 0.32,           // 도착할 때 크기 배율. 단색은 세부 묘사가 없어 근거리(0.45)보다 더 줄여야 멀어지는 느낌이 난다 (2026-12-30 사용자 의견)
      px: 480,               // 구운 그림 높이 (한 번만 굽는다)
      glow: 7,               // 윤곽에서 번지는 상징색 빛 (구운 그림 px). 크면 활이나 팔 사이 틈이 메워져 윤곽이 뭉툭해진다
      alpha: 1,
      fadeIn: 0.35           // 날아가는 거리 중 이 비율까지 서서히 나타난다 (제자리의 동료를 가리지 않게)
    },

    // 그림자 대신 투사체의 단색 잔상을 날리는 원거리 동료 (partners.js shot, FieldRenderer._drawShot). fx: assets.fx의 그림 이름 [임시값]
    partnerShot: {
      arrow: {
        fx: 'arrow',
        glow: 18,              // 윤곽에서 번지는 상징색 빛 (구운 그림 px)
        thin: 0.6,             // 폭 배율 (1: 그림 그대로. 2026-12-30 사용자 의견: 폭이 크면 둔탁해 보인다)
        skillLen: 140,         // 스킬 화살이 떠날 때 길이 (px, StrikeFx)
        skillLenHit: 80,       // 몬스터를 꿰뚫는 순간 길이
        skillLenEnd: 24,       // 적 뒤로 멀리 날아가 사라질 때 길이
        skillDepth: 240,       // 꿰뚫은 뒤 더 날아가는 거리 (화면 px)
        len: 100,              // 기본 공격으로 쏠 때 길이 (px)
        lenHit: 44,            // 닿을 때 길이 (멀어져서 작아진다)
        fadeIn: 0.12,          // 날아가는 거리 중 이 비율까지 나타난다
        trail: 0.45,           // 뒤따르는 빛의 굵기 배율 (굵으면 화살을 덮는다)
        stick: 0.3             // 닿은 뒤 화살촉이 더 파고드는 거리 (칸 크기 비율)
      }
    },

    // 소형 몬스터의 바닥 그림자 (FieldRenderer._drawSwarmShadows, 2026-12-30 사용자 결정) [임시값]
    // 공중전이라 몸이 아니라 땅에 떨어진다. 빛이 지평선 쪽에서 오므로 몸 모양이 앞쪽(아래)으로 눕는다. 몬스터마다 하나씩 옅게 그려, 같은 세로줄에 여럿이면 겹쳐서 진해진다
    swarmShadow: {
      groundY: 436,          // 그림자가 떨어지는 바닥 높이 (맨 아랫줄과 캐릭터 사이)
      heightRange: 320,      // 이만큼 높이 뜨면 가장 작고 옅다
      widthNear: 1.05,       // 그림자 너비 = 몬스터 크기 x 비율 (바닥 가까이 / 가장 높이)
      widthFar: 0.8,
      flat: 0.5,             // 납작한 정도 (높이 / 너비). groundY에서 바닥 돌이 눕는 정도와 같다 (battleBg의 원근으로 계산)
      alphaNear: 0.55,       // 한 마리의 진하기 (바닥 가까이 / 가장 높이)
      alphaFar: 0.38,
      color: '8,5,18',
      px: 128                // 구운 그림 크기 (몬스터가 바뀔 때만 굽는다)
    },

    // 소형 몬스터 그림을 화면에 보이는 크기의 몇 배로 미리 줄여 둘지 (SpriteCache.monster).
    // 원본(약 1000px)을 매 프레임 바로 줄이면 작아지는 3~5스테이지와 무한 모드에서 선이 자글거린다. 1이면 흐리고 3이면 다시 자글거린다
    monsterFit: 1.5,

    // 알렉세이 결빙 연출 (js/render/IceFx.js, 2026-12-29 사용자 결정)
    iceFx: {
      inSec: 0.22,           // 얼음색으로 바뀌는 시간
      growSec: 0.14,         // 결정 하나가 돋는 시간
      stepSec: 0.04,         // 무리에서 다음 몬스터가 어는 간격
      outSec: 0.55,          // 깨져 흩어지는 시간
      flashGlow: 1.2,        // 어는 순간 발광 세기
      holdGlow: 0.75,        // 얼어 있는 동안 뒤쪽 발광 세기
      breakGlow: 1.1,        // 깨지는 순간 발광 세기
      bossTintAlpha: 0.75    // [임시값] 얼어붙은 보스 그림의 투명도 (평소의 흐린 보스보다 진하게, 구조물보다는 뒤)
    },

    // 타격감 연출 (2026-12-28 사용자 승인, 기획서 3.4) [임시값]. 화면 연출만 바꾸고 전투 시간·판정은 그대로다
    hitFx: {
      stopSec: 0.05,         // 히트스톱: 노드에 닿은 순간 돌진 연출이 멈추는 시간
      critStopSec: 0.09,     // 치명타 히트스톱 (strikeSec에서 돌진 시간을 뺀 값보다 작아야 한다)
      whiteSec: 0.14,        // 맞은 적만 하얗게 번쩍이는 시간 (맞는 순간 가장 밝고 점점 옅어진다) [임시값]
      whiteAlpha: 0.85,
      numberMax: 8,          // 동시에 보이는 피해 숫자 수
      numberSec: 0.8,        // 피해 숫자 표시 시간
      numberRisePx: 38,      // 피해 숫자가 떠오르는 높이
      numberOffsetY: -14,    // 노드 중심에서 숫자 시작 높이
      critOffsetY: 34,       // 치명타 숫자 시작 높이 (CRITICAL! 글자 아래)
      // 숫자 모양 [임시값]. heavy: 그로기 한 방과 치명타 스킬 (2027-01-01 사용자 결정: 강하게 때린 느낌)
      styles: {
        normal: { font: 'bold 28px GameFont, sans-serif', fill: '#FFFFFF', edge: '#1A1030', pop: 1.6 },
        crit: { font: 'bold 38px GameFont, sans-serif', fill: '#FFD23D', edge: '#5A1400', pop: 1.6 },
        heavy: { font: 'bold 52px GameFont, sans-serif', fill: '#FF6A2A', edge: '#3A0400', pop: 1.9 },
        fixed: { font: 'bold 52px GameFont, sans-serif', fill: '#B36BFF', edge: '#1E0638', pop: 1.9 } // 카스미의 체력 비율 고정 피해 (상징색 보라, CRITICAL! 없음)
      }
    },

    // 피버 난타의 피해 숫자: 투사체가 맞은 자리에 뜬다 (2027-01-01 사용자 결정) [임시값]
    feverHitFx: {
      numberMax: 12,
      numberSec: 0.5,
      numberRisePx: 30,
      numberOffsetY: -12,
      styles: {
        normal: { font: 'bold 26px GameFont, sans-serif', fill: '#FFF0B0', edge: '#5A2A00', pop: 1.5 }
      }
    },

    // 기믹 효과 그림의 크기 (칸 크기 비율) [임시값]
    fxView: {
      runeField: 0.46,       // 위쪽 3x3 노드 고리 지름
      runeInput: 58,         // 아래쪽 입력 노드 고리 지름 (px)
      runeAlpha: 0.85,
      clawLength: 1.35,      // 방어 대각선 길이 대비 자국 길이
      clawSquash: 0.34,      // 세 줄을 모으는 정도. 막아야 할 대각선 노드 3개만 지나가게 한다
      clawTilt: 0.164,       // 그림 속 발톱 자국이 기운 각도 (라디안). 대각선에 맞게 되돌린다
      riftLength: 1.4,
      riftSquash: 0.42,      // 균열 두께 배율
      coverPad: 0.08,        // 은폐 페이지가 줄 바깥으로 나가는 폭 (칸 크기 비율)
      mistPad: 0.24,         // 안개는 가장자리가 울퉁불퉁해 더 넓게 덮는다
      markAlpha: 0.42,       // 은폐 예고에서 비쳐 보이는 정도 (깜빡임 최대)
      turnSize: 150,         // 패턴 변경 예고 바퀴 지름 (px)
      grimoireWidth: 190,    // 오버로드 예고 마도서 폭 (px). 바퀴는 책 한가운데에 작게 뜬다
      grimoireTurn: 84
    },

    // 전투 배경 (js/render/BattleBackground.js, 기획서 3.4). 색은 [R, G, B]. 수치는 모두 [임시값], 실기기에서 조정한다.
    // 거리 단위 z: 1 = 화면 맨 아래, 커질수록 지평선에 가깝다
    battleBg: {
      regionFadeSec: 1.2,       // [임시값] 무한 전투에서 지역이 바뀔 때 어두워졌다 밝아지는 시간
      assets: {
        stagePrefix: 'assets/backgrounds/bg_stage_', // + 번호 + _sky.png / _ground.png
        skySuffix: '_sky.png',
        groundSuffix: '_ground.png',
        propPrefix: 'assets/backgrounds/bg_prop_',   // + 번호 + _ + 이름 + .png
        ext: '.png'
      },
      horizonRatio: 0.20,    // 화면 지평선 높이 (위에서)
      speed: 0.5,            // 기본 전진 속도 (z/초)
      feverRate: 3.0,        // 피버 중 배속 (기획서 3.4)
      rateEase: 6,           // 배속이 바뀌는 빠르기 (클수록 즉시)
      ground: {
        stripPx: 2,          // 바닥 띠 높이. 느린 기기에서는 3~4로 올리면 가벼워진다
        tileWidth: 700,      // 화면 맨 아래에서 바닥 이미지 1장의 가로 폭
        depthTiles: 0.7,     // z 1만큼의 거리에 들어가는 바닥 이미지 장수 (클수록 납작해 보인다)
        maxRepeat: 24        // 먼 쪽 가로 반복 수 상한
      },
      fog: { upPx: 70, downPx: 170, alpha: 0.95 }, // 하늘·바닥 경계를 덮는 안개 (지평선 위/아래 폭)
      prop: {
        poolSize: 40,
        height: 900,         // 화면 맨 아래 거리에서의 이미지 높이
        footRatio: 0.94,     // 이미지 안에서 바닥에 닿는 높이
        laneInner: 500,      // 화면 맨 아래 거리에서 가운데와 장식 안쪽 끝 사이의 최소 간격 (몬스터 쪽으로 이보다 들어오지 않는다)
        laneSpread: 1000,    // 바깥쪽으로 흩어지는 폭
        lanePower: 1.6,      // 클수록 길 가까이에 많이 놓인다 (1이면 고르게)
        scaleMin: 0.6,       // 장식마다 다른 크기
        scaleMax: 1.1,
        gapMin: 0.1,         // 장식 사이 간격 (z). 작으면 뭉쳐서, 크면 띄엄띄엄 나온다
        gapMax: 0.85,
        alternateProb: 0.6,  // 직전 장식의 반대쪽에 놓을 확률
        farZ: 9,             // 나타나는 거리
        solidZ: 4.5,         // 완전히 선명해지는 거리
        nearZ: 0.6           // 화면 밖으로 사라지는 거리
      },
      // 가독성 막 (화면 전체 그라데이션 1장). 몬스터 필드의 밝은 안개막 농도는 스테이지별 haze
      veil: {
        dark: [8, 8, 22],
        infoRatio: 0.12,     // 위쪽 정보 줄(이름·HP·시간) 끝
        infoAlpha: 0.5,
        midAlpha: 0.3,
        botAlpha: 0.72,
        blendRatio: 0.08     // 구역 경계 전환 구간
      },
      mote: {
        count: 16,
        feverCount: 48,
        speedRatio: 2,       // 배경 속도 대비
        spreadX: 900,
        spreadUp: 500,
        spreadDown: 900,
        farZ: 7,
        nearZ: 0.7,
        size: 14,
        maxSize: 16,
        alpha: 0.55,
        streakZ: 0.12,       // 속도선 길이 (z)
        streakAlpha: 0.1,
        feverStreakAlpha: 0.4
      },
      // sky.horizon: 이미지 속 지평선 높이, zoom: 화면 너비 대비 확대, focusX: 좌우로 자르는 위치 (0 왼쪽 ~ 1 오른쪽)
      // skyColor·groundColor: 이미지가 없을 때 쓰는 색, propLift: 떠 있는 장식을 바닥에서 띄우는 높이
      stages: {
        1: { props: ['arch', 'oak', 'pillar'], sky: { horizon: 0.35, zoom: 1.9, focusX: 0.5 }, haze: 0.25, propLift: 0,
          fogColor: [244, 230, 190], skyColor: [150, 185, 205], groundColor: [70, 80, 55], moteColor: [255, 236, 170] },
        2: { props: ['crag', 'deadtree', 'tower'], sky: { horizon: 0.93, zoom: 1.0, focusX: 0.5 }, haze: 0.45, propLift: 160,
          fogColor: [200, 212, 226], skyColor: [60, 72, 96], groundColor: [40, 50, 70], moteColor: [190, 220, 255] },
        3: { props: ['cypress', 'stump', 'toadstool'], sky: { horizon: 0.93, zoom: 1.0, focusX: 0.5 }, haze: 0.3, propLift: 0,
          fogColor: [196, 232, 204], skyColor: [130, 190, 165], groundColor: [36, 56, 36], moteColor: [190, 255, 190] },
        4: { props: ['boiler', 'retort', 'shelf'], sky: { horizon: 0.93, zoom: 1.0, focusX: 0.5 }, haze: 0.4, propLift: 0,
          fogColor: [240, 202, 142], skyColor: [90, 58, 32], groundColor: [80, 62, 44], moteColor: [255, 196, 110] },
        5: { props: ['arch', 'banner', 'pillar'], sky: { horizon: 0.93, zoom: 1.3, focusX: 0.75 }, haze: 0.4, propLift: 0,
          fogColor: [246, 206, 190], skyColor: [130, 100, 150], groundColor: [44, 56, 110], moteColor: [255, 206, 170] }
      }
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
        btn_arrow:       {}, // 오른쪽 화살표. 왼쪽은 css에서 뒤집는다
        btn_lobby_menu:      { slice: 112, width: 18 },
        panel_stage_card:    { slice: 100, width: 20 },
        panel_party_slot:    { slice: 140, width: 20 },
        panel_codex_tile:    { slice: 122, width: 14 },
        panel_summon_banner: { slice: 118, width: 22 },
        panel_quest_row:     { slice: 62, width: 16 },
        panel_result:        { slice: 106, width: 26 }
      },
      stageSkyPrefix: 'assets/backgrounds/bg_stage_', // 스테이지 카드 안 그림: + 번호 + _sky.png
      stageSkyY: { 3: '100%' }, // 카드에 보이는 그림의 세로 위치 (없으면 css의 40%). 3스테이지는 숲이 그림 맨 아래에 있다
      summonBanner: ['kasumi', 'camilla', 'aleksei'], // 소환 배너에 세우는 동료 (컷인 일러스트). 5성 3명 (2026-12-30 사용자 결정)
      // 소환 배너의 얼굴 [임시값]. zoom: 그림 폭 (칸 폭의 배율, 없으면 1.5). 원본에서 눈~턱을 다시 재서(카스미 128, 카밀라 118, 알렉세이 120px) 얼굴이 같은 크기로 보이게 정했다.
      // y: 얼굴 높이 (칸 높이의 비율, 얼굴 위치는 partners.js의 face), shiftX: 얼굴을 칸 가운데에서 옆으로 옮기는 정도 (칸 폭의 비율, +는 오른쪽)
      summonFace: { zoom: { kasumi: 1.38, camilla: 1.5, aleksei: 1.48 }, y: 0.34, shiftX: { kasumi: 0.04, aleksei: -0.08 } },
      summonSharpen: 0.12 // 소환 배너 그림의 선명도 [임시값]. 0이면 부드럽고, 크면 선이 거칠어진다 (PortraitFit)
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
