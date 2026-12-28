// 타격감 연출: 피해 숫자, 타격 순간 화면 흔들림, 히트스톱
// - 연출 전용이다. 전투 시간·판정·피해량은 바꾸지 않는다.
// - 히트스톱은 돌진 연출의 진행도만 잠깐 멈추고, 남은 시간 안에 폭발을 마저 재생해 strikeSec에 끝난다.
// - 피해 숫자는 고정 크기 풀을 돌려 쓰고, 글자는 타격마다 한 번만 만든다 (프레임 내 할당 없음).
(function (POF) {
  'use strict';

  // cfg: Balance.hitFx
  function HitFx(cfg) {
    this.cfg = cfg;
    this._shakeT = -1;     // 흔들림 경과 시간 (-1: 없음)
    this._shakeCrit = false;
    this._head = 0;
    this.max = cfg.numberMax;
    this.text = new Array(this.max);
    this.crit = new Array(this.max);
    this.x = new Float32Array(this.max);
    this.y = new Float32Array(this.max);
    this.age = new Float32Array(this.max); // 경과 시간 (-1: 빈 칸)
    for (var i = 0; i < this.max; i++) {
      this.text[i] = '';
      this.crit[i] = false;
    }
    this.reset();
  }

  HitFx.prototype.reset = function () {
    this._shakeT = -1;
    for (var i = 0; i < this.max; i++) this.age[i] = -1;
  };

  // 화면 흔들림 시작
  HitFx.prototype.shake = function (crit) {
    this._shakeT = 0;
    this._shakeCrit = crit;
  };

  // 피해 숫자 추가 (x, y: 숫자 중심의 시작 위치)
  HitFx.prototype.addNumber = function (dmg, x, y, crit) {
    var i = this._head;
    this._head = (i + 1) % this.max;
    this.text[i] = String(Math.round(dmg));
    this.crit[i] = crit;
    this.x[i] = x;
    this.y[i] = y;
    this.age[i] = 0;
  };

  HitFx.prototype.update = function (dt) {
    if (this._shakeT >= 0) {
      this._shakeT += dt;
      if (this._shakeT >= (this._shakeCrit ? this.cfg.critShakeSec : this.cfg.shakeSec)) this._shakeT = -1;
    }
    for (var i = 0; i < this.max; i++) {
      if (this.age[i] < 0) continue;
      this.age[i] += dt;
      if (this.age[i] >= this.cfg.numberSec) this.age[i] = -1;
    }
  };

  // 화면 흔들림 가로 오프셋 (px). 점점 잦아든다.
  HitFx.prototype.shakeX = function () {
    if (this._shakeT < 0) return 0;
    var sec = this._shakeCrit ? this.cfg.critShakeSec : this.cfg.shakeSec;
    var px = this._shakeCrit ? this.cfg.critShakePx : this.cfg.shakePx;
    return Math.cos(this._shakeT * 90) * px * (1 - this._shakeT / sec);
  };

  // 돌진 연출 진행도 (0 ~ 1). 노드에 닿은 순간(dashRatio)에서 히트스톱만큼 멈췄다가 strikeSec에 1이 된다.
  HitFx.prototype.strikeProgress = function (t, strikeSec, dashRatio, crit) {
    var arrive = strikeSec * dashRatio;
    if (t < arrive) return t / strikeSec;
    var resume = arrive + (crit ? this.cfg.critStopSec : this.cfg.stopSec);
    if (t < resume) return dashRatio;
    if (t >= strikeSec) return 1;
    return dashRatio + (1 - dashRatio) * (t - resume) / (strikeSec - resume);
  };

  HitFx.prototype.drawNumbers = function (ctx) {
    var c = this.cfg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    for (var i = 0; i < this.max; i++) {
      if (this.age[i] < 0) continue;
      var p = this.age[i] / c.numberSec;
      var pop = p < 0.18 ? 1.6 - p / 0.18 * 0.6 : 1; // 크게 튀어나와 제 크기로 줄어든다
      ctx.globalAlpha = p < 0.65 ? 1 : (1 - p) / 0.35;
      ctx.save();
      ctx.translate(this.x[i], this.y[i] - c.numberRisePx * p * (2 - p));
      ctx.scale(pop, pop);
      ctx.font = this.crit[i] ? c.critFont : c.font;
      ctx.lineWidth = 6;
      ctx.strokeStyle = this.crit[i] ? '#5A1400' : '#1A1030';
      ctx.strokeText(this.text[i], 0, 0);
      ctx.fillStyle = this.crit[i] ? '#FFD23D' : '#FFFFFF';
      ctx.fillText(this.text[i], 0, 0);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  };

  POF.HitFx = HitFx;
})(window.POF = window.POF || {});
