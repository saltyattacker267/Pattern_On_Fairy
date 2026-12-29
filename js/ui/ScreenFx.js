// 메뉴 화면 배경 위를 떠다니는 빛 입자 (초기 화면의 반딧불, 로비의 공허 빛). 데이터는 config/screens.js
// 화면이 떠 있는 동안만 그린다. 입자는 미리 만든 배열을 재사용하고, 빛 그림은 색마다 한 번만 굽는다
(function (POF) {
  'use strict';

  var W = 540, H = 960; // 게임 논리 해상도
  var GLOW = 32;        // 빛 그림 크기 (px)
  var glows = {};

  function glow(color) {
    if (glows[color]) return glows[color];
    var c = document.createElement('canvas');
    c.width = c.height = GLOW;
    var g = c.getContext('2d');
    var r = g.createRadialGradient(GLOW / 2, GLOW / 2, 0, GLOW / 2, GLOW / 2, GLOW / 2);
    r.addColorStop(0, '#FFFFFF');
    r.addColorStop(0.25, color);
    r.addColorStop(1, color + '00'); // 같은 색으로 사라져야 가장자리가 검게 섞이지 않는다
    g.fillStyle = r;
    g.fillRect(0, 0, GLOW, GLOW);
    glows[color] = c;
    return c;
  }

  function between(r) {
    return r[0] + (r[1] - r[0]) * Math.random();
  }

  function ScreenFx() {
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'ui-screen-fx';
    this.canvas.width = W;
    this.canvas.height = H;
    this.ctx = this.canvas.getContext('2d');
    this._parts = [];
    this._raf = 0;
    this._last = 0;
    this._tick = this._tick.bind(this);
  }

  // cfg: config/screens.js의 화면 항목. 캔버스를 parent에 붙이고 시작한다
  ScreenFx.prototype.start = function (parent, cfg) {
    this.stop();
    this._parts = [];
    for (var l = 0; l < cfg.layers.length; l++) {
      var layer = cfg.layers[l];
      for (var i = 0; i < layer.count; i++) {
        var p = { layer: layer, img: glow(layer.colors[i % layer.colors.length]), x: 0, y: 0, vx: 0, vy: 0, size: 0, t: 0, life: 1, phase: 0 };
        this._spawn(p);
        p.t = p.life * Math.random(); // 처음부터 골고루 떠 있게
        this._parts.push(p);
      }
    }
    parent.appendChild(this.canvas);
    this._last = performance.now();
    this._raf = requestAnimationFrame(this._tick);
  };

  ScreenFx.prototype.stop = function () {
    cancelAnimationFrame(this._raf);
    this._raf = 0;
    if (this.canvas.parentNode) this.canvas.parentNode.removeChild(this.canvas);
  };

  ScreenFx.prototype._spawn = function (p) {
    var c = p.layer;
    p.x = Math.random() * W;
    p.y = between(c.from) * H;
    p.vx = between(c.vx);
    p.vy = between(c.vy);
    p.size = between(c.size);
    p.life = between(c.life);
    p.phase = Math.random() * 6.283;
    p.t = 0;
  };

  ScreenFx.prototype._tick = function (now) {
    var dt = Math.min(0.05, (now - this._last) / 1000);
    this._last = now;
    var ctx = this.ctx;
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < this._parts.length; i++) {
      var p = this._parts[i];
      p.t += dt;
      if (p.t >= p.life) this._spawn(p);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      var k = p.t / p.life;
      // 서서히 나타났다 사라지고, 그동안 깜빡인다
      ctx.globalAlpha = Math.sin(k * Math.PI) * (0.65 + 0.35 * Math.sin(p.phase + p.t * 5));
      ctx.drawImage(p.img, p.x + Math.sin(p.phase + p.t * 1.3) * p.layer.sway - p.size, p.y - p.size, p.size * 2, p.size * 2);
    }
    ctx.globalAlpha = 1;
    this._raf = requestAnimationFrame(this._tick);
  };

  POF.ScreenFx = ScreenFx;
})(window.POF = window.POF || {});
