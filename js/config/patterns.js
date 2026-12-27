// 스테이지 1 ~ 5 보스 페이즈별 드로잉 궤적 데이터 (기획서 6.5)
// 노드 번호 (숫자패드 배치, 기획서 2026-12-10 변경):
//   7 8 9
//   4 5 6
//   1 2 3
// hpAbove: 보스 HP가 이 값보다 클 때 해당 페이즈가 활성화된다.
// 페이즈 구성 (2026-12-12 변경): 처음에는 여유로운 상태라 노드가 적고, 체력이 깎일수록 분노해 몸집을 키우며 노드가 늘어난다
//   (3 -> 5 -> 7노드, 최종 보스 4 -> 7 -> 9노드). 기믹은 P1부터 적용한다.
// shift: true 이면 피격 시 궤적을 3x3 안에서 평행이동한 위치도 함께 추첨한다. 프레임이 움직이는 2스테이지 이후 보스는 기본 적용
//   (골렘은 3x3 고정 필드이고 좌우 반전 결과와 겹치므로 제외).
// 시작 노드와 끝 노드가 같으면 닫힌(순환) 패턴으로 취급한다.
// title: 등장 연출 이름 카드의 별칭 (기획서 3.5). 오버로드 외에는 [임시값] (기획서 미정의)
// gimmick: 보스 기믹 (기획서 6.3). type: flipH(좌우 반전) / rotate90(좌/우 90° 회전) / flipChain(반전 연격) /
//   sideAssault(측면 강습 + 발톱 방어) / conceal(마도서 은폐: 3x3 가로줄·세로줄 하나를 통째로 가림),
//   everyHits: 페이즈별 발동 타격 주기 (0이면 기믹 없음)
//   concealHits: 은폐 유지 타격 수 / phaseTypes: 페이즈별 기믹 혼합 후보 (null이면 type, 발동마다 직전 기믹을 뺀 후보 중 무작위)
// teleport: true 이면 피격 이동을 순간이동으로 표시 (Balance.boss.teleport)
//   기믹은 발동 예고(Balance.boss.gimmickWarnSec) 후 적용되며, 페이즈 전환 시 원래 형태로 돌아간다.
(function (POF) {
  'use strict';

  POF.Patterns = {
    bosses: [
      {
        stage: '1', name: '골렘 타이탄', title: '폐허의 수호자', maxHp: 100, rewardGold: 100,
        structHV: true, // 구조물 선분 이미지가 가로·세로 2장
        phases: [
          { hpAbove: 65, name: 'ㅣ자', nodes: [7, 4, 1] },
          { hpAbove: 35, name: 'L자', nodes: [7, 4, 1, 2, 3] },
          { hpAbove: 0, name: 'ㄷ자', nodes: [9, 8, 7, 4, 1, 2, 3] }
        ],
        // 좌우 반전: 무게 중심을 반대쪽으로 옮기며 궤적 좌우 반전 (P1 ㅣ자는 왼쪽 세로줄 -> 오른쪽 세로줄)
        // [임시값] 타격 횟수는 보스전 전체 누적, 2타마다 발동
        gimmick: { type: 'flipH', everyHits: [2, 2, 2] }
      },
      {
        stage: '2', name: '스톰 와이번', title: '폭풍의 비룡', maxHp: 120, rewardGold: 150,
        idleImage: '_extra_wingspread', // 날개를 편 그림을 기본 모습으로 쓴다 (2026-12-27 사용자 요청)
        // 궤적 평행이동 배치: 3x3 안에서 궤적을 밀 수 있는 위치도 함께 추첨 (낙뢰 3줄, 활공 위/아래, Z자는 꽉 차서 고정)
        shift: true,
        phases: [
          { hpAbove: 80, name: '낙뢰', nodes: [8, 5, 2] },
          { hpAbove: 40, name: '활공', nodes: [4, 7, 8, 9, 6] },
          { hpAbove: 0, name: '번개 Z자', nodes: [7, 8, 9, 5, 1, 2, 3] }
        ],
        assaultStyle: 'dive', // 옆이 아니라 위로 솟구쳐 사라진 뒤 대각선으로 급강하한다 (2026-12-27 사용자 요청)
        // 측면 강습: 화면 밖 이탈 후 반대쪽 진입 + 발톱 방어 (Balance.boss.sideAssault). 방어는 체력 변화 없음
        // [임시값] 타격 횟수는 보스전 전체 누적, 3타마다 발동
        gimmick: { type: 'sideAssault', everyHits: [3, 3, 3] }
      },
      {
        stage: '3', name: '스파이더 퀸', title: '독늪의 여왕', maxHp: 180, rewardGold: 200,
        shift: true, // 궤적 평행이동 배치 (2스테이지 이후 보스 기본 적용)
        phases: [
          { hpAbove: 120, name: '독니', nodes: [1, 5, 9] },
          { hpAbove: 60, name: '다리', nodes: [4, 5, 6, 3, 2] },
          { hpAbove: 0, name: '오각 거미줄', nodes: [8, 4, 1, 2, 3, 6, 8] }
        ],
        // 매달려 회전: 원래 형태에서 좌/우 90° 중 무작위 회전, 회전 상태에서 다시 발동하면 원래 형태로 복귀 (180° 없음)
        // [임시값] 타격 횟수는 보스전 전체 누적, 3타마다 발동
        gimmick: { type: 'rotate90', everyHits: [3, 3, 3] }
      },
      {
        stage: '4', name: '키메라 비스트', title: '금단의 실험체', maxHp: 270, rewardGold: 250,
        shift: true, // 궤적 평행이동 배치 (2스테이지 이후 보스 기본 적용)
        leap: true,  // 피격 이동을 포물선 도약으로 표시 (Balance.boss.leap)
        phases: [
          { hpAbove: 180, name: '심장 박동', nodes: [4, 5, 9] },
          { hpAbove: 90, name: '갈고리 발톱', nodes: [7, 8, 9, 6, 3] },
          { hpAbove: 0, name: '연속 도약 N자', nodes: [1, 4, 7, 5, 3, 6, 9] }
        ],
        dualStruct: true, // 두 번째 구조물(뱀) 이미지를 함께 불러온다
        // 쌍두 공격 (2026-12-27 사용자 결정, 반전 연격을 대체): 화면 밖으로 사라진 뒤 사슬 궤적과 뱀 궤적이 겹쳐 나온다.
        //   밧줄 하나 안에 둘 다 이어야 막는다. 순서·방향 자유 (Balance.boss.dualAssault)
        // [임시값] 타격 횟수는 보스전 전체 누적, 3타마다 발동
        gimmick: { type: 'dualAssault', everyHits: [3, 3, 3] }
      },
      {
        stage: '5', name: '아케인 오버로드', title: '공허의 군주', maxHp: 375, rewardGold: 350,
        shift: true,    // 궤적 평행이동 배치 (2스테이지 이후 보스 기본 적용)
        teleport: true, // 피격 시 필드 곳곳으로 순간이동 (기획서 6.3)
        phases: [
          { hpAbove: 250, name: '왜곡 코어', nodes: [7, 5, 3, 6] },
          { hpAbove: 125, name: '마도서 펼침 M자', nodes: [1, 4, 7, 5, 9, 6, 3] },
          { hpAbove: 0, name: '나선 마법진', nodes: [7, 8, 9, 6, 3, 2, 1, 4, 5] }
        ],
        // 마도서 은폐 + 종합 (2026-12-12 사용자 결정): 노드만 가리지 않고 3x3 가로줄 또는 세로줄 하나를 통째로 가린다.
        //   은폐는 2타 유지 (사용자 결정). P3는 1~4스테이지 기믹 + 은폐를 무작위 혼합 (직전 기믹 제외)
        // 최종 보스답게 빠르게 (2026-12-27 사용자 요청): 예고가 짧고, 예고 중에도 입력을 받고 시간이 흐른다.
        warnSec: 0.6,    // [임시값] 기믹 예고 시간 (다른 보스는 Balance.boss.gimmickWarnSec)
        openWarn: true,  // true면 예고 중 입력 잠금·타이머 정지를 하지 않는다
        // 두 기믹을 따로 센다 (2026-12-27 사용자 결정): assaultEvery타마다 공허 균열(대각선 공격), everyHits타마다 은폐·혼합 기믹.
        //   겹치는 타격(6타째 등)에는 균열을 막은 직후 다른 기믹이 이어진다. 횟수는 보스전 전체 누적이고 은폐·연격 중에도 센다.
        assaultStyle: 'rift',                       // 발톱 대신 공허 균열, 미끄러지지 않고 사라졌다 나타난다
        assaultExitSec: 0.25, assaultEnterSec: 0.35, // [임시값] 자주 나오므로 다른 보스(Balance.boss.sideAssault)보다 짧게
        // [임시값] 반전 연격 구간 3타
        gimmick: {
          type: 'conceal', everyHits: [3, 3, 3], assaultEvery: 2, concealHits: 2, chainHits: 3,
          phaseTypes: [null, null, ['conceal', 'flipH', 'rotate90', 'flipChain']]
        }
      }
    ]
  };
})(window.POF = window.POF || {});
