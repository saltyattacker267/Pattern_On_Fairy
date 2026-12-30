// 알렉세이 결빙: 몬스터가 사방으로 돋은 얼음에 갇힌다 (2026-12-29 사용자 결정, 기획서 5.2. 이전에는 바닥에서 솟는 얼음 기둥)
// - 공중전이므로 바닥 표현을 쓰지 않는다. 결정은 몸 뒤(BACK)와 앞(FRONT)에 나눠 그린다.
// - 얼어 있는 동안 몬스터 그림을 얼음색으로 바꾼 그림을 덮는다 (tint, 그림마다 한 번만 만든다).
// - 풀리거나 쓰러지면 번쩍인 뒤 결정과 가루가 흩어진다.
// - 발광은 미리 구운 빛을 밝게 더한다 (lighter). 가운데만 흰색이고 바깥은 얼음색이다.
// 값은 config/balance.js의 iceFx. 전투 모델은 읽기만 한다. 프레임 내 할당 없음 (얼음색 그림은 처음 얼 때 한 번).
(function (POF) {
  'use strict';

  var E = POF.Events;
  var TAU = Math.PI * 2;
  var KINDS = 4;       // 결정 그림 종류 (iceShards 그림을 가로로 4등분)
  var TINT_PX = 420;   // 얼음색 그림 한 변
  var TINT_MAX = 4;    // 보관하는 얼음색 그림 수
  var GLINTS = 10;     // 깨질 때 가루 수
  // [방향(라디안), 중심에서 거리, 길이, 종류] 거리와 길이는 몬스터 크기 비율.
  // 큰 덩어리 두 개(왼쪽 아래, 오른쪽 위)와 작은 결정을 고르지 않게 놓고, 얼굴 쪽은 비운다.
  var BACK = [
    [2.4, 0.3, 0.92, 0], [2.02, 0.34, 0.66, 3], [2.82, 0.34, 0.7, 1], [-0.72, 0.3, 0.88, 1], [-0.32, 0.34, 0.6, 2],
    [-1.14, 0.34, 0.66, 0], [0.62, 0.34, 0.6, 3], [1.35, 0.36, 0.5, 2], [-2.55, 0.34, 0.6, 2], [-2.05, 0.36, 0.44, 3]
  ];
  var FRONT = [
    [2.3, 0.3, 0.6, 1], [2.72, 0.36, 0.44, 0], [1.88, 0.36, 0.42, 2], [-0.5, 0.36, 0.46, 0], [0.75, 0.34, 0.48, 3], [0.38, 0.38, 0.32, 1]
  ];
  var ALL = BACK.concat(FRONT);

  function clamp01(v) {
    return v < 0 ? 0 : (v > 1 ? 1 : v);
  }

  // 번호로 정해지는 0~1 값 (매 프레임 같은 값이 나온다)
  function seed(i, k) {
    var s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
    return s - Math.floor(s);
  }

  function makeCanvas(size) {
    var c = typeof document === 'undefined' ? null : document.createElement('canvas');
    if (!c || !c.getContext) return null;
    c.width = c.height = size;
    return c;
  }

  function bakeGlow() {
    var c = makeCanvas(128);
    var g = c ? c.getContext('2d') : null;
    if (!g) return null;
    var r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,255,255,1)');
    r.addColorStop(0.16, 'rgba(200,242,255,0.75)');
    r.addColorStop(0.45, 'rgba(90,185,255,0.28)');
    r.addColorStop(1, 'rgba(40,120,255,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
    return c;
  }

  // 명암은 남기고 색만 얼음색으로 바꾼 뒤 위쪽에 서리를 옅게 얹는다
  function bakeTint(img) {
    var n = img.naturalWidth ? TINT_PX : img.width; // 미리 줄여 둔 몬스터 그림은 그 크기 그대로
    var c = makeCanvas(n);
    var g = c ? c.getContext('2d') : null;
    if (!g) return null;
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, 0, 0, n, n);
    g.globalCompositeOperation = 'color';
    g.fillStyle = '#4FB4EE';
    g.fillRect(0, 0, n, n);
    g.globalCompositeOperation = 'soft-light';
    g.fillStyle = 'rgba(225,248,255,0.75)';
    g.fillRect(0, 0, n, n);
    g.globalCompositeOperation = 'source-over';
    var r = g.createLinearGradient(n * 0.14, 0, n * 0.86, n);
    r.addColorStop(0, 'rgba(235,252,255,0.42)');
    r.addColorStop(0.5, 'rgba(120,205,245,0.12)');
    r.addColorStop(1, 'rgba(20,70,150,0.22)');
    g.fillStyle = r;
    g.fillRect(0, 0, n, n);
    g.globalCompositeOperation = 'destination-in';
    g.drawImage(img, 0, 0, n, n);
    return c;
  }

  function IceFx(cfg, combat, bus, sprites) {
    this.cfg = cfg;
    this.combat = combat;
    this.sprites = sprites;
    this._t = 0;          // 얼기 시작한 뒤 시간
    this._out = -1;       // 깨지는 진행도 0~1 (-1: 깨지는 중 아님)
    this._glow = bakeGlow();
    this._tintSrc = [];   // 얼음색 그림의 원본 (TINT_MAX개를 돌려 쓴다)
    this._tints = [];
    this._tintNext = 0;
    var self = this;
    bus.on(E.MONSTER_SPAWNED, function () {
      self._t = 0;
      self._out = -1;
    });
  }

  // 매 프레임 한 번, 몬스터를 그리기 전에 부른다
  IceFx.prototype.update = function (realDt) {
    if (this.combat.freezeTimer > 0 && this.combat.hp > 0) {
      if (this._out >= 0) this._t = 0; // 깨지는 중에 다시 얼었다
      this._out = -1;
      this._t += realDt;
    } else if (this._t > 0) {
      this._out = Math.max(0, this._out) + realDt / this.cfg.outSec;
      if (this._out >= 1) {
        this._t = 0;
        this._out = -1;
      }
    }
  };

  IceFx.prototype._light = function (ctx, x, y, r, a) {
    if (a <= 0 || !this._glow) return;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = Math.min(1, a);
    ctx.drawImage(this._glow, x - r, y - r, r * 2, r * 2);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  };

  // 네 갈래 반짝임
  IceFx.prototype._glint = function (ctx, x, y, r, a) {
    if (a <= 0 || r <= 0) return;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = a;
    ctx.fillStyle = '#DFF8FF';
    ctx.beginPath();
    for (var k = 0; k < 8; k++) {
      var q = k * Math.PI / 4;
      var rr = k % 2 ? r * 0.13 : r;
      ctx.lineTo(x + Math.cos(q) * rr, y + Math.sin(q) * rr);
    }
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  };

  // 결정 하나 (x, y: 가운데, ang: 끝이 향하는 방향, len: 길이)
  function shard(ctx, img, kind, x, y, ang, len, a) {
    if (a <= 0 || len <= 0) return;
    var sw = img.width / KINDS;
    var w = len * sw / img.height;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang + Math.PI / 2);
    ctx.globalAlpha = a;
    ctx.drawImage(img, kind * sw, 0, sw, img.height, -w / 2, -len / 2, w, len);
    ctx.restore();
  }

  IceFx.prototype._grow = function (ctx, img, list, x, y, s, t, alpha) {
    for (var n = 0; n < list.length; n++) {
      var d = list[n];
      var u = t - n * 0.008;
      var k = clamp01(u / this.cfg.growSec);
      if (k <= 0) continue;
      var g = k < 1 ? 1.18 * k * (2 - k) : 1 + 0.18 * Math.max(0, 1 - (u - this.cfg.growSec) / 0.1); // 넘쳤다가 자리 잡는다
      var r = s * d[1] * (0.55 + 0.45 * Math.min(1, g));
      shard(ctx, img, d[3], x + Math.cos(d[0]) * r, y + Math.sin(d[0]) * r, d[0], s * d[2] * g, alpha);
    }
  };

  // 몬스터보다 먼저 그린다 (x, y: 가운데, s: 몬스터 크기, i: 몇 번째 몬스터인지에 따라 조금씩 늦게 언다, alpha: 투명도)
  IceFx.prototype.drawBack = function (ctx, x, y, s, i, alpha) {
    if (this._t <= 0 || this._out >= 0) return;
    var img = this.sprites.fx('iceShards');
    var t = this._t - i * this.cfg.stepSec;
    if (!img || t <= 0) return;
    this._light(ctx, x, y, s * 1.1, alpha * this.cfg.holdGlow * clamp01(t / this.cfg.inSec) * (0.88 + 0.12 * Math.sin(t * 3)));
    this._grow(ctx, img, BACK, x, y, s, t, alpha);
  };

  // 몬스터 바로 다음에 그린다. src: 몬스터 그림 (얼음색으로 덮는다), tintAlpha: 덮는 그림의 투명도
  IceFx.prototype.drawFront = function (ctx, src, x, y, s, i, alpha, tintAlpha) {
    if (this._t <= 0) return;
    var img = this.sprites.fx('iceShards');
    if (!img) return;
    if (this._out >= 0) {
      this._burst(ctx, img, x, y, s, i, this._out, alpha);
      return;
    }
    var t = this._t - i * this.cfg.stepSec;
    if (t <= 0) return;
    var tint = src ? this._tint(src) : null;
    if (tint) {
      ctx.globalAlpha = tintAlpha * clamp01(t / this.cfg.inSec);
      ctx.drawImage(tint, x - s / 2, y - s / 2, s, s);
      ctx.globalAlpha = 1;
    }
    this._grow(ctx, img, FRONT, x, y, s, t - 0.06, alpha);
    // 결정 끝을 차례로 스치는 반짝임
    var w = this._t * 0.55 + i * 0.31;
    var h = BACK[(w | 0) * 3 % BACK.length];
    var k = Math.sin((w - (w | 0)) * Math.PI);
    var hr = s * (h[1] + h[2] * 0.42);
    this._glint(ctx, x + Math.cos(h[0]) * hr, y + Math.sin(h[0]) * hr, s * 0.16 * k, k * alpha);
    this._light(ctx, x, y, s, alpha * this.cfg.flashGlow * (1 - clamp01(t / 0.3)));
  };

  // 풀릴 때: 번쩍인 뒤 결정과 가루가 사방으로 흩어진다
  IceFx.prototype._burst = function (ctx, img, x, y, s, i, o, alpha) {
    var e = 1 - (1 - o) * (1 - o);
    var k;
    for (k = 0; k < ALL.length; k++) {
      var d = ALL[k];
      var r = s * (d[1] + e * 0.75);
      shard(ctx, img, d[3], x + Math.cos(d[0]) * r, y + Math.sin(d[0]) * r + s * 0.25 * o * o,
        d[0] + (seed(k, i) - 0.5) * 7 * e, s * d[2] * (1 - 0.45 * o), alpha * clamp01((1 - o) * 1.6));
    }
    for (k = 0; k < GLINTS; k++) {
      var q = seed(k, 5 + i) * TAU;
      var gr = s * (0.25 + e * (0.5 + seed(k, 9)));
      this._glint(ctx, x + Math.cos(q) * gr, y + Math.sin(q) * gr, s * 0.07 * (1 - o), alpha * (1 - o));
    }
    this._light(ctx, x, y, s * (0.7 + 0.5 * e), alpha * this.cfg.breakGlow * (1 - clamp01(o / 0.45)));
  };

  // 얼음색 그림. 처음 얼 때 만들고 최근 것만 남긴다
  IceFx.prototype._tint = function (src) {
    var at = this._tintSrc.indexOf(src);
    if (at >= 0) return this._tints[at];
    at = this._tintNext;
    this._tintNext = (at + 1) % TINT_MAX;
    this._tintSrc[at] = src;
    this._tints[at] = bakeTint(src);
    return this._tints[at];
  };

  POF.IceFx = IceFx;
})(window.POF = window.POF || {});
