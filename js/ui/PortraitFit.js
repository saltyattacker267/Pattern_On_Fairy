// 작은 초상화와 아티팩트 아이콘을 화면 픽셀 수에 딱 맞춰 그린다 (선의 자글거림 방지)
// 편성 슬롯 이하 크기에만 쓰고, 그보다 크게 보이면 배경의 줄인 그림을 그대로 둔다 (2026-12-30 사용자 결정)
(function (POF) {
  'use strict';

  var SHARPEN_MAX_PX = 640; // 선명도를 되살리는 그림은 줄인 그림의 원래 폭까지 맞춘다 (portrait_bake.py의 WIDTH)
  var CACHE_MAX = 40; // 크기별로 줄여 둔 그림 수. 넘으면 비운다 (창 크기를 계속 바꿀 때)

  function scaled(src, w, h) {
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    var g = c.getContext('2d');
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    g.drawImage(src, 0, 0, w, h);
    return c;
  }

  // 줄이면서 빠진 선명함을 되살리는 필터 (이웃 픽셀과의 차이를 amount만큼 키운다). canvas의 filter에 넣을 값을 돌려준다
  // 픽셀을 직접 읽는 방식은 index.html을 파일로 열면 막히므로 SVG 필터를 쓴다
  function sharpenFilter(amount) {
    var id = 'pof-sharpen-' + Math.round(amount * 100);
    if (!document.getElementById(id)) {
      var ns = 'http://www.w3.org/2000/svg';
      var svg = document.createElementNS(ns, 'svg');
      svg.setAttribute('width', 0);
      svg.setAttribute('height', 0);
      svg.style.position = 'absolute';
      var filter = document.createElementNS(ns, 'filter');
      filter.setAttribute('id', id);
      filter.setAttribute('color-interpolation-filters', 'sRGB');
      filter.setAttribute('x', 0);
      filter.setAttribute('y', 0);
      filter.setAttribute('width', 1);
      filter.setAttribute('height', 1);
      var matrix = document.createElementNS(ns, 'feConvolveMatrix');
      var n = -amount;
      matrix.setAttribute('order', 3);
      matrix.setAttribute('kernelMatrix', [0, n, 0, n, 1 + amount * 4, n, 0, n, 0].join(' '));
      filter.appendChild(matrix);
      svg.appendChild(filter);
      document.body.appendChild(svg);
    }
    return 'url(#' + id + ')';
  }

  // maxPx: 그림 전체가 화면 픽셀로 이 폭 이하로 그려질 때만 맞춘다
  function PortraitFit(maxPx) {
    this.maxPx = maxPx;
    this._imgs = {};   // 경로 -> Image
    this._cache = {};  // 경로|폭 -> canvas
    this._count = 0;
    var self = this;
    this._ro = window.ResizeObserver ? new ResizeObserver(function (list) {
      for (var i = 0; i < list.length; i++) {
        var box = list[i].target;
        if (!box.isConnected) self._ro.unobserve(box); // 화면이 바뀌어 사라진 칸
        else self._fit(box, list[i].contentRect.width, list[i].contentRect.height);
      }
    }) : null;
  }

  // box: 배경에 줄인 그림이 깔린 칸. zoom: 칸 폭 대비 그림 폭, px·py: 배경 위치 (%)
  // sharpen: 선명함을 되살리는 세기 (없으면 0). 쓰면 칸 위치가 소수 픽셀이어도 그림을 화면 픽셀에 맞춘다
  PortraitFit.prototype.add = function (box, src, zoom, px, py, sharpen) {
    if (!this._ro) return;
    box._fit = { src: src, zoom: zoom, px: px / 100, py: py / 100, sharpen: sharpen || 0, canvas: null };
    this._ro.observe(box);
  };

  PortraitFit.prototype._fit = function (box, w, h) {
    var f = box._fit;
    var dpr = window.devicePixelRatio || 1;
    var iw = Math.round(w * f.zoom * dpr);
    if (iw < 1 || iw > (f.sharpen ? SHARPEN_MAX_PX : this.maxPx)) {
      if (f.canvas) f.canvas.style.display = 'none';
      box.style.backgroundImage = 'url("' + f.src + '")';
      return;
    }
    var img = this._imgs[f.src];
    if (!img) {
      img = this._imgs[f.src] = new Image();
      img.src = f.src;
    }
    if (!img.complete) {
      var self = this;
      img.addEventListener('load', function () {
        if (box.isConnected) self._fit(box, w, h);
      }, { once: true });
      return;
    }
    if (!img.naturalWidth) return; // 불러오지 못함
    var pic = this._shrink(img, f.src, iw);
    var c = f.canvas;
    if (!c) {
      c = f.canvas = document.createElement('canvas');
      c.className = 'ui-portrait-fit';
      box.insertBefore(c, box.firstChild); // 초상화 위에 얹은 표시(돌파 줄 등)를 가리지 않게 맨 뒤에 둔다
    }
    c.style.display = '';
    box.style.backgroundImage = 'none'; // 뒤의 줄인 그림과 두 겹으로 겹치지 않게
    c.width = Math.round(w * dpr);
    c.height = Math.round(h * dpr);
    c.style.width = c.width / dpr + 'px';
    c.style.height = c.height / dpr + 'px';
    var g = c.getContext('2d');
    if (f.sharpen) {
      var r = box.getBoundingClientRect();
      c.style.left = Math.round(r.left * dpr) / dpr - r.left + 'px';
      c.style.top = Math.round(r.top * dpr) / dpr - r.top + 'px';
      g.filter = sharpenFilter(f.sharpen);
    }
    g.drawImage(pic, Math.round((c.width - pic.width) * f.px), Math.round((c.height - pic.height) * f.py));
  };

  // 절반씩 줄여 가며 목표 폭에 맞춘다 (한 번에 많이 줄이면 가는 선이 끊긴다)
  PortraitFit.prototype._shrink = function (img, src, w) {
    var key = src + '|' + w;
    if (this._cache[key]) return this._cache[key];
    var aspect = img.naturalHeight / img.naturalWidth;
    var cur = img;
    var cw = img.naturalWidth;
    while (cw / 2 >= w) {
      cw = Math.round(cw / 2);
      cur = scaled(cur, cw, Math.round(cw * aspect));
    }
    if (cw !== w || cur === img) cur = scaled(cur, w, Math.round(w * aspect));
    if (this._count >= CACHE_MAX) {
      this._cache = {};
      this._count = 0;
    }
    this._cache[key] = cur;
    this._count++;
    return cur;
  };

  POF.PortraitFit = PortraitFit;
})(window.POF = window.POF || {});
