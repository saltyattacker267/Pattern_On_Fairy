// 돌진 가루: 공격하러 날아간 자리에 캐릭터 색 요정 가루가 흩날리다 천천히 사라진다 (2026-12-29 사용자 요청, 기획서 3.4)
// - 가루는 고정 크기 풀을 돌려 쓴다. 연속 공격 때 앞 공격의 가루도 수명만큼 남는다 (프레임 내 할당 없음).
// - 색마다 그림 3개(알갱이, 빛, 별)를 한 번만 굽는다. 알갱이는 그대로 그려 밝은 배경에서도 색이 남고, 빛과 별은 밝게 더한다.
// - 연출 전용이다. 값은 config/balance.js의 dashDust.
(function (POF) {
  'use strict';

  var TAU = Math.PI * 2;
  var PX = 64;            // 구운 그림 한 칸 크기
  var GRAIN = 0;          // 칸 번호: 알갱이
  var GLOW = 1;           // 빛
  var STAR = 2;           // 네 갈래 별

  // color: '#RRGGBB'
  function bake(color) {
    var c = typeof document === 'undefined' ? null : document.createElement('canvas');
    if (!c || !c.getContext) return null;
    c.width = PX * 3;
    c.height = PX;
    var g = c.getContext('2d');
    if (!g) return null;
    var n = parseInt(color.slice(1), 16);
    var rgb = ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255);
    var h = PX / 2;
    var r = g.createRadialGradient(h, h, 0, h, h, h);
    r.addColorStop(0, 'rgba(' + rgb + ',1)');
    r.addColorStop(0.55, 'rgba(' + rgb + ',0.9)');
    r.addColorStop(1, 'rgba(' + rgb + ',0)');
    g.fillStyle = r;
    g.fillRect(0, 0, PX, PX);
    r = g.createRadialGradient(PX + h, h, 0, PX + h, h, h);
    r.addColorStop(0, 'rgba(255,255,255,1)');
    r.addColorStop(0.14, 'rgba(255,255,255,0.8)');
    r.addColorStop(0.3, 'rgba(' + rgb + ',0.5)');
    r.addColorStop(1, 'rgba(' + rgb + ',0)');
    g.fillStyle = r;
    g.fillRect(PX, 0, PX, PX);
    // 별: 캐릭터 색 바깥 별 위에 흰 별을 작게 겹친다
    for (var pass = 0; pass < 2; pass++) {
      var out = h * (pass === 0 ? 0.98 : 0.62);
      g.fillStyle = pass === 0 ? color : '#FFFFFF';
      g.beginPath();
      for (var k = 0; k < 8; k++) {
        var q = k * Math.PI / 4;
        var rr = k % 2 ? out * 0.17 : out;
        g.lineTo(PX * 2 + h + Math.cos(q) * rr, h + Math.sin(q) * rr);
      }
      g.fill();
    }
    return c;
  }

  function DashDust(cfg) {
    this.cfg = cfg;
    this._head = 0;
    this._rest = 0;       // 다음 가루까지 남은 거리
    this._sheets = {};    // 색 -> 구운 그림
    this.img = new Array(cfg.max);
    this.x = new Float32Array(cfg.max);
    this.y = new Float32Array(cfg.max);
    this.vx = new Float32Array(cfg.max);
    this.vy = new Float32Array(cfg.max);
    this.age = new Float32Array(cfg.max);
    this.life = new Float32Array(cfg.max); // 0: 빈 칸
    this.size = new Float32Array(cfg.max);
    this.star = new Uint8Array(cfg.max);
    for (var i = 0; i < cfg.max; i++) this.img[i] = null;
  }

  DashDust.prototype.reset = function () {
    this._rest = 0;
    for (var i = 0; i < this.life.length; i++) this.life[i] = 0;
  };

  DashDust.prototype._sheet = function (color) {
    if (this._sheets[color] === undefined) this._sheets[color] = bake(color);
    return this._sheets[color];
  };

  DashDust.prototype._add = function (img, x, y, vx, vy) {
    var c = this.cfg;
    var i = this._head;
    this._head = (i + 1) % c.max;
    this.img[i] = img;
    this.x[i] = x;
    this.y[i] = y;
    this.vx[i] = vx;
    this.vy[i] = vy;
    this.age[i] = 0;
    this.life[i] = c.lifeMin + (c.lifeMax - c.lifeMin) * Math.random();
    var k = Math.random();
    this.size[i] = c.sizeMin + (c.sizeMax - c.sizeMin) * k * k; // 작은 가루가 더 많다
    this.star[i] = Math.random() < c.starRatio ? 1 : 0;
  };

  // 지나간 구간에 일정한 간격으로 뿌린다 (화면 주사율이 달라도 양이 같다)
  DashDust.prototype.trail = function (x0, y0, x1, y1, color) {
    var c = this.cfg;
    var dx = x1 - x0;
    var dy = y1 - y0;
    var len = Math.sqrt(dx * dx + dy * dy);
    var img = len > 0 ? this._sheet(color) : null;
    if (!img) return;
    var ux = dx / len;
    var uy = dy / len;
    var at = this._rest;
    for (; at < len; at += c.spacing) {
      var side = (Math.random() + Math.random() - 1); // 가운데에 많이 모인다
      var sp = side * c.spread;
      var along = c.drift * Math.random();
      this._add(img, x0 + ux * at - uy * side * c.width, y0 + uy * at + ux * side * c.width,
        -uy * sp + ux * along, ux * sp + uy * along);
    }
    this._rest = at - len;
  };

  // 노드에 닿는 순간 사방으로 튄다
  DashDust.prototype.burst = function (x, y, color) {
    var c = this.cfg;
    var img = this._sheet(color);
    if (!img) return;
    for (var i = 0; i < c.burst; i++) {
      var q = Math.random() * TAU;
      var v = c.burstSpeed * (0.35 + 0.65 * Math.random());
      this._add(img, x, y, Math.cos(q) * v, Math.sin(q) * v);
    }
  };

  DashDust.prototype.update = function (dt) {
    var c = this.cfg;
    var keep = Math.exp(-c.drag * dt);
    for (var i = 0; i < c.max; i++) {
      if (this.life[i] <= 0) continue;
      this.age[i] += dt;
      if (this.age[i] >= this.life[i]) {
        this.life[i] = 0;
        continue;
      }
      this.vx[i] *= keep;
      this.vy[i] = this.vy[i] * keep + c.fall * dt;
      this.x[i] += this.vx[i] * dt;
      this.y[i] += this.vy[i] * dt;
    }
  };

  DashDust.prototype.draw = function (ctx) {
    var c = this.cfg;
    for (var pass = 0; pass < 2; pass++) {
      if (pass === 1) ctx.globalCompositeOperation = 'lighter';
      for (var i = 0; i < c.max; i++) {
        if (this.life[i] <= 0) continue;
        var k = this.age[i] / this.life[i];
        var a = 1 - k * k; // 천천히 옅어진다
        var s = this.size[i] * (1 - 0.5 * k);
        var x = this.x[i];
        var y = this.y[i];
        if (pass === 0) {
          ctx.globalAlpha = a * c.grainAlpha;
          ctx.drawImage(this.img[i], GRAIN * PX, 0, PX, PX, x - s, y - s, s * 2, s * 2);
        } else if (this.star[i] === 1) {
          s *= 3.2 * (0.6 + 0.4 * Math.sin(this.age[i] * 22 + i)); // 깜빡인다
          ctx.globalAlpha = a;
          ctx.drawImage(this.img[i], STAR * PX, 0, PX, PX, x - s, y - s, s * 2, s * 2);
        } else {
          s *= c.glowSize;
          ctx.globalAlpha = a * c.glowAlpha;
          ctx.drawImage(this.img[i], GLOW * PX, 0, PX, PX, x - s, y - s, s * 2, s * 2);
        }
      }
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  };

  // 날아가는 캐릭터를 감싸는 빛
  DashDust.prototype.drawHead = function (ctx, x, y, r, color, alpha) {
    var img = this._sheet(color);
    if (!img || alpha <= 0) return;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, GLOW * PX, 0, PX, PX, x - r, y - r, r * 2, r * 2);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  };

  POF.DashDust = DashDust;
})(window.POF = window.POF || {});
