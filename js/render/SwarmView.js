// 무리 대형 표시 상태 (기획서 4.3 Formation Shift, 6.1 무리 대형)
// - 노드마다 소형 몬스터 1마리. 위치는 몬스터 기준 로컬 3x3 좌표(col 0~2, rowTop 0~2 위에서부터)로 관리하고,
//   그리는 쪽(FieldRenderer)이 미러 그리드 위치로 변환한다.
// - 대형 변경: 같은 노드에 남는 몬스터는 제자리 움찔, 나머지는 총 이동 거리가 최소가 되도록 짝지어
//   포물선으로 이동하며 출발 시점을 어긋나게(stagger) 한다.
// - 같은 대형 재추첨: 무리 전체 제자리 점프. 피격: 흔들림. 처치: 공허 입자 흩어짐.
// - 기믹 대형 변환(강습 기믹 예습): shiftTo(pattern, speed)로 빠르게 이동하며, 이동 중인 몬스터는 지나간 자리에
//   ghostIntervalSec마다 잔상을 찍고 잔상은 ghostLifeSec 동안 옅어진다 (잔상 풀, 오래된 것부터 덮어씀).
// 모든 버퍼는 생성 시 미리 할당한다 (프레임 내 할당 없음).
(function (POF) {
  'use strict';

  var MAX = 9;
  var PARTICLES_PER_MEMBER = 12;
  var MAX_PARTICLES = MAX * PARTICLES_PER_MEMBER;
  var MAX_GHOSTS = 64;

  var MODE_STILL = 0;
  var MODE_JUMP = 1;  // 다른 노드로 포물선 이동
  var MODE_HOP = 2;   // 제자리 점프 / 움찔

  function colOf(n) { return (n - 1) % 3; }
  function rowTopOf(n) { return 2 - (((n - 1) / 3) | 0); }

  function SwarmView(formationCfg, random) {
    this.cfg = formationCfg;
    this.random = random || Math.random;

    this.count = 0;
    this.visible = false;
    this.node = new Int8Array(MAX);
    this.mode = new Uint8Array(MAX);
    this.fromX = new Float32Array(MAX);
    this.fromY = new Float32Array(MAX);
    this.toX = new Float32Array(MAX);
    this.toY = new Float32Array(MAX);
    this.delay = new Float32Array(MAX);
    this.dur = new Float32Array(MAX);
    this.height = new Float32Array(MAX);
    // 현재 표시 위치 (로컬 칸 단위) 및 들림 높이 (칸 비율)
    this.x = new Float32Array(MAX);
    this.y = new Float32Array(MAX);
    this.lift = new Float32Array(MAX);
    this.dash = new Uint8Array(MAX);  // 잔상을 남기는 고속 이동 중

    // 잔상 풀 (로컬 칸 단위 위치, 들림 반영). life > 0 인 것만 그린다.
    this.ghostX = new Float32Array(MAX_GHOSTS);
    this.ghostY = new Float32Array(MAX_GHOSTS);
    this.ghostLife = new Float32Array(MAX_GHOSTS);
    this.ghostMax = MAX_GHOSTS;
    this._ghostHead = 0;
    this._ghostTimer = 0;
    this.clock = 0;
    this.shakeTimer = 0;
    this.shakeMult = 1;

    // 최소 이동 거리 짝짓기용 버퍼
    this._srcIdx = new Int8Array(MAX);  // 이동할 멤버 인덱스
    this._dstNode = new Int8Array(MAX); // 비어 있는 도착 노드
    this._perm = new Int8Array(MAX);
    this._best = new Int8Array(MAX);
    this._used = new Uint8Array(MAX);
    this._bestCost = 0;
    this._moveCount = 0;
    this._inNew = new Uint8Array(10);
    this._occupied = new Uint8Array(10);

    // 처치 입자 풀
    this.pCount = 0;
    this.px = new Float32Array(MAX_PARTICLES);
    this.py = new Float32Array(MAX_PARTICLES);
    this.pvx = new Float32Array(MAX_PARTICLES);
    this.pvy = new Float32Array(MAX_PARTICLES);
    this.pLife = 0;
  }

  // 새 무리 등장 (애니메이션 없이 배치)
  SwarmView.prototype.reset = function (pattern) {
    var n = pattern.length < MAX ? pattern.length : MAX;
    this.count = n;
    this.visible = true;
    this.clock = 0;
    this.shakeTimer = 0;
    for (var i = 0; i < n; i++) {
      var node = pattern[i];
      this.node[i] = node;
      this.mode[i] = MODE_STILL;
      this.x[i] = this.toX[i] = this.fromX[i] = colOf(node);
      this.y[i] = this.toY[i] = this.fromY[i] = rowTopOf(node);
      this.lift[i] = 0;
      this.dash[i] = 0;
    }
  };

  SwarmView.prototype.hit = function (crit) {
    this.shakeTimer = this.cfg.shakeSec;
    this.shakeMult = crit ? this.cfg.critShakeMult : 1;
  };

  // 같은 대형 재추첨: 무리 전체 제자리 점프
  SwarmView.prototype.hopAll = function () {
    this.clock = 0;
    for (var i = 0; i < this.count; i++) {
      this._startHop(i, i * this.cfg.staggerSec * 0.5, this.cfg.hopHeight);
    }
  };

  // durScale: 지속 시간 배율 (생략 시 1)
  SwarmView.prototype._startHop = function (i, delay, height, durScale) {
    this.mode[i] = MODE_HOP;
    this.fromX[i] = this.toX[i] = colOf(this.node[i]);
    this.fromY[i] = this.toY[i] = rowTopOf(this.node[i]);
    this.delay[i] = delay;
    this.dur[i] = this.cfg.hopSec * (durScale || 1);
    this.height[i] = height;
    this.dash[i] = 0;
  };

  // 새 대형으로 이동 (노드 수가 같다고 가정, 다르면 즉시 재배치)
  // speed: 이동 속도 배율 (생략 시 1). 1보다 크면 고속 이동 + 잔상 (기믹 대형 변환)
  SwarmView.prototype.shiftTo = function (pattern, speed) {
    if (pattern.length !== this.count) {
      this.reset(pattern);
      return;
    }
    var sp = speed > 0 ? speed : 1;
    var i, k;
    for (i = 0; i < 10; i++) {
      this._inNew[i] = 0;
      this._occupied[i] = 0;
    }
    for (i = 0; i < pattern.length; i++) this._inNew[pattern[i]] = 1;

    // 남는 몬스터 / 이동할 몬스터 분류
    var m = 0;
    for (i = 0; i < this.count; i++) {
      if (this._inNew[this.node[i]] === 1) {
        this._occupied[this.node[i]] = 1;
      } else {
        this._srcIdx[m++] = i;
      }
    }
    var d = 0;
    for (i = 0; i < pattern.length; i++) {
      if (this._occupied[pattern[i]] === 0) this._dstNode[d++] = pattern[i];
    }
    this._moveCount = m;

    // 총 이동 거리 최소 짝짓기 (최대 5마리 -> 120가지 이하)
    this._bestCost = Infinity;
    for (k = 0; k < m; k++) this._used[k] = 0;
    this._search(0, 0);

    this.clock = 0;
    var order = 0;
    for (i = 0; i < this.count; i++) {
      if (this._inNew[this.node[i]] === 1) {
        // 제자리 움찔
        this._startHop(i, 0, this.cfg.hopHeight * 0.4, 1 / sp);
      }
    }
    for (k = 0; k < m; k++) {
      var idx = this._srcIdx[k];
      var dst = this._dstNode[this._best[k]];
      this.mode[idx] = MODE_JUMP;
      this.fromX[idx] = this.x[idx];
      this.fromY[idx] = this.y[idx];
      this.toX[idx] = colOf(dst);
      this.toY[idx] = rowTopOf(dst);
      this.node[idx] = dst;
      this.delay[idx] = order * this.cfg.staggerSec / sp;
      this.dur[idx] = this.cfg.shiftSec / sp;
      this.height[idx] = this.cfg.jumpHeight;
      this.dash[idx] = sp > 1 ? 1 : 0;
      order++;
    }
  };

  SwarmView.prototype._search = function (depth, cost) {
    if (cost >= this._bestCost) return;
    var m = this._moveCount;
    if (depth === m) {
      this._bestCost = cost;
      for (var c = 0; c < m; c++) this._best[c] = this._perm[c];
      return;
    }
    var src = this._srcIdx[depth];
    var sx = colOf(this.node[src]);
    var sy = rowTopOf(this.node[src]);
    for (var k = 0; k < m; k++) {
      if (this._used[k] === 1) continue;
      var dn = this._dstNode[k];
      var dx = colOf(dn) - sx;
      var dy = rowTopOf(dn) - sy;
      this._used[k] = 1;
      this._perm[depth] = k;
      this._search(depth + 1, cost + Math.sqrt(dx * dx + dy * dy));
      this._used[k] = 0;
    }
  };

  // 처치: 멤버 위치에서 공허 입자를 흩뿌리고 무리를 숨긴다
  SwarmView.prototype.kill = function () {
    var p = 0;
    for (var i = 0; i < this.count; i++) {
      for (var k = 0; k < PARTICLES_PER_MEMBER; k++) {
        var a = this.random() * Math.PI * 2;
        var s = 0.6 + this.random() * 1.4; // 칸/초
        this.px[p] = this.x[i];
        this.py[p] = this.y[i] - this.lift[i];
        this.pvx[p] = Math.cos(a) * s;
        this.pvy[p] = Math.sin(a) * s - 0.6;
        p++;
      }
    }
    this.pCount = p;
    this.pLife = this.cfg.dissolveSec;
    this.visible = false;
  };

  SwarmView.prototype.hide = function () {
    this.visible = false;
    this.pCount = 0;
    this.pLife = 0;
    for (var g = 0; g < MAX_GHOSTS; g++) this.ghostLife[g] = 0;
  };

  SwarmView.prototype.update = function (dt) {
    this.clock += dt;
    var g;
    for (g = 0; g < MAX_GHOSTS; g++) {
      if (this.ghostLife[g] > 0) this.ghostLife[g] -= dt;
    }
    this._ghostTimer -= dt;
    var stamp = false;
    if (this._ghostTimer <= 0) {
      stamp = true;
      this._ghostTimer += this.cfg.ghostIntervalSec;
      if (this._ghostTimer <= 0) this._ghostTimer = this.cfg.ghostIntervalSec;
    }
    if (this.shakeTimer > 0) {
      this.shakeTimer -= dt;
      if (this.shakeTimer < 0) this.shakeTimer = 0;
    }
    for (var i = 0; i < this.count; i++) {
      var mode = this.mode[i];
      if (mode === MODE_STILL) {
        this.lift[i] = 0;
        continue;
      }
      var t = (this.clock - this.delay[i]) / this.dur[i];
      if (t < 0) t = 0;
      if (t >= 1) {
        this.mode[i] = MODE_STILL;
        this.x[i] = this.toX[i];
        this.y[i] = this.toY[i];
        this.lift[i] = 0;
        continue;
      }
      var e = mode === MODE_JUMP ? t * t * (3 - 2 * t) : t;
      this.x[i] = this.fromX[i] + (this.toX[i] - this.fromX[i]) * e;
      this.y[i] = this.fromY[i] + (this.toY[i] - this.fromY[i]) * e;
      this.lift[i] = 4 * this.height[i] * t * (1 - t);
      // 고속 이동 중이면 지나간 자리에 잔상을 찍는다 (출발 후부터)
      if (stamp && this.dash[i] === 1 && t > 0) {
        g = this._ghostHead;
        this.ghostX[g] = this.x[i];
        this.ghostY[g] = this.y[i] - this.lift[i];
        this.ghostLife[g] = this.cfg.ghostLifeSec;
        this._ghostHead = (g + 1) % MAX_GHOSTS;
      }
    }
    if (this.pLife > 0) {
      this.pLife -= dt;
      if (this.pLife <= 0) {
        this.pLife = 0;
        this.pCount = 0;
      }
      for (var p = 0; p < this.pCount; p++) {
        this.px[p] += this.pvx[p] * dt;
        this.py[p] += this.pvy[p] * dt;
      }
    }
  };

  // 잔상 g의 투명도 비율 (1 -> 0)
  SwarmView.prototype.ghostAlpha = function (g) {
    return this.cfg.ghostLifeSec > 0 ? this.ghostLife[g] / this.cfg.ghostLifeSec : 0;
  };

  // 피격 흔들림 가로 오프셋 (px)
  SwarmView.prototype.shakeOffset = function () {
    if (this.shakeTimer <= 0) return 0;
    return Math.sin(this.clock * 90) * this.cfg.shakePx * this.shakeMult * (this.shakeTimer / this.cfg.shakeSec);
  };

  // 입자 잔여 비율 (1 -> 0)
  SwarmView.prototype.particleAlpha = function () {
    return this.cfg.dissolveSec > 0 ? this.pLife / this.cfg.dissolveSec : 0;
  };

  POF.SwarmView = SwarmView;
})(window.POF = window.POF || {});
