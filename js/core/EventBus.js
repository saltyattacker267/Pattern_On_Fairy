// 코어 로직 -> 뷰 상태 전파용 Observer
// emit 시 객체 생성을 피하기 위해 페이로드는 원시값 인자(a, b)로만 전달한다.
(function (POF) {
  'use strict';

  POF.Events = {
    STAGE_STARTED: 'stageStarted',   // (stageIndex)
    STAGE_CLEARED: 'stageCleared',   // (stageIndex, clearTimeSec)
    PLAYER_DEAD: 'playerDead',       // (stageIndex)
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
    PATTERN_MISS: 'patternMiss'      // (밧줄 공격 타이머 감소 초)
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

  EventBus.prototype.emit = function (type, a, b) {
    var list = this._map[type];
    if (!list) return;
    for (var i = 0; i < list.length; i++) {
      list[i](a, b);
    }
  };

  POF.EventBus = EventBus;
})(window.POF = window.POF || {});
