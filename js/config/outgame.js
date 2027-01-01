// 아웃게임 재화·피로도·퀘스트·소환 데이터 (기획서 2.1 ~ 2.3, 2026-12-13 사용자 결정)
// - 재화는 Gem 하나 (골드 폐지). 획득처: 스테이지 클리어, 퀘스트, 아티팩트 판매
// - 피로도: 최대치 미만일 때만 자연 회복, 클리어 성공 시에만 소모
(function (POF) {
  'use strict';

  POF.Outgame = {
    // 빌드 종류: 'test' (테스트 빌드: 설정에 퀘스트 초기화 버튼) / 'proto' (프로토 빌드: 일일·주간 퀘스트를 모두 받으면 즉시 다시 시작)
    build: 'test',

    // 아티팩트·소환 확률표: 'proto' 프로토타입용 (넉넉함) / 'release' 정식 출시용 (짬). 출시 전에 'release'로 바꾼다 (2026-12-31 사용자 결정)
    // 표는 EquipmentData.dropRates와 아래 summon.tables에 있다
    rateSet: 'proto',

    gem: {
      start: 5000,     // 시작 지급 (기획서 2.1)
      clear: 50        // [임시값] 스테이지 클리어 보상
    },

    stamina: {
      max: 240,          // 최대치. 이 값 이상이면 자연 회복하지 않는다
      regenSec: 360,     // 6분당 1 회복
      clearCost: 20,     // 스테이지 클리어 성공 시 소모 (패배·포기는 소모 없음). 남은 피로도가 이보다 적으면 출전 불가
      start: 10000       // [프로토타입] 시작값 (최대치 초과 허용)
    },

    // 퀘스트 (type: attend 출석 / clear 스테이지 클리어 / kill 몬스터 처치 / item 아티팩트 획득 수 / dailyAll 일일 퀘스트 모두 완료 횟수)
    // 일일은 매일 자정, 주간은 매주 월요일 0시(기기 시간)에 초기화
    quests: {
      daily: [
        { id: 'attend', name: '오늘의 출석 체크', type: 'attend', goal: 1, gem: 100 },
        { id: 'clear3', name: '스테이지 3회 클리어', type: 'clear', goal: 3, gem: 100 },
        { id: 'kill30', name: '몬스터 30마리 처치', type: 'kill', goal: 30, gem: 100 },
        { id: 'item1', name: '아티팩트 1개 획득', type: 'item', goal: 1, gem: 50 } // 재화를 쓰는 '소환 1회'에서 바꿈 (2026-12-31 사용자 결정)
      ],
      dailyBonusGem: 150,  // 일일 퀘스트 보상을 모두 받으면 받을 수 있는 보너스
      weekly: [
        { id: 'clear15', name: '스테이지 15회 클리어', type: 'clear', goal: 15, gem: 300 },
        { id: 'kill200', name: '몬스터 200마리 처치', type: 'kill', goal: 200, gem: 300 },
        { id: 'daily5', name: '일일 퀘스트 모두 완료 5회', type: 'dailyAll', goal: 5, gem: 500 }
      ]
    },

    // 무한 전투 시즌 보상 (2026-12-30 사용자 결정): 한 판에 every마리씩 넘을 때마다 gem을 받을 수 있다 (기록 보기에서 눌러 받는다).
    // 10마리 단위로 100마리까지 (2026-12-31 사용자 결정: 난이도가 올라 20마리 단위에서 낮춤)
    // 단계마다 한 시즌에 한 번. 시즌은 매월 1일에 바뀐다 (기기 시간 기준)
    season: { every: 10, steps: 10, gem: 200 },

    // 통합 소환 (페어리 + 아티팩트). Gem 사용
    // 5성 5 → 2%, 4성 20 → 23% (2027-01-01 사용자 결정: 50회 천장이 의미 있게)
    summon: {
      cost1: 100,
      cost10: 1000,
      pity: 50,   // 천장: 이 횟수째까지 5성 페어리가 없으면 확정
      // 1회 확률 (가중치 %). sure: 10회 소환 보장 대상 (4성 이상 페어리만, 2026-12-31 사용자 결정: 아티팩트는 스테이지에서도 얻는다), high: 고급 결과 연출
      // 아티팩트 grade: 3 전설 / 2 영웅 / 1 희귀. 일반은 나오지 않는다 (2026-12-31 사용자 결정)
      tables: {
        proto: [
          { kind: 'partner', grade: 5, weight: 2, high: true, sure: true },
          { kind: 'partner', grade: 4, weight: 23, high: true, sure: true },
          { kind: 'artifact', grade: 3, weight: 3, high: true }, // 시작 Gem으로 바로 50회를 뽑을 수 있어 6에서 낮춤 (2026-12-31 사용자 결정)
          { kind: 'artifact', grade: 2, weight: 23, high: false },
          { kind: 'artifact', grade: 1, weight: 49, high: false }
        ],
        release: [
          { kind: 'partner', grade: 5, weight: 2, high: true, sure: true },
          { kind: 'partner', grade: 4, weight: 23, high: true, sure: true },
          { kind: 'artifact', grade: 3, weight: 3, high: true },
          { kind: 'artifact', grade: 2, weight: 10, high: false },
          { kind: 'artifact', grade: 1, weight: 62, high: false }
        ]
      },
      logMax: 300,     // 소환 기록 보관 수 (오래된 것부터 지운다)
      logPerPage: 10   // 소환 기록 창 한 쪽에 보이는 수
    }
  };
})(window.POF = window.POF || {});
