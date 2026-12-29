// 적 공격 연출: 달려들기와 피격 반응 (2026-12-29 사용자 요청, 기획서 3.4)
// - 밧줄이 다 타 공격이 나가면 보스, 기믹(발톱·균열·쌍두), 무리 중 하나가 플레이어에게 달려든다.
//   보스와 무리는 닿은 뒤 제자리로 돌아가고, 기믹과 보스 투사체는 닿은 자리에서 커지며 사라진다.
// - 닿는 순간 화면이 흔들리고 가장자리가 붉어진다. 실드·무적으로 막은 공격은 달려들기만 한다.
// 연출 전용이다. 피해와 타이머는 공격이 나간 순간 이미 처리됐다. 값은 config/balance.js의 attackFx. 프레임 내 할당 없음.
(function (POF) {
  'use strict';

  var NONE = 0;
  var BOSS = 1;
  var GIMMICK = 2;
  var SWARM = 3;
  var SHOT = 4;      // 보스가 던진 투사체

  function AttackFx(cfg) {
    this.cfg = cfg;
    this._edge = null;     // 구워 둔 붉은 테두리
    this.onLand = null;    // 플레이어가 맞는 순간 부른다 (소리)
    this.reset();
  }

  AttackFx.BOSS = BOSS;
  AttackFx.GIMMICK = GIMMICK;
  AttackFx.SWARM = SWARM;
  AttackFx.SHOT = SHOT;

  AttackFx.prototype.reset = function () {
    this.kind = NONE;
    this.reach = 0;        // 플레이어 쪽으로 다가간 정도 (0~1)
    this.fade = 0;         // 닿은 뒤 진행도 (0~1, 기믹이 흩어지는 데 쓴다)
    this._t = 0;
    this._hurts = false;
    this._hurtT = -1;      // 피격 반응 경과 시간 (-1: 없음)
  };

  // kind: 달려드는 쪽, hurts: 플레이어가 실제로 맞았는지
  AttackFx.prototype.start = function (kind, hurts) {
    this.kind = kind;
    this._t = 0;
    this.reach = 0;
    this.fade = 0;
    this._hurts = hurts;
  };

  // 공격이 날아오는 중이고 아직 맞지 않았는지
  AttackFx.prototype.pending = function () {
    return this._hurts;
  };

  // 공격이 나간 뒤 시간 (초)
  AttackFx.prototype.time = function () {
    return this._t;
  };

  AttackFx.prototype.update = function (dt) {
    var c = this.cfg;
    if (this._hurtT >= 0) {
      this._hurtT += dt;
      if (this._hurtT >= c.edgeSec) this._hurtT = -1;
    }
    if (this.kind === NONE) return;
    this._t += dt;
    var out = this.kind === SHOT ? c.shotSec : c.outSec;
    if (this._t < out) {
      var p = this._t / out;
      this.reach = p * p; // 점점 빨라지며 부딪친다
      return;
    }
    if (this._hurts) {
      this._hurts = false;
      this._hurtT = 0;
      if (this.onLand) this.onLand();
    }
    var b = (this._t - out) / c.backSec;
    if (b >= 1) {
      this.kind = NONE;
      this.reach = 0;
      this.fade = 0;
      return;
    }
    this.fade = b;
    this.reach = this.kind === GIMMICK || this.kind === SHOT ? 1 : 1 - b * b * (3 - 2 * b);
  };

  // 피격 흔들림 세기 (px, 0이면 없음)
  AttackFx.prototype.shakeAmp = function () {
    if (this._hurtT < 0 || this._hurtT >= this.cfg.shakeSec) return 0;
    var k = 1 - this._hurtT / this.cfg.shakeSec;
    return this.cfg.shakePx * k * k;
  };
  AttackFx.prototype.shakeX = function () {
    return this.shakeAmp() * Math.cos(this._hurtT * 78);
  };
  AttackFx.prototype.shakeY = function () {
    return this.shakeAmp() * Math.cos(this._hurtT * 61); // 첫 순간에는 아래로 눌린다
  };

  function bakeEdge() {
    var c = typeof document === 'undefined' ? null : document.createElement('canvas');
    if (!c || !c.getContext) return null;
    c.width = 135;
    c.height = 240;
    var g = c.getContext('2d');
    if (!g) return null;
    var d = 24;
    for (var i = 0; i < 4; i++) {
      var r = i === 0 ? g.createLinearGradient(0, 0, d, 0) : (i === 1 ? g.createLinearGradient(135, 0, 135 - d, 0) :
        (i === 2 ? g.createLinearGradient(0, 0, 0, d) : g.createLinearGradient(0, 240, 0, 240 - d)));
      r.addColorStop(0, 'rgba(225,8,20,0.95)');
      r.addColorStop(0.3, 'rgba(215,8,20,0.42)');
      r.addColorStop(1, 'rgba(190,0,15,0)');
      g.fillStyle = r;
      g.fillRect(0, 0, 135, 240);
    }
    return c;
  }

  // 화면 전체 붉은 테두리 (맨 위에 그린다)
  AttackFx.prototype.renderEdge = function (ctx, w, h) {
    if (this._hurtT < 0) return;
    if (!this._edge) this._edge = bakeEdge();
    if (!this._edge) return;
    var p = this._hurtT / this.cfg.edgeSec;
    ctx.globalAlpha = this.cfg.edgeAlpha * (1 - p * p);
    ctx.drawImage(this._edge, 0, 0, w, h);
    ctx.globalAlpha = 1;
  };

  POF.AttackFx = AttackFx;
})(window.POF = window.POF || {});
