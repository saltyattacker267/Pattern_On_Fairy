// 동료 뒷모습 날갯짓 (2026-12-30 사용자 결정: 위아래로 움직이지 않고 접혔다 펴지기만 한다, 몸은 날개를 beats번 칠 때 한 번 오르내린다)
// - 몸과 양쪽 날개 그림(wing_split.py)을 작은 캔버스 한 장에 합친다. 그리는 쪽은 뒷모습 그림 대신 이 캔버스를 쓴다
// - 날개는 세로 띠로 나눠 폭을 줄인다. 바깥 띠일수록 늦게 접혀서 날개 끝이 뿌리를 따라온다
// - 반투명한 날개(wings.clear)는 뒤에 흰 바탕을 깔아, 몸은 비치고 전투 배경은 비치지 않는 원래 그림과 같게 한다
// - 날개보다 앞에 있는 것(화살 등)은 wings.front로 나눠 맨 위에 그린다
// - 캔버스는 화면에 보이는 크기의 cfg.detail배로 만들고 그릴 때 줄인다. 1배로 만들면 몸이 오르내릴 때
//   소수점 위치에 놓이면서 흐려진다 (2026-12-30 사용자 발견). 크기나 동료가 바뀔 때만 다시 만든다
(function (POF) {
  'use strict';

  var TAU = Math.PI * 2;
  var BOB_LEAD = 0.05; // 몸이 오르내리는 박자 보정 (주기 비율, 시험 페이지와 같은 값)

  function canvas(w, h) {
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  // 절반씩 줄여 가며 목표 크기에 맞춘다 (한 번에 많이 줄이면 가는 선이 끊긴다)
  function shrink(img, w, h) {
    var cur = img;
    var cw = img.naturalWidth;
    var ch = img.naturalHeight;
    do {
      cw = cw / 2 >= w ? Math.round(cw / 2) : w;
      ch = cw === w ? h : Math.round(ch / 2);
      var c = canvas(cw, ch);
      var g = c.getContext('2d');
      g.imageSmoothingQuality = 'high';
      g.drawImage(cur, 0, 0, cw, ch);
      cur = c;
    } while (cw !== w);
    return cur;
  }

  // cfg: Balance.wingFlap, slots: 편성 칸 수
  function WingFlap(cfg, slots) {
    this.cfg = cfg;
    this._slots = [];
    for (var i = 0; i < slots; i++) {
      this._slots.push({ src: null, w: 0, h: 0, body: null, left: null, right: null, front: null, backL: null, backR: null, out: null, g: null, sil: null, sg: null });
    }
  }

  // 몸이 오르내리는 거리 (그림 높이 hh 기준 px, 아래가 +). 날개를 wings.beats번 칠 때 한 번 오르내린다
  WingFlap.prototype.bob = function (time, hh, wings) {
    return this.cfg.bob * hh * Math.sin((time / (wings.sec * wings.beats) - BOB_LEAD) * TAU);
  };

  // 이번 프레임의 모습을 합쳐 돌려준다. parts: SpriteCache.partnerWings, wings: partners.js의 wings
  // hPx: 화면에 그려질 높이 (실제 픽셀), mirror: 왼쪽을 보는 그림이면 true (원본은 오른쪽)
  WingFlap.prototype.compose = function (slot, parts, wings, time, hPx, mirror) {
    var s = this._slots[slot];
    var h = Math.max(1, Math.min(parts.body.naturalHeight, Math.round(hPx * this.cfg.detail))); // 원본보다 키우지 않는다
    if (s.src !== parts || s.h !== h) this._build(s, parts, h, wings.clear);
    var g = s.g;
    var phase = time / wings.sec;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, s.w, s.h);
    if (mirror) g.setTransform(-1, 0, 0, 1, s.w, 0);
    if (wings.clear) {
      this._wing(s, s.backL, wings.left, phase, wings.lag);
      this._wing(s, s.backR, wings.right, phase, wings.lag);
    }
    g.drawImage(s.body, 0, 0);
    this._wing(s, s.left, wings.left, phase, wings.lag);
    this._wing(s, s.right, wings.right, phase, wings.lag);
    if (s.front) g.drawImage(s.front, 0, 0);
    return s.out;
  };

  // 방금 합친 모습의 단색 실루엣 (완충 빛이 날개를 따라 움직이게)
  WingFlap.prototype.silhouette = function (slot, color) {
    var s = this._slots[slot];
    var g = s.sg;
    g.globalCompositeOperation = 'copy';
    g.drawImage(s.out, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = color;
    g.fillRect(0, 0, s.w, s.h);
    return s.sil;
  };

  // 반투명한 날개 모양의 불투명한 흰 바탕 (겹쳐 그려 불투명하게 만든 뒤 흰색으로 채운다)
  function backing(wing) {
    var c = canvas(wing.width, wing.height);
    var g = c.getContext('2d');
    for (var i = 0; i < 4; i++) g.drawImage(wing, 0, 0);
    // 가장자리에 흰 테가 비치지 않게 조금 줄인다
    var full = canvas(c.width, c.height);
    full.getContext('2d').drawImage(c, 0, 0);
    var e = Math.max(1, Math.round(c.height * 0.002));
    g.globalCompositeOperation = 'destination-in';
    g.drawImage(full, e, 0);
    g.drawImage(full, -e, 0);
    g.drawImage(full, 0, e);
    g.drawImage(full, 0, -e);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = '#FFFFFF';
    g.fillRect(0, 0, c.width, c.height);
    return c;
  }

  WingFlap.prototype._build = function (s, parts, h, clear) {
    var w = Math.max(1, Math.round(h * parts.body.naturalWidth / parts.body.naturalHeight));
    s.src = parts;
    s.w = w;
    s.h = h;
    s.body = shrink(parts.body, w, h);
    s.left = shrink(parts.left, w, h);
    s.right = shrink(parts.right, w, h);
    s.front = parts.front ? shrink(parts.front, w, h) : null;
    s.backL = clear ? backing(s.left) : null;
    s.backR = clear ? backing(s.right) : null;
    s.out = canvas(w, h);
    s.g = s.out.getContext('2d');
    s.g.imageSmoothingQuality = 'high';
    s.sil = canvas(w, h);
    s.sg = s.sil.getContext('2d');
  };

  // wing: { root, tip } 날개 뿌리와 바깥 끝의 가로 위치 (그림 폭 비율)
  WingFlap.prototype._wing = function (s, img, wing, phase, lag) {
    var cfg = this.cfg;
    var g = s.g;
    var h = s.h;
    var root = Math.round(wing.root * s.w);
    var dir = wing.tip > wing.root ? 1 : -1;
    var n = cfg.strips;
    var step = Math.abs(wing.tip - wing.root) * s.w / n;
    var inner = Math.round(s.w * 0.046); // 뿌리 안쪽은 움직이지 않는다
    var ix = dir > 0 ? root - inner : root;
    g.drawImage(img, ix, 0, inner, h, ix, 0, inner, h);
    var x = root;
    for (var i = 0; i < n; i++) { // 띠의 경계를 픽셀에 맞춰 겹치지도 비지도 않게 한다 (반투명한 날개는 겹치면 세로선이 보인다)
      var u = (i + 1) / n;
      var k = 1 - cfg.fold * (0.5 - 0.5 * Math.cos((phase - lag * u) * TAU)) * Math.min(1, u * 3);
      var over = i < n - 1 ? 0 : s.w * 0.035; // 마지막 띠는 끝까지
      var sx = root + dir * i * step;
      var nx = x + dir * (step + over) * k;
      var d0 = Math.round(x);
      var d1 = Math.round(nx);
      if (d1 !== d0) {
        var left = dir > 0 ? sx : sx - step - over;
        g.drawImage(img, left, 0, step + over, h, Math.min(d0, d1), 0, Math.abs(d1 - d0), h);
      }
      x = nx;
    }
  };

  WingFlap.shrink = shrink; // 몬스터 그림도 같은 방법으로 줄인다 (SpriteCache.monster)
  POF.WingFlap = WingFlap;
})(window.POF = window.POF || {});
