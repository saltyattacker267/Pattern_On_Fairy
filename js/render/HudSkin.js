// 전투 HUD 부품 이미지 (기획서 3.6, 값은 config/balance.js hudSkin)
// - 틀은 9조각으로 나눠 그린다. 처음 그릴 때 쓸 크기로 한 번만 구워 두고, 이후 프레임은 구운 그림 1장만 그린다 (프레임 내 할당 없음).
// - 채움은 막대 전체 크기로 구운 뒤 비율만큼 잘라 그린다 (늘리지 않음).
// - 파일이 없거나 로드 전이면 ready()가 false이고, 그리는 쪽이 기존 모양을 쓴다.
(function (POF) {
  'use strict';

  function HudSkin(prefix, ext, cfg) {
    this.cfg = cfg;
    this._parts = {}; // 부품 이름 -> { img, ok, slice, width, canvas, w, h }
    for (var name in cfg.parts) {
      if (cfg.parts.hasOwnProperty(name)) this._parts[name] = load(prefix + name + ext, cfg.parts[name]);
    }
  }

  function load(path, part) {
    var e = { img: null, ok: false, slice: part.slice || 0, width: part.width || 0, canvas: null, w: 0, h: 0 };
    var img = new Image();
    img.onload = function () { e.ok = img.naturalWidth > 0; };
    img.src = path;
    e.img = img;
    return e;
  }

  HudSkin.prototype.ready = function (name) {
    var e = this._parts[name];
    return !!e && e.ok;
  };

  // w x h(논리 px) 크기로 굽는다. 조각 경계를 정수 픽셀에 맞춰 이음매가 비치지 않게 한다.
  function bake(e, w, h, scale) {
    var cv = document.createElement('canvas');
    var cw = Math.round(w * scale);
    var ch = Math.round(h * scale);
    cv.width = cw;
    cv.height = ch;
    var c = cv.getContext('2d');
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';
    var iw = e.img.naturalWidth;
    var ih = e.img.naturalHeight;
    if (!e.slice) {
      c.drawImage(e.img, 0, 0, cw, ch);
    } else {
      var s = e.slice;
      var d = Math.round(Math.min(e.width * scale, cw / 2, ch / 2));
      var sx = [0, s, iw - s, iw];
      var sy = [0, s, ih - s, ih];
      var dx = [0, d, cw - d, cw];
      var dy = [0, d, ch - d, ch];
      for (var r = 0; r < 3; r++) {
        for (var k = 0; k < 3; k++) {
          var dw = dx[k + 1] - dx[k];
          var dh = dy[r + 1] - dy[r];
          if (dw <= 0 || dh <= 0) continue;
          c.drawImage(e.img, sx[k], sy[r], sx[k + 1] - sx[k], sy[r + 1] - sy[r], dx[k], dy[r], dw, dh);
        }
      }
    }
    e.canvas = cv;
    e.w = w;
    e.h = h;
  }

  // 부품 전체를 그린다 (ready 확인 후 호출)
  HudSkin.prototype.draw = function (ctx, name, x, y, w, h) {
    var e = this._parts[name];
    if (e.w !== w || e.h !== h) bake(e, w, h, this.cfg.bakeScale);
    ctx.drawImage(e.canvas, x, y, w, h);
  };

  // 채움: 가로형은 왼쪽부터 ratio만큼
  HudSkin.prototype.drawFillX = function (ctx, name, x, y, w, h, ratio) {
    if (ratio <= 0) return;
    var e = this._parts[name];
    if (e.w !== w || e.h !== h) bake(e, w, h, this.cfg.bakeScale);
    ctx.drawImage(e.canvas, 0, 0, e.canvas.width * ratio, e.canvas.height, x, y, w * ratio, h);
  };

  // 채움: 세로형은 아래부터 ratio만큼
  HudSkin.prototype.drawFillY = function (ctx, name, x, y, w, h, ratio) {
    if (ratio <= 0) return;
    var e = this._parts[name];
    if (e.w !== w || e.h !== h) bake(e, w, h, this.cfg.bakeScale);
    var ch = e.canvas.height;
    ctx.drawImage(e.canvas, 0, ch * (1 - ratio), e.canvas.width, ch * ratio, x, y + h * (1 - ratio), w, h * ratio);
  };

  POF.HudSkin = HudSkin;
})(window.POF = window.POF || {});
