// 보스 모습과 궤적 구조물 (기획서 4.6, 값은 config/balance.js boss.view)
// - 보스 일러스트: 2x2칸 크기. 패턴 구간에는 흐리고 채도 낮은 그림(잔상)이 구조물 뒤에서 필드 안을 튕겨 다닌다.
//   흐린 그림은 처음 한 번만 작게 줄였다 키워 구워 둔다 (캔버스 filter를 쓰지 못하는 iOS Safari 대응).
// - 구조물: 궤적 노드마다 매듭, 이어지는 두 노드 사이에 선분을 놓는다. 선분은 늘리지 않고 회전·반복한다.
//   골렘은 가로·세로 선분이 따로 있다 (stages[n].vertical).
// 전투 규칙은 모른다. 위치·노드·투명도는 FieldRenderer가 넘겨 준다. 프레임 내 할당 없음.
(function (POF) {
  'use strict';

  var IMG = 1024; // 구조물 이미지 한 변 (선분 자르는 값의 기준)

  function clamp01(v) {
    return v < 0 ? 0 : (v > 1 ? 1 : v);
  }

  function BossView(view, cfg, sprites) {
    this.view = view;
    this.cfg = cfg;
    this.sprites = sprites;
    this.x = 0;          // 튕겨 다니는 보스 중심
    this.y = 0;
    this._dx = 1;
    this._dy = 1;
    this.lift = 0;       // 위로 솟구쳐 사라지는 동안 올라간 정도 (0~1, 급강하 보스)
    this._shown = 1;     // 잔상 표시 정도 (발톱 방어 중에는 0으로)
    this._snake = null;  // 뱀 구조물 이미지가 없을 때 쓰는 초록색으로 물들인 구조물
    this._ghosts = {};   // 스테이지 번호 -> 흐린 그림
  }

  // 튕김 비행을 이 위치에서 시작한다
  BossView.prototype.resetFlight = function (x, y) {
    this.x = x;
    this.y = y;
    this._dx = Math.random() < 0.5 ? -1 : 1;
    this._dy = Math.random() < 0.5 ? -1 : 1;
    this._shown = 1;
  };

  BossView.prototype.size = function (cell) {
    return cell * this.view.bossSpriteRatio;
  };

  // 필드 가장자리에서 반사되는 등속 비행. visible이 false면 서서히 숨긴다.
  BossView.prototype.update = function (dt, cell, visible) {
    var g = this.cfg.ghost;
    var half = this.size(cell) / 2;
    var step = g.speed * dt * Math.SQRT1_2;
    this.x += this._dx * step * g.speedXRatio;
    this.y += this._dy * step;
    var minX = half;
    var maxX = this.view.width - half;
    var minY = this.view.fieldTop + half;
    var maxY = this.view.fieldBottom - half;
    if (this.x <= minX) { this.x = minX; this._dx = 1; }
    else if (this.x >= maxX) { this.x = maxX; this._dx = -1; }
    if (this.y <= minY) { this.y = minY; this._dy = 1; }
    else if (this.y >= maxY) { this.y = maxY; this._dy = -1; }
    var fade = dt / g.fadeSec;
    this._shown = clamp01(this._shown + (visible ? fade : -fade));
  };

  // 잔상을 바로 숨긴다 (이후 update의 visible로 서서히 다시 나타난다)
  BossView.prototype.hideGhost = function () {
    this._shown = 0;
    this.lift = 0;
  };

  // 선명한 보스 (등장 연출, 급강하). 이미지가 없으면 false
  BossView.prototype.drawIdle = function (ctx, stageNo, x, y, cell, scale, alpha) {
    var img = this.sprites.bossIdle(stageNo);
    if (!img) return false;
    var s = this.size(cell) * scale;
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, x - s / 2, y - s / 2, s, s);
    ctx.globalAlpha = 1;
    return true;
  };

  BossView.prototype.drawGhost = function (ctx, stageNo, cell, alpha) {
    var a = this.cfg.ghost.alpha * this._shown * alpha;
    if (a <= 0) return;
    var img = this._ghost(stageNo);
    if (!img) return;
    var s = this.size(cell);
    ctx.globalAlpha = a;
    ctx.drawImage(img, this.x - s / 2, this.y - s / 2 - this.lift * (this.y + s), s, s);
    ctx.globalAlpha = 1;
  };

  // 그로기 보스 본체 + 머리 위 헤롱거림. x, y: 2x2칸 중심
  BossView.prototype.drawGroggy = function (ctx, stageNo, x, y, cell, alpha, time) {
    if (alpha <= 0) return;
    var s = this.size(cell);
    var img = this.sprites.bossGroggy(stageNo);
    ctx.globalAlpha = alpha;
    if (img) ctx.drawImage(img, x - s / 2, y - s / 2, s, s);
    var dz = this.sprites.groggyDizzy();
    if (dz) {
      var g = this.cfg.groggy;
      var head = this.cfg.stages[stageNo].head;
      var w = cell * g.dizzyWidth;
      ctx.save();
      ctx.translate(x + (head.x - 0.5) * s + Math.sin(time * 3) * cell * 0.04, y + (head.y - 0.5) * s);
      ctx.rotate(Math.sin(time * 3 + 1) * g.swayRad);
      ctx.scale(1, g.dizzySquash);
      ctx.drawImage(dz, -w / 2, -w / 2, w, w);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  };

  // 약점 표시: 가운데가 비어 보스 그림이 보이는 얇은 고리 + 작은 중심점이 맥동한다
  BossView.prototype.drawWeakPoints = function (ctx, grid, nodes, cell, alpha, time) {
    var g = this.cfg.groggy;
    var r = cell * g.markerSize * (1 + 0.1 * Math.sin(time * 7));
    var a = alpha * g.markerAlpha;
    var img = this.sprites.fx('weakNode');
    for (var i = 0; i < nodes.length; i++) {
      var x = grid.x[nodes[i]];
      var y = grid.y[nodes[i]];
      ctx.globalAlpha = a;
      if (img) {
        ctx.drawImage(img, x - r, y - r, r * 2, r * 2);
        continue;
      }
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.strokeStyle = '#1A0828';
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.strokeStyle = '#D9A0FF';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = '#F3DCFF';
      ctx.beginPath();
      ctx.arc(x, y, r * 0.18, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };

  BossView.prototype._ghost = function (stageNo) {
    if (this._ghosts[stageNo]) return this._ghosts[stageNo];
    var img = this.sprites.bossIdle(stageNo);
    if (!img) return null;
    var g = this.cfg.ghost;
    // 절반씩 줄여야 계단 없이 고르게 흐려진다
    var cur = img;
    var size = 512;
    while (size > g.blurPx) {
      cur = redraw(cur, size);
      size = size / 2;
    }
    cur = redraw(cur, g.blurPx);
    var out = redraw(cur, 256);
    var c = out.getContext('2d');
    c.globalCompositeOperation = 'saturation';
    c.globalAlpha = g.desaturate;
    c.fillStyle = '#808080';
    c.fillRect(0, 0, 256, 256);
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'destination-in'; // 채도 막이 그림 밖으로 번진 부분을 지운다
    c.drawImage(cur, 0, 0, 256, 256);
    this._ghosts[stageNo] = out;
    return out;
  };

  function redraw(src, size) {
    var cv = document.createElement('canvas');
    cv.width = cv.height = size;
    var c = cv.getContext('2d');
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';
    c.drawImage(src, 0, 0, size, size);
    return cv;
  }

  BossView.prototype.structReady = function (stageNo) {
    return this.sprites.bossStruct(stageNo) !== null;
  };

  // 쌍두 공격 궤적 하나. snake: 뱀 구조물 여부. 이미지가 아직 없으면 보스 구조물을 초록색으로 물들여 쓴다.
  BossView.prototype.drawDual = function (ctx, grid, nodes, stageNo, snake, cell, build, burst, time) {
    if (!snake) {
      if (this.structReady(stageNo)) this.drawStruct(ctx, grid, nodes, stageNo, cell, build, burst, 1, 2, time);
    } else if (this.structReady('snake')) {
      this.drawStruct(ctx, grid, nodes, 'snake', cell, build, burst, 1, 2, time);
    } else if (this.structReady(stageNo)) {
      if (!this._snake) {
        var src = this.sprites.bossStruct(stageNo);
        this._snake = { joint: tint(src.joint, '#1FA84F'), segment: tint(src.segment, '#1FA84F'), segmentV: null };
      }
      this._drawStructSet(ctx, grid, nodes, this._snake, this.cfg.stages.snake, cell, build, burst, 1, 2, time);
    }
    if (burst > 0) return;
    // 양 끝 표시: 구조물 색의 고리
    var a = nodes[0];
    var b = nodes[nodes.length - 1];
    var r = cell * 0.36 * (1 + 0.08 * Math.sin(time * 7));
    ctx.globalAlpha = build;
    ctx.strokeStyle = this.cfg.stages[snake ? 'snake' : stageNo].glow;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(grid.x[a], grid.y[a], r, 0, Math.PI * 2);
    ctx.moveTo(grid.x[b] + r, grid.y[b]);
    ctx.arc(grid.x[b], grid.y[b], r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  };

  // 명암은 두고 색만 바꾼다
  function tint(img, color) {
    var out = redraw(img, 1024);
    var c = out.getContext('2d');
    c.globalCompositeOperation = 'color';
    c.fillStyle = color;
    c.fillRect(0, 0, 1024, 1024);
    c.globalCompositeOperation = 'destination-in';
    c.drawImage(img, 0, 0, 1024, 1024);
    return out;
  }

  // 구조물 조립. nodes: 화면에 보이는 궤적, build: 조립 진행도 0~1 (1이면 완성), burst: 흩어지는 진행도 0~1 (0이면 평소), phase: 0부터 (발광 세기)
  BossView.prototype.drawStruct = function (ctx, grid, nodes, stageNo, cell, build, burst, alpha, phase, time) {
    this._drawStructSet(ctx, grid, nodes, this.sprites.bossStruct(stageNo), this.cfg.stages[stageNo], cell, build, burst, alpha, phase, time);
  };

  BossView.prototype._drawStructSet = function (ctx, grid, nodes, set, sc, cell, build, burst, alpha, phase, time) {
    var st = this.cfg.struct;
    var n = nodes.length;
    var i;

    var segAlpha = burst > 0 ? alpha * clamp01(1 - burst * 2.5) : alpha; // 흩어질 때 선분이 먼저 사라진다
    // 페이즈가 오를수록 강해지는 발광
    var glow = st.glowAlpha[Math.min(phase, st.glowAlpha.length - 1)] * (0.8 + 0.2 * Math.sin(time * 4));
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = sc.glow;
    ctx.beginPath();
    ctx.moveTo(grid.x[nodes[0]], grid.y[nodes[0]]);
    for (i = 1; i < n; i++) ctx.lineTo(grid.x[nodes[i]], grid.y[nodes[i]]);
    ctx.globalAlpha = segAlpha * build * glow * 0.5;
    ctx.lineWidth = cell * st.glowWidth;
    ctx.stroke();
    ctx.globalAlpha = segAlpha * build * glow;
    ctx.lineWidth = cell * st.glowWidth * 0.6;
    ctx.stroke();

    if (sc.back) {
      // 어두운 받침 (선분)
      ctx.strokeStyle = '#141C1A';
      ctx.globalAlpha = segAlpha * build * sc.back;
      ctx.lineWidth = cell * sc.segment.scale * (sc.segment.to - sc.segment.from) / IMG;
      ctx.stroke();
    }

    // 일직선으로 지나는 가운데 노드는 매듭 없이 선분 하나로 잇는다 (양 끝만 눌러도 된다는 힌트, 2026-12-27 사용자 결정)
    var from = 0;
    for (i = 1; i < n; i++) {
      if (POF.PatternGrid.isPassNode(nodes, i, n)) continue;
      var sk = piece(build, i, n);
      if (sk > 0 && segAlpha > 0) this._drawSegment(ctx, set, sc, grid.x[nodes[from]], grid.y[nodes[from]], grid.x[nodes[i]], grid.y[nodes[i]], cell, segAlpha * sk);
      from = i;
    }
    // 매듭이 선분 이음새를 덮는다. 닫힌 궤적의 마지막 노드는 시작 노드와 같아 한 번만 그린다.
    var joints = nodes[n - 1] === nodes[0] ? n - 1 : n;
    for (i = 0; i < joints; i++) {
      if (POF.PatternGrid.isPassNode(nodes, i, n)) continue;
      var k = piece(build, i, n);
      if (k <= 0) continue;
      var e = k * (2 - k);
      var s = cell * sc.joint * (st.buildZoom + (1 - st.buildZoom) * e);
      // 흩어질 때: 중심에서 바깥으로 튕겨 나가며 떨어진다
      var bx = (grid.x[nodes[i]] - grid.cx + (i % 2 === 0 ? -1 : 1) * cell * 0.3) * burst * 0.9;
      var by = (grid.y[nodes[i]] - grid.cy) * burst * 0.6 + cell * (burst * burst * 1.8 - burst * 0.8);
      if (sc.back) {
        ctx.globalAlpha = alpha * k * (1 - burst) * sc.back;
        ctx.fillStyle = '#141C1A';
        ctx.beginPath();
        ctx.arc(grid.x[nodes[i]] + bx, grid.y[nodes[i]] + by, s * 0.36, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = alpha * k * (1 - burst);
      ctx.drawImage(set.joint, grid.x[nodes[i]] + bx - s / 2, grid.y[nodes[i]] + by - s / 2, s, s);
    }
    ctx.globalAlpha = 1;
  };

  // 앞쪽 조각부터 차례로 나타난다
  function piece(build, index, count) {
    if (build >= 1) return 1;
    return clamp01((build - index / count * 0.6) / 0.4);
  }

  BossView.prototype._drawSegment = function (ctx, set, sc, x0, y0, x1, y1, cell, alpha) {
    var dx = x1 - x0;
    var dy = y1 - y0;
    var len = Math.sqrt(dx * dx + dy * dy);
    var vertical = sc.vertical !== undefined && Math.abs(dx) < 1 && set.segmentV !== null;
    var part = vertical ? sc.vertical : sc.segment;
    var img = vertical ? set.segmentV : set.segment;
    var tile = cell * part.scale;                      // 이미지 1장이 차지하는 길이
    var thick = (part.to - part.from) / IMG * tile;
    ctx.globalAlpha = alpha;
    ctx.save();
    ctx.translate(x0, y0);
    var pos = 0;
    var d;
    if (vertical) {
      // 세로 이미지는 돌리지 않고 위에서 아래로 반복한다
      if (dy < 0) ctx.translate(0, dy);
      for (; pos < len; pos += tile) {
        d = Math.min(tile, len - pos);
        ctx.drawImage(img, part.from, 0, part.to - part.from, d / tile * IMG, -thick / 2, pos, thick, d + 0.5);
      }
    } else {
      ctx.rotate(Math.atan2(dy, dx));
      // 왼쪽으로 가는 선분은 그림 위아래가 뒤집히지 않게 한다
      if (dx < -0.5) ctx.scale(1, -1);
      for (; pos < len; pos += tile) {
        d = Math.min(tile, len - pos);
        ctx.drawImage(img, 0, part.from, d / tile * IMG, part.to - part.from, pos, -thick / 2, d + 0.5, thick);
      }
    }
    ctx.restore();
  };

  POF.BossView = BossView;
})(window.POF = window.POF || {});
