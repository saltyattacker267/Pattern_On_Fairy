// 동료 페어리 데이터 (기획서 5장) 및 테스트 편성
// - backHead: 전투 백뷰 이미지에서 머리 위치 비율 (머리 높이 맞춤, PartnerPose). _left(왼쪽을 보는) 이미지 기준,
//   _right 이미지는 좌우 반전본이므로 x를 1 - x로 쓴다.
// - backScale: 전투 백뷰 크기 배율 (그림 안의 몸 크기 차이를 맞춘다, 없으면 1)
// - ranged: 원거리 동료. 직접 돌진하지 않고 제자리에 있으며, 윤곽과 같은 모양의 그림자가 대신 날아가 공격한다 (2026-12-30 사용자 결정, 연출만)
// - shot: 원거리 동료가 그림자 대신 날리는 것 (Balance.partnerShot의 키, 2026-12-30 사용자 결정: 록사나는 화살)
// - gaugeCells: 에너지 게이지 칸 수. 게이지 최대치 = 칸 수 x Balance.combo.cellPoints (6칸 120, 8칸 160).
//   타격 점수는 동료 공통이므로 칸 수가 많을수록 완충이 느리다.
//   (2026-12-12 사용자 결정: 1타 = n점 x 버프, 예) 카스미 6칸, 비요른 4칸. 수치는 [임시값])
// - card: 컷인 일러스트(cutin_[id].png)을 컷인 띠·메뉴 초상화·패시브 서브 컷인에서 잘라 쓸 위치. cx는 이미지 가로 비율(크롭 중심),
//   top은 이미지 세로 비율. faceY: 얼굴 중심 세로 비율
// - face: 컷인 일러스트의 얼굴 위치 (게이지 패널, 완충 표시에서 동료마다 얼굴을 같은 자리·크기로 맞춘다).
//   x·y: 눈과 턱 사이 가운데 (이미지 가로·세로 비율), size: 얼굴 크기 (이미지 가로 비율. 눈에서 턱까지와 볼 폭을 원본에서 재서 함께 반영, 2027-01-01 다시 잼),
//   look: 얼굴이 보는 방향 (1 오른쪽, -1 왼쪽). 왼쪽 슬롯은 오른쪽, 오른쪽 슬롯은 왼쪽을 보게 좌우를 뒤집어 그린다
// - color: 패널 테두리·에너지 게이지 색 (기획서 5장 동료 상징색)
// - active: 액티브 스킬 (게이지 완충 시 패널 터치/스킬 키로 발동, 쿨타임 없음, label은 컷인 표시: 컨셉에 맞는 이름)
//     halve: 적의 현재 체력 x hpPct 고정 피해와 공격력 x minPct 피해(항상 치명타, 곱하기 전 값) 중 큰 쪽, 보스는 공격력 x bossPct 피해(항상 치명타)만 / slashBuff: sec초간 일반 참격마다 공격력 x addPct 추가 피해
//     strike: 공격력 x atkPct 피해. stunSec가 있으면 그동안 적 공격 타이머 정지, ropeMult가 있으면 다음 타격까지 밧줄이 1/ropeMult 속도로 탄다
//       healPct가 있으면 체력을 공격력 x healPct 회복, defPct가 있으면 defSec초간 받는 피해 x (1 - defPct), chargePct가 있으면 피버(무한 전투) 또는 자기 게이지(일반 전투)를 그 비율만큼 충전
//       vulnPct가 있으면 맞은 적이 vulnSec초간 받는 피해 x (1 + vulnPct) (그 적에게만, 다시 맞히면 시간만 다시 채움)
//     heal: 체력을 공격력 x healPct 회복 / freeze: freezeSec초간 적 공격 타이머 정지 (보스는 x bossMult) / energyGive: 다른 슬롯 동료 게이지 최대치 x givePct 주입
//     rewind: 밧줄을 가득 되감고 sec초간 1/slowMult 속도로 태움, 그동안 콤보가 끊기지 않음
//     피해를 주는 스킬은 공격력 비율로, 회복·시간·횟수는 고정값으로 둔다 (2026-12-27 사용자 결정)
// - passive: 패시브 (발동 시 화면 구석 서브 컷인, label 표시: 액티브처럼 컨셉에 맞는 이름, 2027-01-01 사용자 결정)
//     missShield: 스테이지마다 오입력(Miss) count회 완전 무효화 (무한 전투는 보스를 잡을 때마다 다시 채움) / critAfterSkill: 본인 스킬 직후 첫 일반 참격 치명타 확정
//     weakCrit: 적 체력이 hpBelow 비율 이하면 치명타 확률 +critAdd / comboKeep: 콤보가 끊길 때 keepPct만큼 남김 (내림)
//     survive: 쓰러질 피해를 받으면 체력 hp로 버티고 invulnSec초 무적 (count회) / attackShield: 적 공격 count회 막기
//     ropeAdd: 적 공격 타이머 기본값 +addSec / startEnergy: 게이지 startPct만큼 채우고 시작
//     lateStart: 엘리트·보스의 첫 공격을 lateSec초 늦춤 / regen: everySec초마다 체력을 공격력 x healPct 회복
//     story: 피버 시간 +feverSec초, 피버가 없는 일반 전투에서는 적을 처치할 때마다 자기 게이지 killPct 충전
//     횟수가 있는 패시브와 startEnergy는 무한 전투에서 보스를 잡을 때마다 다시 채운다
// - fx: 피해 스킬 연출 (tear 화면 가르기 / pierce 관통 화살 / gust 바람 칼날 / bash 방패 충격 / pages 마법 책 / bats 박쥐 떼)
// - edge: 지속 효과·발동 순간의 화면 테두리 연출 (fire 불꽃 / wind 바람 / steel 강철 빛 / leaf 나뭇잎 / ice 살얼음 / prism 무지개빛 / gear 톱니바퀴 / page 책장 / blood 핏빛 안개, js/render/EdgeFx.js)
// - growth: 돌파로 커지는 수치 (skill: active/passive, key, fmt: pct 비율 / sec 시간 / times 배수 / int 정수, inv: 배율로 나눔(주기), values: 배율 대신 쓰는 0~5돌파 값, label: 돌파 창 표시). 여기 없는 수치는 고정
//     위에 적힌 active·passive 수치는 2돌파 기준이다 (js/core/Breakthrough.js)
// - party: 기본 편성 (저장된 편성이 없을 때). 편성 화면에서 바꾼 편성은 SaveData에 저장된다. 2026-12-30 사용자 결정: 시작 동료 록사나 + 에이린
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
        id: 'kasumi', name: '카스미', color: '#B36BFF', backScale: 1.06, fx: 'tear', gaugeCells: 6, card: { cx: 0.56, top: 0.10, faceY: 0.225 }, face: { x: 0.625, y: 0.260, size: 0.067, look: 1 }, backHead: { x: 0.48, y: 0.128 },
        wings: { sec: 0.50, lag: 0.30, beats: 2, left: { root: 0.4832, tip: 0.0515 }, right: { root: 0.5417, tip: 0.9259 }, clear: true },
        active: { type: 'halve', hpPct: 0.5, minPct: 2.5, bossPct: 2.5, label: '그림자 가르기' }, // 액티브 이름을 바꾸면 skill_text_bake.py를 다시 실행한다 (컷인 글자 그림)
        passive: { type: 'missShield', count: 1, label: '그림자 잔상' },
        // 현재 체력 비율(hpPct)은 고정 (2026-12-27 사용자 결정)
        growth: [
          { skill: 'active', key: 'minPct', fmt: 'pct', label: '공격력 피해' },
          { skill: 'active', key: 'bossPct', fmt: 'pct', label: '보스 피해' }
        ]
      },
      bjorn: {
        id: 'bjorn', name: '비요른', color: '#FF5A3A', backScale: 1.08, edge: 'fire', gaugeCells: 7, // [임시값] 4칸은 버프(5초) 중에 다시 차서 연속 발동 → 8칸 (2026-12-13 실기기 피드백) → 7칸 (2026-12-27 밸런스 점검)
        card: { cx: 0.548, top: 0.10, faceY: 0.267 }, face: { x: 0.555, y: 0.280, size: 0.065, look: 1 }, backHead: { x: 0.48, y: 0.15 },
        wings: { sec: 0.40, lag: 0.00, beats: 4, left: { root: 0.4531, tip: 0.0497 }, right: { root: 0.5039, tip: 0.9358 }, clear: true, front: true },
        active: { type: 'slashBuff', addPct: 1.0, sec: 5.0, label: '불타는 투지' },
        passive: { type: 'critAfterSkill', label: '분노의 일격' },
        growth: [
          { skill: 'active', key: 'addPct', fmt: 'pct', label: '추가 피해' },
          { skill: 'active', key: 'sec', fmt: 'sec', label: '지속 시간' }
        ]
      },
      // 아래 6명의 gaugeCells는 [임시값] (2026-12-28 사용자 승인): 피해가 1~2타 분량인 스킬은 자주 쓰게 칸을 적게 잡았다
      roxana: {
        id: 'roxana', name: '록사나', color: '#FF7EB6', ranged: true, shot: 'arrow', backScale: 1.18, fx: 'pierce', gaugeCells: 5,
        card: { cx: 0.50, top: 0.05, faceY: 0.19 }, face: { x: 0.508, y: 0.215, size: 0.056, look: 1 }, backHead: { x: 0.49, y: 0.17 },
        wings: { sec: 0.40, lag: 0.25, beats: 3, left: { root: 0.4630, tip: 0.0995 }, right: { root: 0.5191, tip: 0.8420 }, clear: true, front: true },
        active: { type: 'strike', atkPct: 2.0, vulnPct: 0.07, vulnSec: 5.0, label: '관통 사격' },
        passive: { type: 'weakCrit', hpBelow: 0.5, critAdd: 0.3, label: '약점 포착' },
        growth: [
          { skill: 'active', key: 'atkPct', fmt: 'pct', label: '피해' },
          { skill: 'active', key: 'vulnPct', fmt: 'pct', values: [0.05, 0.06, 0.07, 0.08, 0.09, 0.10], label: '받는 피해 증가' },
          { skill: 'passive', key: 'critAdd', fmt: 'pct', label: '치명타 확률' }
        ]
      },
      catalina: {
        id: 'catalina', name: '카탈리나', color: '#6EC8FF', backScale: 1.08, fx: 'gust', edge: 'wind', gaugeCells: 5,
        card: { cx: 0.52, top: 0.05, faceY: 0.19 }, face: { x: 0.535, y: 0.213, size: 0.063, look: 1 }, backHead: { x: 0.45, y: 0.095 },
        // 밧줄 절반 속도 (2026-12-28 사용자 승인: 드로잉 제한 시간이 없어 "판정 시간 2배"를 바꿈)
        wings: { sec: 0.25, lag: 0.00, beats: 3, left: { root: 0.5023, tip: 0.1071 }, right: { root: 0.5637, tip: 0.9248 }, clear: true },
        active: { type: 'strike', atkPct: 1.0, ropeMult: 2.0, label: '순풍' },
        passive: { type: 'comboKeep', keepPct: 0.5, label: '바람의 여운' },
        growth: [
          { skill: 'active', key: 'atkPct', fmt: 'pct', label: '피해' },
          { skill: 'active', key: 'ropeMult', fmt: 'times', label: '공격 타이머' },
          { skill: 'passive', key: 'keepPct', fmt: 'pct', label: '콤보 유지' }
        ]
      },
      aias: {
        id: 'aias', name: '아이아스', color: '#9AA7B8', backScale: 1.08, fx: 'bash', edge: 'steel', gaugeCells: 6,
        card: { cx: 0.50, top: 0.04, faceY: 0.18 }, face: { x: 0.503, y: 0.203, size: 0.066, look: -1 }, backHead: { x: 0.44, y: 0.105 },
        wings: { sec: 0.25, lag: 0.00, beats: 4, left: { root: 0.4311, tip: 0.0729 }, right: { root: 0.5567, tip: 0.8877 }, clear: true, front: true },
        active: { type: 'strike', atkPct: 1.0, stunSec: 1.5, defPct: 0.4, defSec: 5.0, label: '방패 강타' },
        passive: { type: 'survive', count: 1, healPct: 5.0, invulnSec: 2.0, label: '불굴' },
        growth: [
          { skill: 'active', key: 'atkPct', fmt: 'pct', label: '피해' },
          { skill: 'active', key: 'stunSec', fmt: 'sec', label: '기절 시간' },
          { skill: 'active', key: 'defPct', fmt: 'pct', label: '피해 감소' },
          { skill: 'passive', key: 'healPct', fmt: 'pct', label: '생존 체력' },
          { skill: 'passive', key: 'invulnSec', fmt: 'sec', label: '무적 시간' }
        ]
      },
      eirin: {
        id: 'eirin', name: '에이린', color: '#5ED17A', ranged: true, backScale: 1.2, edge: 'leaf', gaugeCells: 7,
        card: { cx: 0.50, top: 0.05, faceY: 0.18 }, face: { x: 0.498, y: 0.195, size: 0.069, look: -1 }, backHead: { x: 0.51, y: 0.165 },
        wings: { sec: 0.55, lag: 0.30, beats: 3, left: { root: 0.4722, tip: 0.0833 }, right: { root: 0.5197, tip: 0.8061 }, clear: true, front: true },
        active: { type: 'heal', healPct: 4.0, label: '생명의 숨결' },
        passive: { type: 'attackShield', count: 1, label: '숲의 가호' },
        growth: [
          { skill: 'active', key: 'healPct', fmt: 'pct', label: '회복량' }
        ]
      },
      aleksei: {
        id: 'aleksei', name: '알렉세이', color: '#9EE6FF', ranged: true, backScale: 1.12, edge: 'ice', gaugeCells: 6,
        card: { cx: 0.49, top: 0.03, faceY: 0.175 }, face: { x: 0.498, y: 0.194, size: 0.060, look: -1 }, backHead: { x: 0.52, y: 0.1 },
        // 보스는 절반 시간만 정지 (2026-12-28 사용자 승인, 이전 보스 면역)
        wings: { sec: 0.60, lag: 0.00, beats: 3, left: { root: 0.4323, tip: 0.0590 }, right: { root: 0.4838, tip: 0.8328 }, clear: true },
        active: { type: 'freeze', freezeSec: 4.0, bossMult: 0.5, label: '완전 결빙' },
        passive: { type: 'ropeAdd', addSec: 0.3, label: '냉기' },
        growth: [
          { skill: 'active', key: 'freezeSec', fmt: 'sec', label: '결빙 시간' },
          { skill: 'passive', key: 'addSec', fmt: 'sec', label: '공격 타이머 추가' }
        ]
      },
      daon: {
        id: 'daon', name: '다온', color: '#F0B8FF', ranged: true, backScale: 1.18, edge: 'prism', gaugeCells: 5,
        card: { cx: 0.50, top: 0.05, faceY: 0.18 }, face: { x: 0.499, y: 0.208, size: 0.061, look: -1 }, backHead: { x: 0.51, y: 0.155 },
        // 줄 동료가 없거나 이미 가득 차 있어도 발동은 막지 않는다 (2026-12-28 사용자 결정: 유저가 판단)
        wings: { sec: 0.70, lag: 0.30, beats: 3, left: { root: 0.4734, tip: 0.0625 }, right: { root: 0.5226, tip: 0.9352 }, clear: true, front: true },
        active: { type: 'energyGive', givePct: 0.4, label: '공명' },
        passive: { type: 'startEnergy', startPct: 0.3, label: '첫 울림' },
        growth: [
          { skill: 'active', key: 'givePct', fmt: 'pct', label: '주입량' },
          { skill: 'passive', key: 'startPct', fmt: 'pct', label: '시작 에너지' }
        ]
      },
      // 2차 3명 (2026-12-28 사용자 승인). gaugeCells는 [임시값]
      ada: {
        id: 'ada', name: '에이다', color: '#FFC83D', ranged: true, backScale: 0.94, edge: 'gear', gaugeCells: 8,
        card: { cx: 0.50, top: 0.06, faceY: 0.21 }, face: { x: 0.503, y: 0.246, size: 0.069, look: -1 }, backHead: { x: 0.49, y: 0.10 },
        // 스테이지 제한 시간이 없어 "타이머 +5초"를 바꿨다
        wings: { sec: 0.45, lag: 0.00, beats: 2, left: { root: 0.4565, tip: 0.0731 }, right: { root: 0.5050, tip: 0.7963 } },
        active: { type: 'rewind', sec: 5.0, slowMult: 2.0, label: '시간 되감기' },
        passive: { type: 'lateStart', lateSec: 2.0, label: '시간 벌기' },
        growth: [
          { skill: 'active', key: 'sec', fmt: 'sec', label: '지속 시간' },
          { skill: 'passive', key: 'lateSec', fmt: 'sec', label: '첫 공격 지연' }
        ]
      },
      scheherazade: {
        id: 'scheherazade', name: '셰헤라자드', color: '#2EC4A0', backScale: 1.02, fx: 'pages', edge: 'page', gaugeCells: 5,
        card: { cx: 0.50, top: 0.05, faceY: 0.18 }, face: { x: 0.492, y: 0.214, size: 0.065, look: -1 }, backHead: { x: 0.5, y: 0.14 },
        // 피버가 없는 일반 전투에서는 자기 게이지를 채운다
        wings: { sec: 0.25, lag: 0.00, beats: 3, left: { root: 0.4988, tip: 0.0810 }, right: { root: 0.5428, tip: 0.9456 }, clear: true },
        active: { type: 'strike', atkPct: 1.0, chargePct: 0.25, label: '천일야화' },
        passive: { type: 'story', feverSec: 1.0, killPct: 0.1, label: '이어지는 이야기' },
        growth: [
          { skill: 'active', key: 'atkPct', fmt: 'pct', label: '피해' },
          { skill: 'active', key: 'chargePct', fmt: 'pct', label: '충전량' },
          { skill: 'passive', key: 'feverSec', fmt: 'sec', label: '피버 연장' },
          { skill: 'passive', key: 'killPct', fmt: 'pct', label: '처치 충전' }
        ]
      },
      camilla: {
        id: 'camilla', name: '카밀라', color: '#C2364F', backScale: 1.0, fx: 'bats', edge: 'blood', gaugeCells: 5,
        card: { cx: 0.50, top: 0.03, faceY: 0.17 }, face: { x: 0.493, y: 0.206, size: 0.062, look: -1 }, backHead: { x: 0.49, y: 0.045 },
        // 날갯짓: 날개 뿌리와 바깥 끝의 가로 위치 (그림 폭 비율, 오른쪽을 보는 그림 기준)
        wings: { sec: 1.00, lag: 0.25, beats: 2, left: { root: 0.4606, tip: 0.0347 }, right: { root: 0.5208, tip: 0.9699 } },
        active: { type: 'strike', atkPct: 2.0, healPct: 1.5, label: '흡혈' },
        passive: { type: 'regen', everySec: 5.0, healPct: 1.0, label: '재생' }, // 회복 비율은 그대로, 돌파는 주기만 줄인다 (기획서 2.4)
        growth: [
          { skill: 'active', key: 'atkPct', fmt: 'pct', label: '피해' },
          { skill: 'active', key: 'healPct', fmt: 'pct', label: '회복량' },
          { skill: 'passive', key: 'everySec', fmt: 'sec', inv: true, label: '회복 주기' }
        ]
      }
    },
    party: ['roxana', 'eirin'],

    // 동료 도감 (기획서 5장, 11인). 5성은 외모와 인기로 내세울 동료다 (2026-12-30 사용자 결정: 카스미, 카밀라, 알렉세이).
    // list에 전투 데이터가 있는 동료만 편성할 수 있다 (나머지는 스킬 미구현 = 준비 중).
    // 설명의 {이름}은 돌파 단계에 맞는 수치로 바꿔 보여 준다 (growth의 key).
    // card가 없으면 기본 크롭 (cx 0.5, faceY 0.22).
    catalog: [
      { id: 'kasumi', name: '카스미', grade: 5, color: '#B36BFF', element: '심연',
        active: '현재 체력의 50% 고정 피해 또는 공격력의 {minPct} 피해(100% 확률로 치명타) (보스는 공격력 피해만 적용)', passive: '첫 오입력(Miss) 1회 무효: 공격 타이머가 줄지 않고 콤보도 유지 (무한 전투는 보스를 잡을 때마다 다시 충전)' },
      { id: 'ada', name: '에이다', grade: 4, color: '#FFC83D', element: '시간',
        active: '적 공격 타이머를 처음으로 되돌리고 {sec}간 절반 속도로 늦춤, 그동안 콤보가 끊기지 않음', passive: '중갑·암살 몬스터와 보스의 첫 공격이 {lateSec} 늦어짐' },
      { id: 'bjorn', name: '비요른', grade: 4, color: '#FF5A3A', element: '화염',
        active: '{sec}간 일반 공격마다 공격력의 {addPct} 추가 피해', passive: '스킬 직후 첫 일반 공격의 치명타 확률 100%' },
      { id: 'roxana', name: '록사나', grade: 4, color: '#FF7EB6', element: '관통',
        active: '공격력의 {atkPct} 피해, 맞은 적이 5초간 받는 피해 {vulnPct} 증가', passive: '적 체력이 50% 이하이면 치명타 확률 +{critAdd}' },
      { id: 'camilla', name: '카밀라', grade: 5, color: '#C2364F', element: '흡혈',
        active: '공격력의 {atkPct} 피해, 공격력의 {healPct}만큼 체력 회복', passive: '{everySec}마다 공격력의 100%만큼 체력 회복' },
      { id: 'catalina', name: '카탈리나', grade: 4, color: '#6EC8FF', element: '질풍',
        active: '공격력의 {atkPct} 피해, 다음 타격까지 적 공격 타이머가 {ropeMult} 느려짐', passive: '콤보가 끊길 때 {keepPct} 유지' },
      { id: 'aias', name: '아이아스', grade: 4, color: '#9AA7B8', element: '수호',
        active: '공격력의 {atkPct} 피해, {stunSec} 기절 (공격 타이머 정지), 5초간 받는 피해 {defPct} 감소', passive: '쓰러질 피해를 받으면 공격력의 {healPct}만큼 체력을 회복해 버티고 {invulnSec}간 무적 (전투당 1회, 무한 전투는 보스를 잡을 때마다 다시 충전)' },
      { id: 'eirin', name: '에이린', grade: 4, color: '#5ED17A', element: '치유',
        active: '공격력의 {healPct}만큼 체력 회복', passive: '적 공격을 1회 막는 실드를 두르고 시작 (무한 전투는 보스를 잡을 때마다 다시 충전)' },
      { id: 'scheherazade', name: '셰헤라자드', grade: 4, color: '#2EC4A0', element: '충전',
        active: '공격력의 {atkPct} 피해, 피버 {chargePct} 충전 (일반 전투는 본인 에너지 충전)', passive: '피버 시간 +{feverSec} (일반 전투는 적을 처치할 때마다 본인 에너지 {killPct} 충전)' },
      { id: 'aleksei', name: '알렉세이', grade: 5, color: '#9EE6FF', element: '빙결',
        active: '적을 {freezeSec} 얼려 적 공격 타이머 정지 (보스는 절반 시간)', passive: '적 공격 타이머 +{addSec}' },
      { id: 'daon', name: '다온', grade: 4, color: '#F0B8FF', element: '공명',
        active: '다른 동료의 에너지 {givePct} 충전', passive: '에너지를 {startPct} 채우고 시작 (무한 전투는 보스를 잡을 때마다 {startPct} 추가)' }
    ],
    // 시작할 때 주는 동료 (2026-12-30 사용자 결정: 초보자에게 좋은 공격 1명, 회복 1명)
    ownedDefault: ['roxana', 'eirin']
  };
})(window.POF = window.POF || {});
