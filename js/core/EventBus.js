// 코어 로직 -> 뷰 상태 전파용 Observer
// emit 시 객체 생성을 피하기 위해 페이로드는 원시값 인자(a, b, c, 최대 3개)로만 전달한다.
(function (POF) {
  'use strict';

  POF.Events = {
    STAGE_STARTED: 'stageStarted',   // (stageIndex)
    STAGE_CLEARED: 'stageCleared',   // (stageIndex, clearTimeSec)
    PLAYER_DEAD: 'playerDead',       // (stageIndex)
    STAGE_RESULT: 'stageResult',     // (stageIndex, cleared, clearTimeSec) 클리어/패배 연출(resultDelaySec)이 끝나 결과 화면으로 넘어갈 시점
    ENDLESS_RESULT: 'endlessResult', // (처치 수, 전투 시간 초) 무한 전투 패배 연출이 끝나 결과 화면으로 넘어갈 시점 (보상 흐름 STAGE_RESULT와 분리)
    REGION_NEXT: 'regionNext',       // (다음 stageIndex) 무한 전투 보스 등장: 다음 지역 이미지를 미리 불러온다
    REGION_CHANGED: 'regionChanged', // (새 stageIndex) 무한 전투 보스 처치: 다음 지역으로 이동 시작
    PLAYER_HP: 'playerHp',           // (hp, maxHp)
    MONSTER_SPAWNED: 'monsterSpawned', // (waveIndex, kind)
    MONSTER_HP: 'monsterHp',         // (hp, maxHp)
    MONSTER_PATTERN: 'monsterPattern', // (formIndex 또는 보스 phaseIndex) 목표 궤적 변경
    MONSTER_ATTACK: 'monsterAttack', // (damage)
    MONSTER_KILLED: 'monsterKilled', // (waveIndex)
    PATTERN_HIT: 'patternHit',       // (damage, 타격 시작 노드) 섬광 돌진 시작
    MONSTER_REACT: 'monsterReact',   // () 타격 연출 종료 후 생존한 적의 반응 시점 (모핑/이동 직전)
    SWARM_GIMMICK: 'swarmGimmick',   // () 무리 기믹 대형 변환 (직후 MONSTER_PATTERN으로 새 대형 전달)
    SIDE_ASSAULT: 'sideAssault',     // (진행 방향 +1/-1) 측면 강습 시작 (보스: 이탈·진입 연출, 무리: 즉시 돌진)
    GUARD_START: 'guardStart',       // (진행 방향) 발톱 방어 시작
    GUARD_BLOCK: 'guardBlock',       // (방어 궤적 가운데 노드) 발톱 방어 성공
    BOSS_GIMMICK_WARN: 'bossGimmickWarn', // (예고 시간 초) 보스 형태 변환 기믹 발동 예고 시작
    CONCEAL_START: 'concealStart',   // (미리보기 초) 마도서 은폐 시작 (무리는 미리보기 후 가림, 보스는 0)
    GROGGY_START: 'groggyStart',     // () 보스 그로기: 구조물이 흩어진 뒤 새 위치에 보스가 나타나기 시작
    GROGGY_END: 'groggyEnd',         // (성공 1 / 시간 초과 0) 그로기 종료, 다음 페이즈 시작
    PATTERN_MISS: 'patternMiss',     // (밧줄 공격 타이머 감소 초)
    COMBO: 'combo',                  // (콤보 수) 콤보 증가 또는 초기화(0)
    ENERGY: 'energy',                // (동료 슬롯 인덱스, 에너지) 동료 에너지 변경
    PARTNER_SKILL: 'partnerSkill',   // (동료 슬롯) 액티브 스킬 컷인 시작 (전투 정지)
    SKILL_APPLIED: 'skillApplied',   // (동료 슬롯) 컷인 종료, 스킬 효과 적용
    SKILL_HIT: 'skillHit',           // (동료 슬롯, 피해량) 스킬 피해 (모핑·이동 없음)
    PARTNER_PASSIVE: 'partnerPassive', // (동료 슬롯) 패시브 발동 (오입력 무효화, 확정 치명타 등)
    SKILL_HEAL: 'skillHeal',         // (동료 슬롯, 회복량) 스킬로 체력 회복 (이미 가득이면 0)
    ENERGY_GIVE: 'energyGive',       // (주는 슬롯, 받는 슬롯) 다른 동료에게 에너지 주입
    ATTACK_BLOCKED: 'attackBlocked', // (동료 슬롯) 적 공격을 실드·무적으로 막음 (MONSTER_ATTACK 대신 나간다)
    PASSION: 'passion',              // (열정, 최대치) 열정 변경
    FEVER_START: 'feverStart',       // () 피버 1부 진입 연출 시작 (전투 정지, 입력 잠금)
    FEVER_TOUCH: 'feverTouch',       // () 피버 2부 탭 난타 시작
    FEVER_BOLT: 'feverBolt',         // (사수: -1 주인공 / 동료 슬롯, 피해량) 피버 탭 1발
    FEVER_END: 'feverEnd'            // (회복량, 탭 횟수) 피버 탭 구간이 끝남, 종료 연출 시작
  };

  function EventBus() {
    this._map = {};
  }

  EventBus.prototype.on = function (type, fn) {
    var list = this._map[type];
    if (!list) {
      list = [];
      this._map[type] = list;
    }
    list.push(fn);
  };

  EventBus.prototype.off = function (type, fn) {
    var list = this._map[type];
    if (!list) return;
    var i = list.indexOf(fn);
    if (i !== -1) list.splice(i, 1);
  };

  EventBus.prototype.emit = function (type, a, b, c) {
    var list = this._map[type];
    if (!list) return;
    for (var i = 0; i < list.length; i++) {
      list[i](a, b, c);
    }
  };

  POF.EventBus = EventBus;
})(window.POF = window.POF || {});
