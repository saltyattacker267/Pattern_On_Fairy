// 동료 페어리 데이터 (기획서 5장) 및 테스트 편성
// - backHead: 전투 백뷰 이미지에서 머리 위치 비율 (게이지 완충 ON! 표시 위치). _left(왼쪽을 보는) 이미지 기준,
//   _right 이미지는 좌우 반전본이므로 x를 1 - x로 쓴다.
// - gaugeCells: 에너지 게이지 칸 수. 게이지 최대치 = 칸 수 x Balance.combo.cellPoints (6칸 120, 8칸 160).
//   타격 점수는 동료 공통이므로 칸 수가 많을수록 완충이 느리다.
//   (2026-12-12 사용자 결정: 1타 = n점 x 버프, 예) 카스미 6칸, 비요른 4칸. 수치는 [임시값])
// - card: 컷인 일러스트(cutin_[id].png)에서 세로 패널로 잘라 쓸 영역. cx는 이미지 가로 비율(크롭 중심),
//   top·height는 이미지 세로 비율. 가로 폭은 패널 비율에 맞춰 자동 계산. faceY: 얼굴 중심 세로 비율 (패시브 서브 컷인 얼굴 크롭)
// - color: 패널 테두리·에너지 게이지 색 (기획서 5장 동료 상징색)
// - active: 액티브 스킬 (게이지 완충 시 플릭/스킬 키로 발동, 쿨타임 없음, label은 컷인 표시)
//     execute: 단일 적 즉사, 보스는 bossDamage 고정 피해 / slashBuff: sec초간 일반 참격 추가 피해 +add
// - passive: 패시브 (발동 시 화면 구석 서브 컷인, label 표시)
//     missShield: 스테이지마다 오입력(Miss) count회 완전 무효화 / critAfterSkill: 본인 스킬 직후 첫 일반 참격 치명타 확정
// - party: 테스트 편성 (편성 화면 미구현). 2026-12-12 사용자 승인: 뒷모습 이미지가 있는 카스미 + 비요른
(function (POF) {
  'use strict';

  POF.Partners = {
    list: {
      kasumi: {
        id: 'kasumi', name: '카스미', color: '#B36BFF', gaugeCells: 6, card: { cx: 0.56, top: 0.10, height: 0.62, faceY: 0.225 }, backHead: { x: 0.39, y: 0.08 },
        active: { type: 'execute', bossDamage: 2.0, label: '단일 즉사' },
        passive: { type: 'missShield', count: 1, label: '실수 무효' }
      },
      bjorn: {
        id: 'bjorn', name: '비요른', color: '#FF5A3A', gaugeCells: 8, // [임시값] 4칸은 버프(5초) 중에 다시 차서 연속 발동 → 8칸 (2026-12-13 실기기 피드백)
        card: { cx: 0.548, top: 0.10, height: 0.62, faceY: 0.267 }, backHead: { x: 0.48, y: 0.15 },
        active: { type: 'slashBuff', add: 0.5, sec: 5.0, label: '참격 강화' },
        passive: { type: 'critAfterSkill', label: '확정 치명타' }
      }
    },
    party: ['kasumi', 'bjorn']
  };
})(window.POF = window.POF || {});
