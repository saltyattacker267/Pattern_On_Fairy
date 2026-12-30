// 보스 모습과 궤적 구조물 (기획서 4.6, 값은 config/balance.js boss.view)
// - 보스 일러스트: 2x2칸 크기. 패턴 구간에는 흐리고 채도 낮은 그림(잔상)이 구조물 뒤에서 필드 안을 튕겨 다닌다.
//   흐린 그림은 처음 한 번만 작게 줄였다 키워 구워 둔다 (캔버스 filter를 쓰지 못하는 iOS Safari 대응).
// - 구조물: 궤적 노드마다 매듭, 이어지는 두 노드 사이에 선분을 놓는다. 선분은 늘리지 않고 회전·반복한다.
//   골렘은 가로·세로 선분이 따로 있다 (stages[n].vertical).
// 전투 규칙은 모른다. 위치·노드·투명도는 FieldRenderer가 넘겨 준다. 프레임 내 할당 없음.
(function (POF) {
  'use strict';

  // 충격 빛줄기의 꺾임 (고르지 않게, 양 끝은 0)
  var BOLT = [0, 0.5, -0.35, 0.9, 0.2, -0.8, 0.35, -0.25, 0.75, -0.6, 0.15, -0.4, 0];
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
    this._flashes = {};  // 스테이지 번호 -> { 색: 실루엣 } (움찔할 때 공격한 요정의 색으로 번쩍인다)
    this._red = null;    // 힘을 모을 때 뒤쪽 붉은 빛
    this.ox = 0;         // 반응으로 밀려난 거리와 커진 배율 (얼음도 이 값을 따라간다)
    this.oy = 0;
    this.zoom = 1;
    this.clearReact();
  }

  // 반응을 모두 없앤다
  BossView.prototype.clearReact = function () {
    this._linkT = -1;    // 충격 빛줄기 경과 시간 (-1: 없음)
    this._linkX = 0;     // 맞은 노드 위치
    this._linkY = 0;
    this._flinchT = -1;  // 움찔 경과 시간 (-1: 없음)
    this._push = 1;      // 움찔 세기
    this._hitColor = '#FFFFFF'; // 공격한 요정의 색
    this._dirX = 0;      // 밀려나는 방향
    this._dirY = -1;
    this._wind = 0;      // 힘을 모은 정도 (0~1)
    this.ox = 0;
    this.oy = 0;
    this.zoom = 1;
  };

  // 구조물이 맞았다 (x, y: 맞은 노드, color: 공격한 요정의 색). 빛줄기가 닿으면 보스가 움찔한다
  BossView.prototype.hit = function (x, y, crit, color) {
    this._hitColor = color;
    this._linkT = 0;
    this._linkX = x;
    this._linkY = y;
    this._push = crit ? this.cfg.react.critMult : 1;
  };

  // 빛줄기 없이 바로 움찔한다 (동료 피해 스킬)
  BossView.prototype.flinch = function (color) {
    this._hitColor = color;
    this._push = this.cfg.react.critMult;
    this._flinchT = 0;
    this._dirX = 0;
    this._dirY = -1;
  };

  // 공격 직전 힘을 모은 정도 (보스가 숨어 있으면 0에 가깝다)
  BossView.prototype.charge = function () {
    return this._wind * this._shown;
  };

  // windup: 공격 직전 붉게 빛나는 정도 (0~1, 음수면 지금 정도를 유지)
  // reach: 플레이어(tx, ty)에게 달려든 정도 (0~1, AttackFx). 빛줄기가 보스에 닿은 프레임에 true
  BossView.prototype.updateReact = function (dt, cell, windup, time, reach, tx, ty) {
    var r = this.cfg.react;
    var arrived = false;
    if (this._linkT >= 0) {
      var before = this._linkT;
      this._linkT += dt;
      if (before < r.linkSec && this._linkT >= r.linkSec) {
        arrived = true;
        this._flinchT = 0;
        var dx = this.x - this._linkX;
        var dy = this.y - this._linkY;
        var len = Math.sqrt(dx * dx + dy * dy);
        this._dirX = len > 1 ? dx / len : 0;
        this._dirY = len > 1 ? dy / len : -1;
      }
      if (this._linkT >= r.linkSec + r.linkFadeSec) this._linkT = -1;
    }
    if (windup >= 0) this._wind += (windup - this._wind) * Math.min(1, dt * 14);
    this.ox = this._wind * Math.sin(time * 55) * cell * 0.025; // 힘을 모으며 떤다
    this.oy = 0;
    this.zoom = 1;
    if (this._flinchT >= 0) {
      this._flinchT += dt;
      var p = this._flinchT / r.flinchSec;
      if (p >= 1) {
        this._flinchT = -1;
      } else {
        var k = Math.min(1, p / 0.15) * (1 - p) * (1 - p); // 확 밀렸다가 천천히 돌아온다
        var d = k * r.flinchPush * this._push * cell;
        this.ox += this._dirX * d + Math.sin(this._flinchT * 75) * d * 0.35;
        this.oy += this._dirY * d;
        this.zoom *= 1 - 0.07 * k * this._push;
      }
    }
    if (reach > 0) {
      this.ox += (tx - this.x) * r.lungeReach * reach;
      this.oy += (ty - this.y) * r.lungeReach * reach;
      this.zoom *= 1 + r.lungeScale * reach;
    }
    return arrived;
  };

  // 맞은 노드에서 보스로 튀는 충격 빛줄기 (구조물보다 위에 그린다). 앞머리가 먼저 가고 꼬리가 따라간다
  BossView.prototype.drawLink = function (ctx) {
    if (this._linkT < 0 || this._shown <= 0) return;
    var r = this.cfg.react;
    var head = clamp01(this._linkT / r.linkSec);
    var tail = clamp01((this._linkT - r.linkSec) / r.linkFadeSec);
    var dx = this.x + this.ox - this._linkX;
    var dy = this.y + this.oy - this._linkY;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (var i = 0; i < BOLT.length; i++) {
      var t = tail + (head - tail) * i / (BOLT.length - 1);
      var w = BOLT[i] * 0.055;
      ctx.lineTo(this._linkX + dx * t - dy * w, this._linkY + dy * t + dx * w);
    }
    ctx.globalAlpha = 0.55 * this._shown;
    ctx.strokeStyle = this._hitColor;
    ctx.lineWidth = 9 * (1 - 0.7 * tail);
    ctx.stroke();
    ctx.globalAlpha = 0.95 * this._shown;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.4 * (1 - 0.7 * tail);
    ctx.stroke();
    ctx.restore();
  };

  function bakeRed() {
    var cv = document.createElement('canvas');
    cv.width = cv.height = 128;
    var c = cv.getContext('2d');
    var g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,120,80,0.95)');
    g.addColorStop(0.45, 'rgba(255,50,40,0.45)');
    g.addColorStop(1, 'rgba(255,30,30,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
    return cv;
  }

  // 튕김 비행을 이 위치에서 시작한다
  BossView.prototype.resetFlight = function (x, y) {
    this.x = x;
    this.y = y;
    this._dx = Math.random() < 0.5 ? -1 : 1;
    this._dy = Math.random() < 0.5 ? -1 : 1;
    this._shown = 1;
    this.clearReact();
  };

  BossView.prototype.size = function (cell) {
    return cell * this.view.bossSpriteRatio;
  };

  // 필드 가장자리에서 반사되는 등속 비행. visible이 false면 서서히 숨긴다.
  BossView.prototype.update = function (dt, cell, visible) {
    var g = this.cfg.ghost;
    var half = this.size(cell) / 2;
    var step = g.speed * dt * Math.SQRT1_2 * (1 - this._wind); // 힘을 모으는 동안 멈춰 선다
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
    var r = this.cfg.react;
    var s = this.size(cell) * this.zoom;
    var x = this.x + this.ox;
    var y = this.y + this.oy - this.lift * (this.y + s);
    if (this._wind > 0.02) {
      if (!this._red) this._red = bakeRed();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = a * r.windupGlow * this._wind;
      ctx.drawImage(this._red, x - s * 0.8, y - s * 0.8, s * 1.6, s * 1.6);
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.globalAlpha = a;
    ctx.drawImage(img, x - s / 2, y - s / 2, s, s);
    if (this._flinchT >= 0 && this._flinchT < r.flashSec) {
      ctx.globalAlpha = a * r.flashAlpha * (1 - this._flinchT / r.flashSec);
      ctx.drawImage(this._flash(stageNo, img), x - s / 2, y - s / 2, s, s);
    }
    ctx.globalAlpha = 1;
  };

  // 그로기 보스 본체 + 머리 위 헤롱거림. x, y: 2x2칸 중심
  BossView.prototype.drawGroggy = function (ctx, stageNo, x, y, cell, alpha, time, white) {
    if (alpha <= 0) return;
    var s = this.size(cell);
    var img = this.sprites.bossGroggy(stageNo);
    ctx.globalAlpha = alpha;
    if (img) ctx.drawImage(img, x - s / 2, y - s / 2, s, s);
    if (img && white > 0) {
      ctx.globalAlpha = alpha * white; // 맞는 순간 하얗게 번쩍인다
      ctx.drawImage(this.sprites.white(img, 512), x - s / 2, y - s / 2, s, s);
      ctx.globalAlpha = alpha;
    }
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

  // 지금 공격한 요정 색의 실루엣. 색마다 처음 한 번만 만든다
  BossView.prototype._flash = function (stageNo, ghost) {
    var set = this._flashes[stageNo];
    if (!set) set = this._flashes[stageNo] = {};
    var cv = set[this._hitColor];
    if (!cv) {
      cv = set[this._hitColor] = redraw(ghost, 256);
      var c = cv.getContext('2d');
      c.globalCompositeOperation = 'source-in';
      c.fillStyle = this._hitColor;
      c.fillRect(0, 0, 256, 256);
    }
    return cv;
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
