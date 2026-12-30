// 아티팩트 데이터 (기획서 2.1). 계정 공용 장비 5슬롯 (2026-12-13 사용자 결정: 주인공 의상 부위 → 요정 아티팩트)
// - 슬롯마다 주옵션이 다르다: 요정왕의 왕관(최대 HP) / 의장검(공격력) / 펜던트(치명타 확률) / 요정 가루 주머니(에너지 효율) / 반딧불 랜턴(최대 HP)
// - 등급 3개: 일반(부옵션 0) / 고급(부옵션 1) / 희귀(부옵션 2)
// - 밸런스는 보수적으로 (2026-12-13 사용자 승인): 공격력은 의장검 주옵션에서만 오른다 (5 → 최대 11, 2026-12-27 하향)
// - 부옵션 풀: 최대 HP +5, 치명타 +5~10%, 에너지 효율 +10~20%
//   공격력은 부옵션에서 제외, 열정 효율은 피버(무한 모드 전용) 수치라 제외 (2026-12-13 사용자 결정)
// - 수치는 step 단위로 굴린다 (HP 5, 공격력 1, 퍼센트 옵션은 1% 단위)
(function (POF) {
  'use strict';

  POF.EquipmentData = {
    // 능력치 표시 (pct: 퍼센트로 표시, 저장값은 비율 0.13 = 13%), step: 수치 굴림 단위
    stats: {
      maxHp: { name: '최대 HP', pct: false, step: 5 },
      attack: { name: '공격력', pct: false, step: 1 },
      crit: { name: '치명타 확률', pct: true, step: 0.01 },
      energyEff: { name: '에너지 획득 효율', pct: true, step: 0.01 }
    },
    statOrder: ['maxHp', 'attack', 'crit', 'energyEff'],

    // 그림은 iconPrefix + 아이디 + .png. 부위마다 1장이고 등급은 칸의 테두리와 바탕색으로 구분한다 (2026-12-29 사용자 결정)
    // iconScale: 칸 폭 대비 그림 폭. 그림 파일은 끝단 기준으로 상하좌우 여백이 같고, 칸 한가운데에 놓는다.
    //   같은 배율로 칸에 꽉 맞춘다. 줄이면 그림이 자글거린다. 주머니만 칸을 꽉 채워 보여 조금 줄였다 (2026-12-30 사용자 결정)
    iconPrefix: 'assets/ui/ui_icon_',
    parts: [
      { id: 'crown', name: '요정왕의 왕관', main: 'maxHp', iconScale: 0.92 },
      { id: 'sword', name: '의장검', main: 'attack', iconScale: 0.92 },
      { id: 'pendant', name: '펜던트', main: 'crit', iconScale: 0.92 },
      { id: 'pouch', name: '요정 가루 주머니', main: 'energyEff', iconScale: 0.8 },
      { id: 'lantern', name: '반딧불 랜턴', main: 'maxHp', iconScale: 0.92 }
    ],

    // color: 테두리, bg: 칸 바탕 [가운데, 가장자리]
    // main: 주옵션 능력치별 [최소, 최대], sellGem: [임시값] 판매가 (Gem, 2026-12-13 골드 폐지)
    grades: [
      { name: '일반', color: '#A8ADB5', bg: ['#5C606C', '#24262E'], subCount: 0, sellGem: 2,
        main: { maxHp: [5, 5], attack: [0, 0], crit: [0.05, 0.05], energyEff: [0.10, 0.10] } },
      { name: '고급', color: '#4DA3FF', bg: ['#2C5FA0', '#10243F'], subCount: 1, sellGem: 5,
        main: { maxHp: [5, 5], attack: [2, 3], crit: [0.05, 0.10], energyEff: [0.10, 0.20] } },
      { name: '희귀', color: '#B66BFF', bg: ['#7440A8', '#2A1444'], subCount: 2, sellGem: 20,
        main: { maxHp: [10, 10], attack: [4, 6], crit: [0.10, 0.15], energyEff: [0.20, 0.30] } }
    ],

    // 부옵션 풀 (한 아티팩트 안에서 같은 옵션은 중복되지 않고, 주옵션과 같은 능력치도 붙지 않는다)
    subPool: [
      { stat: 'maxHp', min: 5, max: 5 },
      { stat: 'crit', min: 0.05, max: 0.10 },
      { stat: 'energyEff', min: 0.10, max: 0.20 }
    ],

    dropWeights: [70, 25, 5],  // [임시값] 스테이지 클리어 시 아티팩트 1개, 등급 확률 일반/고급/희귀 (%)
    inventoryMax: 100          // 인벤토리 칸 수 (장착 중인 아티팩트 제외)
  };
})(window.POF = window.POF || {});
