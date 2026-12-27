// 동료 페어리 데이터 (기획서 5장) 및 테스트 편성
// - backHead: 전투 백뷰 이미지에서 머리 위치 비율 (게이지 완충 ON! 표시 위치). _left(왼쪽을 보는) 이미지 기준,
//   _right 이미지는 좌우 반전본이므로 x를 1 - x로 쓴다.
// - gaugeCells: 에너지 게이지 칸 수. 게이지 최대치 = 칸 수 x Balance.combo.cellPoints (6칸 120, 8칸 160).
//   타격 점수는 동료 공통이므로 칸 수가 많을수록 완충이 느리다.
//   (2026-12-12 사용자 결정: 1타 = n점 x 버프, 예) 카스미 6칸, 비요른 4칸. 수치는 [임시값])
// - card: 컷인 일러스트(cutin_[id].png)에서 세로 패널로 잘라 쓸 영역. cx는 이미지 가로 비율(크롭 중심),
//   top·height는 이미지 세로 비율. 가로 폭은 패널 비율에 맞춰 자동 계산. faceY: 얼굴 중심 세로 비율 (패시브 서브 컷인 얼굴 크롭)
// - color: 패널 테두리·에너지 게이지 색 (기획서 5장 동료 상징색)
// - active: 액티브 스킬 (게이지 완충 시 패널 터치/스킬 키로 발동, 쿨타임 없음, label은 컷인 표시)
//     halve: 적의 현재 체력 x hpPct 피해 (최소 공격력 x minPct), 보스는 공격력 x bossPct 피해 / slashBuff: sec초간 일반 참격마다 공격력 x addPct 추가 피해
//     피해를 주는 스킬은 공격력 비율로, 회복·시간·횟수는 고정값으로 둔다 (2026-12-27 사용자 결정)
// - passive: 패시브 (발동 시 화면 구석 서브 컷인, label 표시)
//     missShield: 스테이지마다 오입력(Miss) count회 완전 무효화 (무한 전투는 보스를 잡을 때마다 다시 채움) / critAfterSkill: 본인 스킬 직후 첫 일반 참격 치명타 확정
// - growth: 돌파로 커지는 수치 (skill: active/passive, key, fmt: pct 비율 / sec 시간, label: 돌파 창 표시). 여기 없는 수치는 고정
//     위에 적힌 active·passive 수치는 2돌파 기준이다 (js/core/Breakthrough.js)
// - party: 기본 편성 (저장된 편성이 없을 때). 편성 화면에서 바꾼 편성은 SaveData에 저장된다. 2026-12-12 사용자 승인: 뒷모습 이미지가 있는 카스미 + 비요른
(function (POF) {
  'use strict';

  POF.Partners = {
    // 동료 돌파 (기획서 2.4, 2026-12-27 사용자 확정: 0돌파 80% / 2돌파 100% / 5돌파 130%)
    breakthrough: {
      max: 5,
      cost: 1,                      // 돌파 1회에 드는 영혼석
      baseMult: 0.8,
      perLevel: 0.1,
      energyBase: -0.10,            // 에너지 획득 효율: 0돌파 90%, 단계마다 +5%
      energyPerLevel: 0.05,
      refundGem: { 4: 20, 5: 100 }  // 최대 돌파분을 넘은 중복 획득 환급 (등급별)
    },
    list: {
      kasumi: {
        id: 'kasumi', name: '카스미', color: '#B36BFF', gaugeCells: 6, card: { cx: 0.56, top: 0.10, height: 0.62, faceY: 0.225 }, backHead: { x: 0.39, y: 0.08 },
        active: { type: 'halve', hpPct: 0.5, minPct: 4.0, bossPct: 4.0, label: '체력 절반' },
        passive: { type: 'missShield', count: 1, label: '실수 무효' },
        // 현재 체력 절반(hpPct)은 고정 (2026-12-27 사용자 결정)
        growth: [
          { skill: 'active', key: 'minPct', fmt: 'pct', label: '최소 피해' },
          { skill: 'active', key: 'bossPct', fmt: 'pct', label: '보스 피해' }
        ]
      },
      bjorn: {
        id: 'bjorn', name: '비요른', color: '#FF5A3A', gaugeCells: 7, // [임시값] 4칸은 버프(5초) 중에 다시 차서 연속 발동 → 8칸 (2026-12-13 실기기 피드백) → 7칸 (2026-12-27 밸런스 점검)
        card: { cx: 0.548, top: 0.10, height: 0.62, faceY: 0.267 }, backHead: { x: 0.48, y: 0.15 },
        active: { type: 'slashBuff', addPct: 1.0, sec: 5.0, label: '참격 강화' },
        passive: { type: 'critAfterSkill', label: '확정 치명타' },
        growth: [
          { skill: 'active', key: 'addPct', fmt: 'pct', label: '추가 피해' },
          { skill: 'active', key: 'sec', fmt: 'sec', label: '지속 시간' }
        ]
      }
    },
    party: ['kasumi', 'bjorn'],

    // 동료 도감 (기획서 5장, 11인). 등급은 임시 (2026-12-13: 스킬 연출에 공을 들인 동료 = 5성).
    // list에 전투 데이터가 있는 동료만 편성할 수 있다 (나머지는 스킬 미구현 = 준비 중).
    // 설명의 {이름}은 돌파 단계에 맞는 수치로 바꿔 보여 준다 (growth의 key).
    // card가 없으면 기본 크롭 (cx 0.5, faceY 0.22).
    catalog: [
      { id: 'kasumi', name: '카스미', grade: 5, color: '#B36BFF', element: '심연',
        active: '적의 현재 체력 절반 피해, 최소 공격력의 {minPct} (보스는 공격력의 {bossPct} 피해)', passive: '오입력(Miss) 피해 최초 1회 완전 무효화 (무한 전투는 보스를 잡을 때마다 다시 충전)' },
      { id: 'ada', name: '에이다', grade: 5, color: '#FFC83D', element: '시간',
        active: '스테이지 타이머 즉시 +5.0초', passive: '엘리트 및 보스 등장 시 스테이지 타이머 +2.0초' },
      { id: 'bjorn', name: '비요른', grade: 4, color: '#FF5A3A', element: '화염',
        active: '{sec}간 일반 참격마다 공격력의 {addPct} 추가 피해', passive: '스킬 직후 첫 일반 참격 치명타 확률 100%' },
      { id: 'roxana', name: '록사나', grade: 4, color: '#FF7EB6', element: '관통',
        active: '공격력의 200% 즉발 관통 피해', passive: '적 체력 50% 이하 시 플레이어 치명타 확률 +30%' },
      { id: 'camilla', name: '카밀라', grade: 4, color: '#C2364F', element: '흡혈',
        active: '공격력의 100% 피해 및 체력 5 회복', passive: '5.0초마다 체력 5 자동 회복' },
      { id: 'catalina', name: '카탈리나', grade: 4, color: '#6EC8FF', element: '질풍',
        active: '공격력의 100% 피해 + 다음 드로잉 유효 판정 시간 2배', passive: '콤보 단절 시 누적 콤보 50% 보존' },
      { id: 'aias', name: '아이아스', grade: 4, color: '#9AA7B8', element: '수호',
        active: '공격력의 100% 피해 + 0.5초 기절', passive: 'HP 0 도달 시 체력 5로 생존 및 2.0초 무적 배리어 (전투당 1회, 무한 전투는 보스를 잡을 때마다 다시 충전)' },
      { id: 'eirin', name: '에이린', grade: 4, color: '#5ED17A', element: '치유',
        active: '체력 10 즉시 회복', passive: '전투 개시 시 1회 피격 방어 실드 부여 (무한 전투는 보스를 잡을 때마다 다시 충전)' },
      { id: 'scheherazade', name: '셰헤라자드', grade: 4, color: '#2EC4A0', element: '충전',
        active: '공격력의 100% 피해 + 피버 열정 게이지 25% 충전', passive: '피버 지속 시간 +1.0초 연장' },
      { id: 'aleksei', name: '알렉세이', grade: 4, color: '#9EE6FF', element: '빙결',
        active: '적 1.5초 완전 결빙 (공격 타이머 동결, 보스 면역)', passive: '적 공격 타이머 기본값 +0.3초 증가' },
      { id: 'daon', name: '다온', grade: 4, color: '#F0B8FF', element: '공명',
        active: '다른 슬롯 동료 에너지 20% 즉시 주입', passive: '전투 시작 시 본인 에너지 30% 충전 상태 시작 (무한 전투는 보스를 잡을 때마다 30% 추가)' }
    ],
    // [임시값] 처음 보유한 동료 (소환 미구현). 뒷모습 이미지가 있는 3인
    ownedDefault: ['kasumi', 'bjorn', 'ada']
  };
})(window.POF = window.POF || {});
