// 하단 3x3 드로잉 그리드 및 상단 실시간 미러링 궤적 렌더링
// 모델(PatternPath, 드래그 상태, 전투 홀딩 상태)은 읽기 전용으로만 참조한다.
// PC 키보드 키 표시(기획서 4.1): keyLabels(노드 번호 인덱스 문자열 배열)가 있고 showKeyLabels가 true이면
// 각 노드 우측 하단에 작게 표시한다. 값은 main.js가 입력 방식에 따라 바꾼다.
(function (POF) {
  'use strict';

  var PATH_COLOR = '#7FE7FF';
  var HOLD_COLOR = '#FFE600';
  var HOLD_WARN_COLOR = '#FF2A2A';
  var HOLD_RADIUS = 34;

  function GridRenderer(inputGrid, mirrorGrid, path, drag, combat) {
    this.inputGrid = inputGrid;
    this.mirrorGrid = mirrorGrid;
    this.path = path;
    this.drag = drag; // { active, x, y }
    this.combat = combat;
    this.sprites = null;  // SpriteCache (룬 고리 그림, main.js가 넣는다)
    this.ringSize = 0;    // 룬 고리 지름 (px)
    this.keyLabels = null;
    this.showKeyLabels = false;
    this.blockTrace = null; // { holdSec, fadeSec } (Balance.combat.blockTrace, main.js가 넣는다)
    this._doneNodes = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; // 방어로 끝난 선의 노드 (닫힌 궤적까지 최대 10개)
    this._doneX = new Float32Array(10); // 상단에서 그 선이 있던 자리 (막은 뒤 적이 옮겨 가도 그대로 둔다)
    this._doneY = new Float32Array(10);
    this._doneLen = 0;
    this._doneT = 0;
    this._mirrorDrawn = false; // 이번 프레임에 상단 궤적을 먼저 그렸는지 (renderMirror)
  }

  GridRenderer.prototype._strokePath = function (ctx, grid, lineWidth) {
    var path = this.path;
    if (path.length < 2) return;
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    ctx.moveTo(grid.x[path.nodes[0]], grid.y[path.nodes[0]]);
    for (var i = 1; i < path.length; i++) {
      ctx.lineTo(grid.x[path.nodes[i]], grid.y[path.nodes[i]]);
    }
    ctx.stroke();
  };

  // 방어·그로기 타격으로 끝난 선을 잠깐 남긴다. 판정 즉시 궤적을 지우면 마지막 노드까지 이은 선이 보이지 않는다.
  // 하단 판과 전투 화면에 똑같이 남긴다 (2027-01-01 사용자 결정)
  GridRenderer.prototype.keepStroke = function () {
    this._doneLen = this.path.length;
    this._doneT = 0;
    for (var i = 0; i < this._doneLen; i++) {
      var n = this.path.nodes[i];
      this._doneNodes[i] = n;
      this._doneX[i] = this.mirrorGrid.x[n];
      this._doneY[i] = this.mirrorGrid.y[n];
    }
  };

  // 남긴 선의 상단 부분. 은폐 중에는 renderMirror가 덮개 밑에 먼저 그린다
  GridRenderer.prototype._strokeDoneTop = function (ctx) {
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(this._doneX[0], this._doneY[0]);
    for (var i = 1; i < this._doneLen; i++) ctx.lineTo(this._doneX[i], this._doneY[i]);
    ctx.stroke();
  };

  GridRenderer.prototype._renderDone = function (ctx, dt) {
    var tr = this.blockTrace;
    this._doneT += dt;
    var a = 1 - (this._doneT - tr.holdSec) / tr.fadeSec;
    if (a <= 0 || this.path.length > 0) { // 새로 긋기 시작하면 바로 지운다
      this._doneLen = 0;
      return;
    }
    var g = this.inputGrid;
    var nodes = this._doneNodes;
    ctx.globalAlpha = a < 1 ? a : 1;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(g.x[nodes[0]], g.y[nodes[0]]);
    for (var i = 1; i < this._doneLen; i++) ctx.lineTo(g.x[nodes[i]], g.y[nodes[i]]);
    ctx.stroke();
    if (!this._mirrorDrawn) this._strokeDoneTop(ctx);
    ctx.fillStyle = PATH_COLOR;
    for (i = 0; i < this._doneLen; i++) {
      ctx.beginPath();
      ctx.arc(g.x[nodes[i]], g.y[nodes[i]], 18, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };

  // 상단 미러링 궤적을 먼저 그린다: 은폐 중에는 FieldRenderer가 덮개 바로 전에 불러 덮개 밑으로 들어가게 한다
  // (홀딩으로 남아 있는 궤적이 덮개 위에 보여 가린 모양이 드러나던 문제, 2026-12-30)
  GridRenderer.prototype.renderMirror = function (ctx) {
    this._mirrorDrawn = true;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = PATH_COLOR;
    ctx.shadowColor = PATH_COLOR;
    ctx.shadowBlur = 12;
    ctx.globalAlpha = 0.9;
    this._strokePath(ctx, this.mirrorGrid, 6);
    if (this._doneLen > 0 && this.path.length === 0) {
      var a = 1 - (this._doneT - this.blockTrace.holdSec) / this.blockTrace.fadeSec;
      ctx.globalAlpha = a < 0 ? 0 : a < 1 ? a : 1;
      this._strokeDoneTop(ctx);
    }
    ctx.restore();
  };

  GridRenderer.prototype.render = function (ctx, dt) {
    var g = this.inputGrid;
    var path = this.path;
    var drag = this.drag;

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = PATH_COLOR;
    ctx.shadowColor = PATH_COLOR;
    ctx.shadowBlur = 12;

    // 하단 궤적
    this._strokePath(ctx, g, 8);
    if (this._doneLen > 0) this._renderDone(ctx, dt);

    // 마지막 노드 -> 현재 손가락 위치 (고무줄 선, 판정 완료 후 홀딩 중에는 표시 안 함)
    if (drag.active && path.length > 0 && !path.closed && !this.combat.isHolding()) {
      var last = path.lastNode();
      ctx.lineWidth = 4;
      ctx.globalAlpha = 0.6;
      ctx.beginPath();
      ctx.moveTo(g.x[last], g.y[last]);
      ctx.lineTo(drag.x, drag.y);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // 상단 미러링 궤적
    if (!this._mirrorDrawn) {
      ctx.globalAlpha = 0.9;
      this._strokePath(ctx, this.mirrorGrid, 6);
      ctx.globalAlpha = 1;
    }
    this._mirrorDrawn = false;
    ctx.shadowBlur = 0;

    // 하단 노드 (고리 그림이 있으면 바깥 원 대신 쓴다)
    var ringImg = this.sprites ? this.sprites.fx('runeNode') : null;
    var rs = this.ringSize;
    for (var n = 1; n <= 9; n++) {
      var visited = path.isVisited(n);
      ctx.fillStyle = visited ? PATH_COLOR : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(g.x[n], g.y[n], visited ? 18 : 12, 0, Math.PI * 2);
      ctx.fill();
      if (ringImg) {
        ctx.drawImage(ringImg, g.x[n] - rs / 2, g.y[n] - rs / 2, rs, rs);
        continue;
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.4)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(g.x[n], g.y[n], 26, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 키 표시 (숫자패드 숫자 또는 QWE 글자)
    if (this.showKeyLabels && this.keyLabels) {
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.font = 'bold 13px GameFont, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (n = 1; n <= 9; n++) {
        ctx.fillText(this.keyLabels[n], g.x[n] + 27, g.y[n] + 27);
      }
    }

    // 홀딩 연타 차징 게이지 (패턴 변경 시 붉은 경고)
    if (this.combat.isHolding() && path.length > 0) {
      var hn = path.lastNode();
      var start = -Math.PI / 2;
      var color = this.combat.holdWarning() ? HOLD_WARN_COLOR : HOLD_COLOR;
      ctx.lineWidth = 6;
      ctx.strokeStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(g.x[hn], g.y[hn], HOLD_RADIUS, start, start + Math.PI * 2 * this.combat.holdRatio());
      ctx.stroke();
      ctx.shadowBlur = 0;
    }
  };

  POF.GridRenderer = GridRenderer;
})(window.POF = window.POF || {});
