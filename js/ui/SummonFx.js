// 소환 연출: 요정 가루가 소용돌이치며 모였다가 터져 흩날린 뒤 결과 공개 (2026-12-13 사용자 요청, 연출은 위임)
// - 결과는 연출 전에 이미 확정·저장된다 (SaveData.summon). 연출은 보여주기만 하고 아무것도 지급하지 않는다.
//   서버 저장 전환 시에도 "서버에서 결과 확정 → 응답 후 연출" 순서를 지켜, 연출 중 종료로 소환을 무효화하는 어뷰징을 막는다.
// - tier: 0 일반(파랑) / 1 고급 결과 포함(보라) / 2 5성 페어리 포함(금색 + 광선)
// - 화면을 누르면 건너뛴다 (소환 버튼 터치가 그대로 건너뛰기로 이어지지 않도록 시작 직후 잠깐 무시)
// - 입자는 미리 만든 배열을 재사용한다 (프레임마다 객체·문자열 생성 없음)
(function (POF) {
  'use strict';

  var W = 540, H = 960;          // 게임 논리 해상도
  var CX = W / 2, CY = H * 0.45; // 가루가 모이는 지점
  var N = 180;                   // 입자 수
  var GATHER = 1.1;              // 모이는 시간 (초)
  var BURST = 0.9;               // 터져 흩날리는 시간
  var FADE = 0.3;                // 덮개 사라지는 시간
  var SKIP_GUARD = 0.25;         // 시작 직후 터치 무시 (고스트 터치 방지)
  var RAYS = 10;                 // 5성 광선 수

  var PALETTE = [
    { dust: '#8FD3FF', glow: '#4DA3FF', clear: 'rgba(77, 163, 255, 0)' },
    { dust: '#D6A8FF', glow: '#B66BFF', clear: 'rgba(182, 107, 255, 0)' },
    { dust: '#FFE58A', glow: '#FFC83D', clear: 'rgba(255, 200, 61, 0)' }
  ];

  function SummonFx(root) {
    this.root = root;
    this.box = document.createElement('div');
    this.box.className = 'ui-summon-fx hidden';
    this.canvas = document.createElement('canvas');
    this.box.appendChild(this.canvas);
    root.appendChild(this.box);
    this.ctx = this.canvas.getContext('2d');

    // 부드러운 빛 (반지름 1 기준 원형 그라데이션, 그릴 때 변환으로 크기 조절) - 한 번만 만든다
    this._grad = [];
    for (var g = 0; g < PALETTE.length; g++) {
      var gr = this.ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      gr.addColorStop(0, '#FFFFFF');
      gr.addColorStop(0.22, '#FFFFFF');
      gr.addColorStop(0.45, PALETTE[g].glow);
      gr.addColorStop(1, PALETTE[g].clear);
      this._grad.push(gr);
    }

    // 입자 상태 (모으기: 극좌표, 터짐: 직교 좌표 + 속도)
    this.a0 = new Float32Array(N);   // 시작 각도
    this.r0 = new Float32Array(N);   // 시작 반지름
    this.w = new Float32Array(N);    // 회전 속도 (rad/s)
    this.d = new Float32Array(N);    // 출발 지연 (0~1, 모으기 구간 비율)
    this.sz = new Float32Array(N);   // 크기
    this.tw = new Float32Array(N);   // 반짝임 위상
    this.x = new Float32Array(N);
    this.y = new Float32Array(N);
    this.vx = new Float32Array(N);
    this.vy = new Float32Array(N);

    this.playing = false;
    this.t = 0;
    this.tier = 0;
    this.burstSet = false;
    this.onDone = null;
    this.onSound = null; // ('gather' / 'reveal', tier) 소리 연결용 (main.js)
    this._last = 0;
    this._scale = 1;

    var self = this;
    this._frame = function () { self._tick(); };
    this.box.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      e.stopPropagation();
      if (self.playing && self.t >= SKIP_GUARD) self._finish();
    });
  }

  SummonFx.prototype.play = function (tier, onDone) {
    this.tier = tier < 0 ? 0 : (tier > 2 ? 2 : tier);
    this.onDone = onDone;
    this.t = 0;
    this.burstSet = false;
    for (var i = 0; i < N; i++) {
      this.a0[i] = Math.random() * Math.PI * 2;
      this.r0[i] = 220 + Math.random() * 300;
      this.w[i] = (1.6 + Math.random() * 1.6) * (i % 2 === 0 ? 1 : 0.85);
      this.d[i] = Math.random() * 0.45;
      this.sz[i] = 1.5 + Math.random() * 3;
      this.tw[i] = Math.random() * Math.PI * 2;
    }
    this.box.classList.remove('hidden');
    this._resize();
    this.playing = true;
    this._last = performance.now();
    if (this.onSound) this.onSound('gather', this.tier);
    requestAnimationFrame(this._frame);
  };

  SummonFx.prototype._resize = function () {
    var cw = this.root.clientWidth || W;
    var ch = this.root.clientHeight || H;
    var dpr = window.devicePixelRatio || 1;
    this.canvas.width = Math.round(cw * dpr);
    this.canvas.height = Math.round(ch * dpr);
    this._scale = (cw / W) * dpr;
  };

  SummonFx.prototype._finish = function () {
    if (!this.playing) return;
    this.playing = false;
    if (!this.burstSet && this.onSound) this.onSound('reveal', this.tier); // 터지기 전에 건너뜀
    this.box.classList.add('hidden');
    var cb = this.onDone;
    this.onDone = null;
    if (cb) cb();
  };

  SummonFx.prototype._tick = function () {
    if (!this.playing) return;
    var now = performance.now();
    var dt = (now - this._last) / 1000;
    if (dt > 0.05) dt = 0.05;
    if (dt < 0) dt = 0;
    this._last = now;
    this.t += dt;
    if (this.t >= GATHER + BURST + FADE) {
      this._finish();
      return;
    }
    this._draw(dt);
    requestAnimationFrame(this._frame);
  };

  // 터지는 순간: 모인 입자를 중심에서 사방으로 날린다
  SummonFx.prototype._setBurst = function () {
    this.burstSet = true;
    if (this.onSound) this.onSound('reveal', this.tier);
    var power = this.tier === 2 ? 1.35 : 1;
    for (var i = 0; i < N; i++) {
      var a = Math.random() * Math.PI * 2;
      var sp = (180 + Math.random() * 520) * power;
      this.x[i] = CX + Math.cos(a) * 6;
      this.y[i] = CY + Math.sin(a) * 6;
      this.vx[i] = Math.cos(a) * sp;
      this.vy[i] = Math.sin(a) * sp - 60;
    }
  };

  SummonFx.prototype._draw = function (dt) {
    var ctx = this.ctx;
    var pal = PALETTE[this.tier];
    var t = this.t;
    var s = this._scale;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(s, 0, 0, s, 0, 0);

    // 덮개 (끝부분에서 사라짐)
    var cover = 1;
    if (t > GATHER + BURST) cover = 1 - (t - GATHER - BURST) / FADE;
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 0.86 * cover;
    ctx.fillStyle = '#07061A';
    ctx.fillRect(0, 0, W, this.canvas.height / s);

    ctx.globalCompositeOperation = 'lighter';
    var i, k, a, r, x, y, al, size;

    if (t < GATHER) {
      // 1) 모으기: 소용돌이치며 중심으로, 중심 빛은 점점 커진다
      var p = t / GATHER;
      this._glow(30 + p * p * 120, 0.35 + p * 0.65);

      ctx.fillStyle = pal.dust;
      for (i = 0; i < N; i++) {
        k = (p - this.d[i]) / (1 - this.d[i]);
        if (k <= 0) continue;
        if (k > 1) k = 1;
        var e = k * k * (3 - 2 * k);
        r = this.r0[i] * (1 - e);
        a = this.a0[i] + this.w[i] * t * (1 + e * 2);
        x = CX + Math.cos(a) * r;
        y = CY + Math.sin(a) * r * 0.82;
        al = (0.45 + 0.55 * Math.abs(Math.sin(this.tw[i] + t * 9))) * (k < 0.15 ? k / 0.15 : 1);
        ctx.globalAlpha = al;
        size = this.sz[i] * (1.2 - e * 0.6);
        ctx.fillRect(x - size, y - size, size * 2, size * 2);
        if (i % 6 === 0) {
          this._sparkle(x, y, size * 3, al);
          ctx.fillStyle = pal.dust;
        }
      }
      return;
    }

    // 2) 터짐: 섬광 + (5성) 광선 + 가루가 흩날리며 천천히 떨어진다
    if (!this.burstSet) this._setBurst();
    var b = (t - GATHER) / BURST;
    if (b > 1) b = 1;

    if (b < 0.6) this._glow(150 + b * 1100, 1 - b / 0.6);
    ctx.globalAlpha = (1 - b) * 0.8;
    ctx.strokeStyle = pal.glow;
    ctx.lineWidth = 10 * (1 - b) + 2;
    ctx.beginPath();
    ctx.arc(CX, CY, 40 + b * 420, 0, Math.PI * 2);
    ctx.stroke();

    if (this.tier === 2) {
      ctx.fillStyle = pal.glow;
      ctx.globalAlpha = (1 - b) * 0.6;
      var half = Math.PI / RAYS * 0.35;
      var len = 700;
      for (k = 0; k < RAYS; k++) {
        a = k * Math.PI * 2 / RAYS + t * 0.6;
        ctx.beginPath();
        ctx.moveTo(CX, CY);
        ctx.lineTo(CX + Math.cos(a - half) * len, CY + Math.sin(a - half) * len);
        ctx.lineTo(CX + Math.cos(a + half) * len, CY + Math.sin(a + half) * len);
        ctx.closePath();
        ctx.fill();
      }
    }

    var drag = Math.pow(0.06, dt);
    ctx.fillStyle = pal.dust;
    for (i = 0; i < N; i++) {
      this.vx[i] *= drag;
      this.vy[i] = this.vy[i] * drag + 140 * dt;
      this.x[i] += this.vx[i] * dt;
      this.y[i] += this.vy[i] * dt;
      al = (1 - b) * (0.5 + 0.5 * Math.abs(Math.sin(this.tw[i] + t * 11)));
      if (al <= 0) continue;
      ctx.globalAlpha = al;
      size = this.sz[i];
      ctx.fillRect(this.x[i] - size, this.y[i] - size, size * 2, size * 2);
      if (i % 5 === 0) {
        this._sparkle(this.x[i], this.y[i], size * 3.5, al);
        ctx.fillStyle = pal.dust;
      }
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  };

  // 중심의 부드러운 빛 (반지름 r, 투명도 al)
  SummonFx.prototype._glow = function (r, al) {
    var ctx = this.ctx;
    var s = this._scale;
    ctx.globalAlpha = al;
    ctx.fillStyle = this._grad[this.tier];
    ctx.setTransform(s * r, 0, 0, s * r, s * CX, s * CY);
    ctx.fillRect(-1, -1, 2, 2);
    ctx.setTransform(s, 0, 0, s, 0, 0);
  };

  // 네 갈래 반짝임 (흰색, 호출 뒤 fillStyle은 호출한 쪽이 되돌린다)
  SummonFx.prototype._sparkle = function (x, y, r, al) {
    var ctx = this.ctx;
    ctx.globalAlpha = al;
    ctx.fillStyle = '#FFFFFF';
    var q = r * 0.22;
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + q, y - q);
    ctx.lineTo(x + r, y);
    ctx.lineTo(x + q, y + q);
    ctx.lineTo(x, y + r);
    ctx.lineTo(x - q, y + q);
    ctx.lineTo(x - r, y);
    ctx.lineTo(x - q, y - q);
    ctx.closePath();
    ctx.fill();
  };

  POF.SummonFx = SummonFx;
})(window.POF = window.POF || {});
