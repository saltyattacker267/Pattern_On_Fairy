// 스테이지 1 ~ 5 일반 / 중갑·암살 / 강습 몬스터 데이터 (기획서 6.2 ~ 6.5)
// - grid: 스테이지 필드 그리드 (열 x 행). 몬스터는 3x3 칸을 차지한다.
// - grade: Balance.grades 키 (normal / armored / assassin / assault)
// - maxHp: 기획서 6.5 밸런스 테이블 (피해·체력은 정수 단위, 2026-12-27 사용자 결정: 이전의 10배)
// - attackDamage: [임시값] 그 스테이지의 모든 적이 주는 피해. 일반 전투는 조금 쉬워도 된다 (2026-12-27 사용자 결정)
// - forms: 폼별 노드 대형 (기획서 6.1 무리 대형). 노드마다 소형 몬스터 1마리가 서며,
//   배열 순서는 그을 순서가 아니다 (순서 무관 판정). 노드 번호는 patterns.js와 같은 숫자패드 배치.
// - formation: 고정 forms 대신 무작위 대형을 쓰는 몬스터의 프로필 키 (Balance.stage.formations, FormationGen)
// - gimmick: 강습 몬스터의 보스 기믹 예습 { type, everyHits }. 변환해도 같은 대칭 대형은 추첨에서 빠진다.
// 보스는 patterns.js의 bosses[같은 인덱스]를 사용한다.
(function (POF) {
  'use strict';

  POF.Monsters = {
    stages: [
      {
        stage: '1', region: '이끼 덮인 고성 정원', attackDamage: 5, grid: { cols: 3, rows: 3 },
        normal: {
          id: 'moss_pebble', name: '모스 페블', grade: 'normal', maxHp: 5,
          formation: 'normal'
        },
        elite: {
          id: 'gargoyle_sentinel', name: '가고일 센티넬', grade: 'armored', maxHp: 15,
          formation: 'armored'
        },
        assault: {
          id: 'mossthorn_boar', name: '이끼뿔 멧돼지', grade: 'assault', maxHp: 15,
          formation: 'assault',
          // 보스 기믹 예습 (기획서 6.3): 골렘 좌우 반전. [임시값] HP 15(3타) 기준 2타 후 1회 발동
          gimmick: { type: 'flipH', everyHits: 2 }
        }
      },
      {
        stage: '2', region: '뇌운의 절벽 섬', attackDamage: 6, grid: { cols: 4, rows: 3 },
        normal: {
          id: 'spark_bat', name: '스파크 박쥐', grade: 'normal', maxHp: 10,
          formation: 'normal'
        },
        elite: {
          id: 'storm_harpy', name: '폭풍 하피', grade: 'assassin', maxHp: 15,
          formation: 'assassin'
        },
        assault: {
          id: 'thunder_griffon', name: '썬더 그리폰', grade: 'assault', maxHp: 25,
          formation: 'assault',
          // 보스 기믹 예습 (기획서 6.3): 와이번 측면 강습. 반대편으로 즉시 돌진 후 발톱 방어 [임시값] 2타마다
          gimmick: { type: 'sideAssault', everyHits: 2 }
        }
      },
      {
        stage: '3', region: '독안개 늪', attackDamage: 6, grid: { cols: 4, rows: 3 },
        normal: {
          id: 'toadstool_mite', name: '독버섯 진드기', grade: 'normal', maxHp: 15,
          formation: 'normal'
        },
        elite: {
          id: 'shadow_mantis', name: '그림자 사마귀', grade: 'assassin', maxHp: 25,
          formation: 'assassin'
        },
        assault: {
          id: 'bog_jumper', name: '늪 도약거미', grade: 'assault', maxHp: 35,
          formation: 'assault',
          // 스파이더 퀸 90° 회전 예습: 2타마다 현재 대형을 좌/우 90° 무작위 회전 위치로 즉시 이동 [임시값]
          gimmick: { type: 'rotate90', everyHits: 2 }
        }
      },
      {
        stage: '4', region: '버려진 연금술 공방', attackDamage: 7, grid: { cols: 5, rows: 4 },
        normal: {
          id: 'lab_rat', name: '실험체 쥐', grade: 'normal', maxHp: 18,
          formation: 'normal'
        },
        elite: {
          id: 'homunculus_guard', name: '호문쿨루스 갑주병', grade: 'armored', maxHp: 32,
          formation: 'armored'
        },
        assault: {
          id: 'twin_hound', name: '쌍두 사냥개', grade: 'assault', maxHp: 40,
          formation: 'assault',
          // 키메라 반전 연격 예습: 2타마다 반전 대형으로 즉시 이동 후, 이어지는 chainHits 타격도 타격마다 반전 [임시값]
          gimmick: { type: 'flipChain', everyHits: 2, chainHits: 2 }
        }
      },
      {
        stage: '5', region: '공허에 잠긴 요정 왕궁', attackDamage: 7, grid: { cols: 6, rows: 4 },
        normal: {
          id: 'page_imp', name: '페이지 임프', grade: 'normal', maxHp: 22,
          formation: 'normal'
        },
        elite: {
          id: 'void_wraith', name: '공허 갑주 망령', grade: 'armored', maxHp: 40,
          formation: 'armored'
        },
        assault: {
          id: 'void_bug', name: '보이드 버그', grade: 'assault', maxHp: 50,
          formation: 'assault',
          // 오버로드 은폐 예습: 2타마다 대형의 가로줄 또는 세로줄 하나를 미리 보여준 뒤 공허 안개로 2타 동안 가림 [임시값]
          gimmick: { type: 'conceal', everyHits: 2, concealHits: 2 }
        }
      }
    ]
  };
})(window.POF = window.POF || {});
