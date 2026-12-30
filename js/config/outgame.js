// 아웃게임 재화·피로도·퀘스트·소환 데이터 (기획서 2.1 ~ 2.3, 2026-12-13 사용자 결정)
// - 재화는 Gem 하나 (골드 폐지). 획득처: 스테이지 클리어, 퀘스트, 아티팩트 판매
// - 피로도: 최대치 미만일 때만 자연 회복, 클리어 성공 시에만 소모
(function (POF) {
  'use strict';

  POF.Outgame = {
    // 빌드 종류: 'test' (테스트 빌드: 설정에 퀘스트 초기화 버튼) / 'proto' (프로토 빌드: 일일·주간 퀘스트를 모두 받으면 즉시 다시 시작)
    build: 'test',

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

    // 퀘스트 (type: attend 출석 / clear 스테이지 클리어 / kill 몬스터 처치 / summon 소환 횟수 / dailyAll 일일 퀘스트 모두 완료 횟수)
    // 일일은 매일 자정, 주간은 매주 월요일 0시(기기 시간)에 초기화
    quests: {
      daily: [
        { id: 'attend', name: '오늘의 출석 체크', type: 'attend', goal: 1, gem: 100 },
        { id: 'clear3', name: '스테이지 3회 클리어', type: 'clear', goal: 3, gem: 100 },
        { id: 'kill30', name: '몬스터 30마리 처치', type: 'kill', goal: 30, gem: 100 },
        { id: 'summon1', name: '소환 1회', type: 'summon', goal: 1, gem: 50 }
      ],
      dailyBonusGem: 150,  // 일일 퀘스트 보상을 모두 받으면 받을 수 있는 보너스
      weekly: [
        { id: 'clear15', name: '스테이지 15회 클리어', type: 'clear', goal: 15, gem: 300 },
        { id: 'kill200', name: '몬스터 200마리 처치', type: 'kill', goal: 200, gem: 300 },
        { id: 'daily5', name: '일일 퀘스트 모두 완료 5회', type: 'dailyAll', goal: 5, gem: 500 }
      ]
    },

    // 무한 전투 시즌 보상 (2026-12-30 사용자 결정): 한 판에 every마리씩 넘을 때마다 gem을 받을 수 있다 (기록 보기에서 눌러 받는다).
    // 단계마다 한 시즌에 한 번. 시즌은 매월 1일에 바뀐다 (기기 시간 기준)
    season: { every: 20, steps: 10, gem: 200 },

    // 통합 소환 (페어리 + 아티팩트). Gem 사용
    summon: {
      cost1: 100,
      cost10: 1000,
      pity: 50,   // 천장: 이 횟수째까지 5성 페어리가 없으면 확정
      // 1회 확률 (가중치 %). high: 10회 소환 보장 대상(4성 이상)
      table: [
        { kind: 'partner', grade: 5, weight: 5, high: true },
        { kind: 'partner', grade: 4, weight: 20, high: true },
        { kind: 'artifact', grade: 2, weight: 10, high: true },   // 희귀 아티팩트 (4성급)
        { kind: 'artifact', grade: 1, weight: 30, high: false },
        { kind: 'artifact', grade: 0, weight: 35, high: false }
      ]
    }
  };
})(window.POF = window.POF || {});
