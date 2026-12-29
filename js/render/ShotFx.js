// 보스 투사체 (2026-12-29 사용자 요청, 기획서 4.6): 공격 직전 보스 앞에 작게 모였다가 커지며 주인공에게 날아와 터진다
// - 공통: 지나온 자리에 옅어지는 잔상, 뒤로 흐르는 바람 선, 닿는 순간 퍼지는 고리와 번쩍임
// - 보스별 꼬리: 바위(흙먼지·돌조각), 번개(지나온 길의 번개 줄기), 거미줄(보스와 이어진 실·독방울), 화염(불꼬리·불티), 공허(보랏빛 소용돌이·결정)
// 앞뒤 순서: 모이는 모습, 꼬리, 절반까지의 본체는 구조물 뒤(drawBack)에, 절반 이후의 본체와 터지는 모습은 구조물 앞(drawFront)에 그린다.
// 꼬리는 지나온 위치와 시간으로 계산하므로 입자를 저장하지 않는다. 연출 전용, 프레임 내 할당 없음. 값은 Balance.attackFx
(function (POF) {
  'use strict';

  var TAU = Math.PI * 2;
  var ROCK = 'rock';
  var BOLT = 'bolt';
  var WEB = 'web';
  var FIRE = 'fire';
  var VOID = 'void';

  // 번호로 정해지는 0~1 값
  function seed(i, k) {
    var s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
    return s - Math.floor(s);
  }

  // 가운데가 진한 둥근 얼룩 (rgb: '255,120,40')
  function bakeBlob(rgb) {
    var c = document.createElement('canvas');
    c.width = c.height = 64;
    var g = c.getContext('2d');
    var r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(' + rgb + ',1)');
    r.addColorStop(0.45, 'rgba(' + rgb + ',0.6)');
    r.addColorStop(1, 'rgba(' + rgb + ',0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
    return c;
  }

  function ShotFx(cfg) {
    this.cfg = cfg;
    this._blobs = {};
    this.x0 = 0;      // 출발 위치
    this.y0 = 0;
    this._x1 = 0;     // 도착 위치
    this._y1 = 0;
    this._cell = 0;
    this._t = 0;      // 던진 뒤 시간
    this._px = 0;     // _at()의 결과
    this._py = 0;
    this._ps = 0;
  }

  ShotFx.prototype._blob = function (rgb) {
    if (!this._blobs[rgb]) this._blobs[rgb] = bakeBlob(rgb);
    return this._blobs[rgb];
  };

  // 던져진 위치를 기억한다
  ShotFx.prototype.launch = function (x, y) {
    this.x0 = x;
    this.y0 = y;
  };

  // 날아온 정도 u(0~1)에서의 위치와 크기
  ShotFx.prototype._at = function (u) {
    var c = this.cfg;
    this._px = this.x0 + (this._x1 - this.x0) * u;
    this._py = this.y0 + (this._y1 - this.y0) * u;
    this._ps = this._cell * (c.shotChargeSize + (c.shotSize - c.shotChargeSize) * u);
  };

  // 길을 따라 남은 얼룩. 지나간 순간부터 life초 동안 커지며 옅어진다
  ShotFx.prototype._puffs = function (ctx, rgb, count, life, size, spread, rise, alpha, salt) {
    var img = this._blob(rgb);
    for (var n = 0; n < count; n++) {
      var u = (n + 0.5) / count;
      var k = (this._t - Math.sqrt(u) * this.cfg.shotSec) / life;
      if (k < 0 || k >= 1) continue;
      this._at(u);
      var r = this._ps * size * (0.55 + 0.6 * k) * (0.7 + 0.6 * seed(n, salt));
      var x = this._px + (seed(n, salt + 1) - 0.5) * this._ps * spread * (1 + k);
      var y = this._py + (seed(n, salt + 2) - 0.5) * this._ps * spread * (1 + k) - rise * this._cell * k;
      ctx.globalAlpha = alpha * (1 - k);
      ctx.drawImage(img, x - r, y - r, r * 2, r * 2);
    }
  };

  // 길을 따라 떨어져 나온 각진 조각
  ShotFx.prototype._chips = function (ctx, color, count, life, size, fall, salt) {
    ctx.fillStyle = color;
    for (var n = 0; n < count; n++) {
      var u = 0.1 + 0.9 * (n + 0.5) / count;
      var k = (this._t - Math.sqrt(u) * this.cfg.shotSec) / life;
      if (k < 0 || k >= 1) continue;
      this._at(u);
      var q = seed(n, salt) * TAU;
      var d = this._ps * (0.3 + 0.75 * k);
      var r = this._ps * size * (0.5 + seed(n, salt + 1)) * (1 - 0.6 * k);
      ctx.save();
      ctx.translate(this._px + Math.cos(q) * d, this._py + Math.sin(q) * d + fall * this._cell * k * k);
      ctx.rotate(q + k * 6);
      ctx.globalAlpha = 1 - k * k;
      ctx.beginPath();
      ctx.moveTo(-r, -r * 0.5);
      ctx.lineTo(r * 0.4, -r);
      ctx.lineTo(r, r * 0.3);
      ctx.lineTo(-r * 0.3, r);
      ctx.fill();
      ctx.restore();
    }
  };

  // 뒤로 흐르는 바람 선. 보스 쪽으로 갈수록 모여 멀리서 날아온 느낌을 준다
  ShotFx.prototype._wind = function (ctx, x, y, s, ux, uy, alpha) {
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineCap = 'round';
    for (var i = 0; i < 10; i++) {
      var side = (i / 9 - 0.5) * 1.25 * s;
      var from = s * (0.15 + 0.35 * seed(i, 3));
      var to = from + s * (0.35 + 0.65 * seed(i + ((this._t * 24) | 0), 4));
      ctx.globalAlpha = alpha * (0.25 + 0.45 * seed(i, 5));
      ctx.lineWidth = 1 + 2 * seed(i, 6);
      ctx.beginPath();
      ctx.moveTo(x + ux * from - uy * side, y + uy * from + ux * side);
      ctx.lineTo(x + ux * to - uy * side * 0.55, y + uy * to + ux * side * 0.55);
      ctx.stroke();
    }
  };

  // 출발한 곳까지 이어진 번개 줄기 (1초에 약 24번 모양이 바뀐다)
  ShotFx.prototype._bolt = function (ctx, x, y, s, alpha) {
    var f = (this._t * 24) | 0;
    var dx = this.x0 - x;
    var dy = this.y0 - y;
    for (var b = 0; b < 2; b++) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (var i = 1; i <= 8; i++) {
        var w = (seed(i + b * 20, f) - 0.5) * (i < 8 ? 0.3 : 0);
        ctx.lineTo(x + dx * i / 8 - dy * w, y + dy * i / 8 + dx * w);
      }
      ctx.globalAlpha = alpha * (b === 0 ? 0.8 : 0.5);
      ctx.strokeStyle = '#FFB81F';
      ctx.lineWidth = s * (b === 0 ? 0.06 : 0.03);
      ctx.stroke();
      ctx.strokeStyle = '#FFF6C8';
      ctx.lineWidth = s * (b === 0 ? 0.022 : 0.012);
      ctx.stroke();
    }
  };

  // 거미줄 가장자리에서 보스까지 이어진 실
  ShotFx.prototype._strands = function (ctx, x, y, s, turn, alpha) {
    ctx.strokeStyle = '#D9D3C0';
    for (var i = 0; i < 6; i++) {
      var q = turn + i * TAU / 6;
      ctx.globalAlpha = alpha * 0.6;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(q) * s * 0.42, y + Math.sin(q) * s * 0.42);
      ctx.quadraticCurveTo((x + this.x0) / 2 + Math.cos(q) * s * 0.12, (y + this.y0) / 2 + Math.sin(q) * s * 0.12, this.x0, this.y0);
      ctx.stroke();
    }
  };

  ShotFx.prototype._drawImg = function (ctx, img, x, y, s, turn, alpha) {
    if (alpha <= 0) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn);
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, -s / 2, -s / 2, s, s);
    ctx.restore();
  };

  // 공격 직전: 보스 앞에서 기운이 모이며 투사체가 생긴다 (k: 모인 정도 0~1)
  ShotFx.prototype.drawCharge = function (ctx, stageNo, img, x, y, cell, k, time) {
    var def = this.cfg.shots[stageNo];
    var s = cell * this.cfg.shotChargeSize * k;
    var blob = this._blob(def.rgb);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < 7; i++) {
      var p = (time * 1.8 + seed(i, 1)) % 1;
      var q = seed(i, 2) * TAU + p * 1.5;
      var d = cell * 0.95 * (1 - p);
      var r = cell * 0.09 * p;
      ctx.globalAlpha = k * p;
      ctx.drawImage(blob, x + Math.cos(q) * d - r, y + Math.sin(q) * d - r, r * 2, r * 2);
    }
    ctx.globalAlpha = 0.6 * k;
    ctx.drawImage(blob, x - s, y - s, s * 2, s * 2);
    ctx.restore();
    this._drawImg(ctx, img, x, y, s, time * def.spin, k);
    ctx.globalAlpha = 1;
  };

  // 잔상과 본체 중 이번 층에 속한 것만 그린다 (front: 구조물 앞)
  ShotFx.prototype._body = function (ctx, def, img, reach, fade, t, front) {
    var at = this.cfg.shotFrontAt;
    var turn = t * def.spin;
    var live = 1 - fade;
    // 잔상 (뒤쪽일수록 작고 옅다)
    for (var g = 3; g >= 1; g--) {
      var u = reach - 0.13 * g * (1 - fade * 0.6);
      if (u <= 0 || (u >= at) !== front) continue;
      this._at(u);
      this._drawImg(ctx, img, this._px, this._py, this._ps, turn - g * 0.12 * def.spin, (0.36 - 0.09 * g) * live);
    }
    if ((reach >= at) !== front) return;
    // 본체. 거미줄은 날아오며 활짝 펼쳐진다
    this._at(reach);
    var size = this._ps * (1 + 0.35 * fade);
    if (def.style === WEB) size *= 0.55 + 0.45 * Math.min(1, reach * 1.5);
    this._drawImg(ctx, img, this._px, this._py, size, turn, live * live);
  };

  // 구조물보다 먼저 그린다: 꼬리와 날아오는 앞 절반
  // x1, y1: 맞는 위치, reach: 날아온 정도, fade: 닿은 뒤 진행도, t: 던진 뒤 시간
  ShotFx.prototype.drawBack = function (ctx, stageNo, img, x1, y1, cell, reach, fade, t) {
    var def = this.cfg.shots[stageNo];
    var style = def.style;
    this._x1 = x1;
    this._y1 = y1;
    this._cell = cell;
    this._t = t;
    this._at(reach);
    var x = this._px;
    var y = this._py;
    var s = this._ps;
    var dx = this.x0 - x1;
    var dy = this.y0 - y1;
    var len = Math.sqrt(dx * dx + dy * dy) || 1;
    var ux = dx / len; // 날아온 쪽 방향
    var uy = dy / len;
    var turn = t * def.spin;
    var live = 1 - fade;
    ctx.save();

    // 꼬리 (본체 뒤)
    if (style === ROCK) {
      this._puffs(ctx, '148,132,104', 16, 0.34, 0.34, 0.5, 0.15, 0.55, 10);
    } else if (style === FIRE) {
      this._puffs(ctx, '190,30,10', 18, 0.32, 0.36, 0.25, 0.5, 0.6, 20);
      ctx.globalCompositeOperation = 'lighter';
      this._puffs(ctx, '255,130,30', 18, 0.26, 0.26, 0.3, 0.7, 0.8, 23);
      ctx.globalCompositeOperation = 'source-over';
    } else if (style === VOID) {
      this._puffs(ctx, '38,10,70', 16, 0.36, 0.34, 0.35, 0.1, 0.7, 30);
      ctx.globalCompositeOperation = 'lighter';
      this._puffs(ctx, '140,70,255', 14, 0.26, 0.16, 0.7, 0.2, 0.75, 33);
      ctx.globalCompositeOperation = 'source-over';
    } else if (style === BOLT) {
      ctx.globalCompositeOperation = 'lighter';
      this._puffs(ctx, '255,190,50', 10, 0.2, 0.2, 0.35, 0, 0.5, 40);
      ctx.globalCompositeOperation = 'source-over';
      this._bolt(ctx, x, y, s, live * live);
    } else if (style === WEB) {
      this._strands(ctx, x, y, s, turn, live * live);
      this._puffs(ctx, '165,225,50', 12, 0.34, 0.07, 0.9, -0.5, 0.95, 50);
    }
    if (reach > 0.02) this._wind(ctx, x, y, s, ux, uy, Math.min(1, reach * 1.8) * live * live);
    this._body(ctx, def, img, reach, fade, t, false);
    ctx.restore();
    ctx.globalAlpha = 1;
  };

  // 구조물과 캐릭터 위에 그린다: 날아오는 뒤 절반과 터지는 모습 (같은 프레임의 drawBack 다음에 부른다)
  ShotFx.prototype.drawFront = function (ctx, stageNo, img, reach, fade, t, glow) {
    var def = this.cfg.shots[stageNo];
    var style = def.style;
    var live = 1 - fade;
    ctx.save();
    this._body(ctx, def, img, reach, fade, t, true);

    if (style === ROCK) this._chips(ctx, '#4A463F', 12, 0.36, 0.05, 0.9, 60);
    else if (style === VOID) this._chips(ctx, '#9A62F0', 10, 0.36, 0.035, 0, 63);
    else if (style === FIRE) this._chips(ctx, '#FFC04A', 12, 0.32, 0.018, -0.7, 66);

    // 닿는 순간
    if (fade > 0) {
      this._at(reach);
      var x = this._px;
      var y = this._py;
      var s = this._ps;
      var e = 1 - live * live;
      ctx.globalCompositeOperation = 'lighter';
      var flash = 1 - fade / 0.45;
      if (flash > 0) {
        var r = s * (0.5 + 0.6 * e);
        ctx.globalAlpha = 0.85 * flash;
        ctx.drawImage(this._blob(def.rgb), x - r, y - r, r * 2, r * 2);
      }
      ctx.globalAlpha = 0.7 * live;
      ctx.strokeStyle = glow;
      ctx.lineWidth = s * 0.025 * live + 1;
      ctx.beginPath();
      ctx.arc(x, y, s * (0.3 + 0.55 * e), 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  };

  POF.ShotFx = ShotFx;
})(window.POF = window.POF || {});
