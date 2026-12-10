// 스테이지 1 ~ 5 보스 페이즈별 드로잉 궤적 데이터 (기획서 6.5)
// 노드 번호 (숫자패드 배치, 기획서 2026-12-10 변경):
//   7 8 9
//   4 5 6
//   1 2 3
// hpAbove: 보스 HP가 이 값보다 클 때 해당 페이즈가 활성화된다.
// 시작 노드와 끝 노드가 같으면 닫힌(순환) 패턴으로 취급한다.
(function (POF) {
  'use strict';

  POF.Patterns = {
    bosses: [
      {
        stage: '1', name: '골렘 타이탄', maxHp: 5.0, rewardGold: 100,
        phases: [
          { hpAbove: 3.5, name: 'ㄷ자', nodes: [9, 8, 7, 4, 1, 2, 3] },
          { hpAbove: 1.5, name: 'L자', nodes: [7, 4, 1, 2, 3] },
          { hpAbove: 0.0, name: 'ㅡ자 심핵', nodes: [4, 5, 6] }
        ]
      },
      {
        stage: '2', name: '스톰 와이번', maxHp: 8.0, rewardGold: 150,
        phases: [
          { hpAbove: 5.5, name: '번개 Z자', nodes: [7, 8, 9, 5, 1, 2, 3] },
          { hpAbove: 2.5, name: '활공', nodes: [4, 7, 8, 9, 6] },
          { hpAbove: 0.0, name: '낙뢰', nodes: [8, 5, 2] }
        ]
      },
      {
        stage: '3', name: '스파이더 퀸', maxHp: 12.0, rewardGold: 200,
        phases: [
          { hpAbove: 8.0, name: '오각 거미줄', nodes: [8, 4, 1, 2, 3, 6, 8] },
          { hpAbove: 4.0, name: '다리', nodes: [4, 5, 6, 3, 2] },
          { hpAbove: 0.0, name: '독니', nodes: [1, 5, 9] }
        ]
      },
      {
        stage: '4', name: '키메라 비스트', maxHp: 18.0, rewardGold: 250,
        phases: [
          { hpAbove: 12.0, name: '연속 도약 N자', nodes: [1, 4, 7, 5, 3, 6, 9] },
          { hpAbove: 6.0, name: '갈고리 발톱', nodes: [7, 8, 9, 6, 3] },
          { hpAbove: 0.0, name: '심장 박동', nodes: [4, 5, 9] }
        ]
      },
      {
        stage: '5', name: '아케인 오버로드', maxHp: 25.0, rewardGold: 350,
        phases: [
          { hpAbove: 17.0, name: '나선 마법진', nodes: [7, 8, 9, 6, 3, 2, 1, 4, 5] },
          { hpAbove: 8.0, name: '마도서 펼침 M자', nodes: [1, 4, 7, 5, 9, 6, 3] },
          { hpAbove: 0.0, name: '왜곡 코어', nodes: [7, 5, 3, 6] }
        ]
      }
    ]
  };
})(window.POF = window.POF || {});
