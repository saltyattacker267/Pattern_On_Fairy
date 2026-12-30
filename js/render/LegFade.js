// 캐릭터 다리를 터치 영역 쪽으로 갈수록 흐려지게 한다 (2026-12-30 사용자 결정, 이전에는 경계에서 잘렸다)
// - 캐릭터를 그리기 전에 그 자리의 배경을 떠 두고(begin), 다 그린 뒤 아래로 갈수록 진하게 다시 덮는다(end)
// - 캐릭터는 한 번에 통째로 그리므로 터치 영역 경계에 이음새가 생기지 않는다
(function (POF) {
  'use strict';

  // top: 흐려지기 시작하는 높이 (터치 영역 위쪽 끝), cfg: Balance.legFade
  function LegFade(view, top, cfg) {
    this.view = view;
    this.top = top;
    this.bottom = top + cfg.height; // 캐릭터를 그리는 아래쪽 한계 (여기서는 완전히 투명)
    this.cfg = cfg;
    this._layer = document.createElement('canvas');
    this._g = this._layer.getContext('2d');
    this._mask = null;
    this._y = 0;
    this._ready = false;
  }

  LegFade.prototype.begin = function (ctx) {
    var cv = ctx.canvas;
    var k = cv.height / this.view.height;
    var y = Math.floor(this.top * k);
    var h = Math.ceil(this.bottom * k) + 1 - y;
    var g = this._g;
    if (this._layer.width !== cv.width || this._layer.height !== h || this._y !== y) {
      this._layer.width = cv.width;
      this._layer.height = h;
      this._y = y;
      var stops = this.cfg.stops;
      this._mask = g.createLinearGradient(0, 0, 0, this.cfg.height * k);
      for (var i = 0; i < stops.length; i++) this._mask.addColorStop(stops[i][0], 'rgba(0,0,0,' + (1 - stops[i][1]) + ')');
    }
    g.globalCompositeOperation = 'copy';
    g.drawImage(cv, 0, -y);
    g.globalCompositeOperation = 'destination-in';
    g.fillStyle = this._mask;
    g.fillRect(0, 0, this._layer.width, h);
    this._ready = true;
  };

  LegFade.prototype.end = function (ctx) {
    if (!this._ready) return;
    this._ready = false;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0); // 화면이 흔들릴 때도 떠 둔 자리에 그대로 덮는다
    ctx.globalAlpha = 1;
    ctx.drawImage(this._layer, 0, this._y);
    ctx.restore();
  };

  POF.LegFade = LegFade;
})(window.POF = window.POF || {});
