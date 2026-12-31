// 전투 배경 (기획서 3.4, 값은 config/balance.js battleBg)
// 뒤에서부터: 고정 하늘 → 원근 바닥 → 지평선 안개 → 좌우 장식 → 가독성 막(화면 전체 세로 그라데이션 1장) → 빛 입자
// - 원근: 거리 z = 1이 화면 맨 아래, 배율 s = 1 / z, 화면 y = 지평선 + (화면 아래 - 지평선) x s
// - 바닥은 작은 버퍼에 가로 띠로 그린 뒤 한 번에 확대한다 (띠 이음매가 비치지 않고, 먼 쪽은 축소본을 써서 자글거리지 않는다)
// - 바닥과 장식은 같은 거리 값으로 움직인다. 스킬 컷인·일시정지·패배·결과 화면에서는 멈추고, 피버 중에는 빨라진다.
// - 이미지가 없으면 스테이지 색 세로 그라데이션으로 대신하고 장식은 그리지 않는다.
// 띠·장식·입자는 고정 크기 배열을 재사용하고 그라데이션은 스테이지 시작 때 한 번만 만든다 (프레임 내 할당 없음).
(function (POF) {
  'use strict';

  var E = POF.Events;
  var StageCombat = POF.StageCombat;
  var TILE_SIZES = [64, 128, 256, 512]; // 바닥 축소본 1칸 크기 (먼 쪽부터)
  var TILE_WRAP = 64;                   // 세로로 이어 붙이는 여유분
  var PROP_BIG_H = 640;                 // 장식 축소본 높이 (가까울 때 / 멀 때)
  var PROP_SMALL_H = 180;
  var MOTE_SIZE = 32;

  function makeCanvas(w, h) {
    var cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    return cv;
  }

  function rgba(rgb, alpha) {
    return 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + alpha + ')';
  }

  function BattleBackground(view, combat, bus, cfg) {
    this.view = view;
    this.combat = combat;
    this.cfg = cfg;
    this.frozen = false;    // 일시정지·카운트다운·결과 화면 (main.js가 매 프레임 갱신)
    this.horizonY = Math.round(view.height * cfg.horizonRatio);
    this.groundH = view.height - this.horizonY;

    this.stageCfg = null;
    this._set = null;       // 현재 스테이지 이미지 묶음
    this._next = null;      // 미리 불러 둔 다음 지역 이미지 묶음 (무한 전투)
    this._fadeT = -1;       // 지역 전환 경과 시간 (-1: 전환 아님)
    this._fadeStage = '';
    this._fallback = null;
    this._fog = null;
    this._veil = null;
    this._dist = 0;         // 바닥이 흘러간 거리 (바닥 이미지 칸 수, 0~1 반복)
    this._rate = 1;         // 현재 배속 (피버 전환 때 부드럽게 변화)

    this._buffer = makeCanvas(view.width, this.groundH);
    this._bufferCtx = this._buffer.getContext('2d');
    this._buildStrips();

    // 장식: 먼저 나온 것이 항상 더 가깝다 (고리 버퍼)
    var n = cfg.prop.poolSize;
    this._pz = new Float32Array(n);
    this._pSide = new Int8Array(n);
    this._pKind = new Uint8Array(n);
    this._pFlip = new Uint8Array(n);
    this._pLane = new Float32Array(n);  // 가운데에서 장식 안쪽 끝까지의 거리
    this._pScale = new Float32Array(n);
    this._pLift = new Float32Array(n);  // 떠 있는 장식의 높이
    this._pHead = 0;        // 가장 가까운(오래된) 장식
    this._pCount = 0;
    this._pGap = 0;         // 다음 장식까지 남은 거리

    // 입자: 소실점 기준 좌표 (z = 1에서의 화면 px)
    var m = cfg.mote.feverCount;
    this._mx = new Float32Array(m);
    this._my = new Float32Array(m);
    this._mz = new Float32Array(m);
    for (var i = 0; i < m; i++) this._resetMote(i, true);
    this._mote = null;

    var self = this;
    bus.on(E.STAGE_STARTED, function (index) {
      self._fadeT = -1;
      self._startStage(combat.stages[index].stage);
    });
    // 무한 전투: 보스가 나올 때 다음 지역 이미지를 준비하고, 보스를 잡으면 어두워진 사이에 바꾼다
    bus.on(E.REGION_NEXT, function (index) {
      self._prepare(combat.stages[index].stage);
    });
    bus.on(E.REGION_CHANGED, function (index) {
      self._fadeStage = combat.stages[index].stage;
      self._fadeT = 0;
    });
  }

  // 바닥 띠별 원본 위치를 미리 계산한다 (화면 크기와 원근이 고정이므로 한 번만)
  BattleBackground.prototype._buildStrips = function () {
    var g = this.cfg.ground;
    var w = this.view.width;
    var step = g.stripPx;
    var n = Math.ceil(this.groundH / step);
    this._stripN = n;
    this._sLevel = new Uint8Array(n);
    this._sSrcW = new Float32Array(n);  // 원본 가로 폭 (바닥 이미지 칸 수)
    this._sFar = new Float32Array(n);   // 띠 위쪽(먼 쪽) 거리 (칸 수)
    this._sDepth = new Float32Array(n); // 띠가 덮는 거리 (칸 수)
    this._levelReps = new Array(TILE_SIZES.length);
    for (var l = 0; l < TILE_SIZES.length; l++) this._levelReps[l] = 0;

    for (var i = 0; i < n; i++) {
      var yTop = Math.max(i * step, 1);
      var yBottom = (i + 1) * step;
      var s = (yTop + yBottom) / 2 / this.groundH;
      var want = g.tileWidth * s * Math.sqrt(s); // 먼 쪽은 세로로 더 많이 눌리므로 축소본을 일찍 쓴다
      var level = 0;
      while (level < TILE_SIZES.length - 1 && TILE_SIZES[level] < want) level++;
      this._sLevel[i] = level;
      this._sSrcW[i] = w / (g.tileWidth * s);
      this._sFar[i] = this.groundH / yTop * g.depthTiles;
      this._sDepth[i] = this._sFar[i] - this.groundH / yBottom * g.depthTiles;
      // 가운데 정렬 위치가 모든 축소본에서 같도록 반복 수는 짝수로 둔다
      var reps = 2 * Math.ceil(this._sSrcW[i] / 2);
      if (reps > g.maxRepeat) {
        reps = g.maxRepeat;
        this._sSrcW[i] = reps; // 지평선 바로 아래 몇 줄 (안개에 가려진다)
      }
      if (reps > this._levelReps[level]) this._levelReps[level] = reps;
    }
  };

  // ---------- 이미지 준비 ----------

  BattleBackground.prototype._startStage = function (stage) {
    var c = this.cfg;
    this.stageCfg = c.stages[stage];
    if (!this._set || this._set.stage !== stage) {
      this._release(this._set);
      if (this._next && this._next.stage === stage) {
        this._set = this._next;
        this._next = null;
      } else {
        this._set = this._loadSet(stage, this.stageCfg);
      }
      this._fallback = null; // 그라데이션은 첫 프레임에 새로 만든다
    }
    this._release(this._next);
    this._next = null;
    this._dist = 0;
    this._rate = 1;
    this._pHead = 0;
    this._pCount = 0;
    this._pGap = 0;
    // 시작하자마자 길 양옆이 비어 보이지 않게 미리 세워 둔다
    for (var z = c.prop.nearZ; z < c.prop.farZ; z += this._nextGap()) this._spawnProp(z);
    this._pGap = this._nextGap();
  };

  BattleBackground.prototype._prepare = function (stage) {
    if ((this._next && this._next.stage === stage) || (this._set && this._set.stage === stage)) return;
    this._release(this._next);
    this._next = this._loadSet(stage, this.cfg.stages[stage]);
  };

  // 현재 스테이지의 그림을 모두 준비했는지
  BattleBackground.prototype.ready = function () {
    var set = this._set;
    if (!set || !set.sky || !set.ground) return false;
    for (var i = 0; i < set.props.length; i++) if (!set.props[i]) return false;
    return true;
  };

  // 지역 전환: 어두워졌다가 밝아진다. 가장 어두울 때 배경을 바꾼다
  BattleBackground.prototype._updateFade = function (realDt) {
    if (this._fadeT < 0 || this.frozen) return;
    var half = this.cfg.regionFadeSec / 2;
    var before = this._fadeT;
    this._fadeT += realDt;
    if (before < half && this._fadeT >= half) this._startStage(this._fadeStage);
    if (this._fadeT >= half * 2) this._fadeT = -1;
  };

  // 이전 스테이지의 큰 캔버스 메모리를 바로 돌려준다 (iOS는 캔버스 메모리 한도가 작다)
  BattleBackground.prototype._release = function (set) {
    if (!set) return;
    set.dropped = true;
    var i;
    if (set.ground) for (i = 0; i < set.ground.length; i++) set.ground[i].width = 0;
    for (i = 0; i < set.props.length; i++) {
      if (!set.props[i]) continue;
      set.props[i].big.width = 0;
      set.props[i].small.width = 0;
    }
  };

  BattleBackground.prototype._loadSet = function (stage, sc) {
    var a = this.cfg.assets;
    var self = this;
    var set = { stage: stage, dropped: false, sky: null, ground: null, props: [] };
    this._loadImage(set, a.stagePrefix + stage + a.skySuffix, function (img) { set.sky = img; });
    this._loadImage(set, a.stagePrefix + stage + a.groundSuffix, function (img) { set.ground = self._bakeGround(img); });
    for (var i = 0; i < sc.props.length; i++) {
      set.props.push(null);
      this._loadProp(set, i, a.propPrefix + stage + '_' + sc.props[i] + a.ext);
    }
    return set;
  };

  BattleBackground.prototype._loadProp = function (set, index, path) {
    this._loadImage(set, path, function (img) {
      set.props[index] = { big: bakeScaled(img, PROP_BIG_H), small: bakeScaled(img, PROP_SMALL_H), ratio: img.naturalWidth / img.naturalHeight };
    });
  };

  BattleBackground.prototype._loadImage = function (set, path, done) {
    var img = new Image();
    img.onload = function () {
      if (!set.dropped && img.naturalWidth > 0) done(img);
    };
    img.src = path;
  };

  function bakeScaled(img, h) {
    var cv = makeCanvas(Math.round(h * img.naturalWidth / img.naturalHeight), h);
    var c = cv.getContext('2d');
    c.imageSmoothingQuality = 'high';
    c.drawImage(img, 0, 0, cv.width, h);
    return cv;
  }

  // 거리별 축소본: 가로로 필요한 만큼 반복하고, 세로는 띠가 경계를 넘을 만큼만 더 이어 붙인다
  BattleBackground.prototype._bakeGround = function (img) {
    var out = [];
    for (var l = 0; l < TILE_SIZES.length; l++) {
      var t = TILE_SIZES[l];
      var one = makeCanvas(t, t);
      var oc = one.getContext('2d');
      oc.imageSmoothingQuality = 'high';
      oc.drawImage(img, 0, 0, t, t);
      var cv = makeCanvas(Math.max(1, t * this._levelReps[l]), t + TILE_WRAP);
      var c = cv.getContext('2d');
      for (var x = 0; x < this._levelReps[l]; x++) {
        c.drawImage(one, x * t, 0);
        c.drawImage(one, 0, 0, t, TILE_WRAP, x * t, t, t, TILE_WRAP);
      }
      out.push(cv);
    }
    return out;
  };

  // 스테이지 색 그라데이션과 입자 그림 (스테이지 시작 후 첫 프레임에 한 번)
  BattleBackground.prototype._buildGradients = function (ctx) {
    var c = this.cfg;
    var sc = this.stageCfg;
    var h = this.view.height;
    var hz = this.horizonY;

    var fb = ctx.createLinearGradient(0, 0, 0, h);
    fb.addColorStop(0, rgba(sc.skyColor, 1));
    fb.addColorStop(c.horizonRatio, rgba(sc.fogColor, 1));
    fb.addColorStop(1, rgba(sc.groundColor, 1));
    this._fallback = fb;

    var f = c.fog;
    var fog = ctx.createLinearGradient(0, hz - f.upPx, 0, hz + f.downPx);
    var mid = f.upPx / (f.upPx + f.downPx);
    fog.addColorStop(0, rgba(sc.fogColor, 0));
    fog.addColorStop(mid, rgba(sc.fogColor, f.alpha));
    fog.addColorStop(mid + (1 - mid) * 0.35, rgba(sc.fogColor, f.alpha * 0.5));
    fog.addColorStop(1, rgba(sc.fogColor, 0));
    this._fog = fog;

    // 가독성 막: 정보 줄(어둡게) → 몬스터 필드(밝은 안개) → 플레이어 필드 → 컨트롤 존. 경계마다 전환 구간을 둔다.
    var v = c.veil;
    var half = v.blendRatio / 2;
    var top = this.view.topRatio;
    var bot = this.view.topRatio + this.view.midRatio;
    var info = v.infoRatio;
    var g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, rgba(v.dark, v.infoAlpha));
    g.addColorStop(info - half, rgba(v.dark, v.infoAlpha));
    g.addColorStop(info, rgba(v.dark, 0));
    g.addColorStop(info, rgba(sc.fogColor, 0));
    g.addColorStop(info + half, rgba(sc.fogColor, sc.haze));
    g.addColorStop(top - half, rgba(sc.fogColor, sc.haze));
    g.addColorStop(top, rgba(sc.fogColor, 0));
    g.addColorStop(top, rgba(v.dark, 0));
    g.addColorStop(top + half, rgba(v.dark, v.midAlpha));
    g.addColorStop(bot - half, rgba(v.dark, v.midAlpha));
    g.addColorStop(bot + half, rgba(v.dark, v.botAlpha));
    g.addColorStop(1, rgba(v.dark, v.botAlpha));
    this._veil = g;

    if (!this._mote) this._mote = makeCanvas(MOTE_SIZE, MOTE_SIZE);
    var mc = this._mote.getContext('2d');
    var r = MOTE_SIZE / 2;
    mc.clearRect(0, 0, MOTE_SIZE, MOTE_SIZE);
    var mg = mc.createRadialGradient(r, r, 0, r, r, r);
    mg.addColorStop(0, 'rgba(255,255,255,1)');
    mg.addColorStop(0.3, rgba(sc.moteColor, 0.7));
    mg.addColorStop(1, rgba(sc.moteColor, 0));
    mc.fillStyle = mg;
    mc.fillRect(0, 0, MOTE_SIZE, MOTE_SIZE);
    this._streakColor = rgba(sc.moteColor, 1);
  };

  // ---------- 움직임 ----------

  BattleBackground.prototype._nextGap = function () {
    var p = this.cfg.prop;
    return p.gapMin + Math.random() * (p.gapMax - p.gapMin);
  };

  BattleBackground.prototype._spawnProp = function (z) {
    // 시작할 때는 가까운 것부터, 진행 중에는 가장 먼 곳에 놓이므로 넣는 순서가 곧 가까운 순서다
    var n = this._pz.length;
    if (this._pCount >= n) return;
    var i = (this._pHead + this._pCount) % n;
    var prev = (i + n - 1) % n;
    var p = this.cfg.prop;
    this._pz[i] = z;
    // 같은 쪽·같은 그림이 이어지지 않게 한다
    this._pSide[i] = this._pCount > 0 && Math.random() < p.alternateProb ? -this._pSide[prev] : (Math.random() < 0.5 ? -1 : 1);
    var kinds = this.stageCfg.props.length;
    var kind = Math.floor(Math.random() * kinds);
    if (this._pCount > 0 && kind === this._pKind[prev]) kind = (kind + 1) % kinds;
    this._pKind[i] = kind;
    this._pFlip[i] = Math.random() < 0.5 ? 1 : 0;
    // 안쪽 한계(laneInner)는 지키고 바깥쪽으로만 흩어지게 한다
    this._pLane[i] = p.laneInner + Math.pow(Math.random(), p.lanePower) * p.laneSpread;
    this._pScale[i] = p.scaleMin + Math.random() * (p.scaleMax - p.scaleMin);
    this._pLift[i] = this.stageCfg.propLift * (0.5 + Math.random());
    this._pCount++;
  };

  BattleBackground.prototype._resetMote = function (i, anywhere) {
    var m = this.cfg.mote;
    this._mx[i] = (Math.random() * 2 - 1) * m.spreadX;
    this._my[i] = -m.spreadUp + Math.random() * (m.spreadUp + m.spreadDown);
    this._mz[i] = anywhere ? m.nearZ + Math.random() * (m.farZ - m.nearZ) : m.farZ;
  };

  // 목표 배속 (기획서 3.4). 일반 타격 중에는 멈추지 않는다 (타격마다 끊겨 보여서, 2026-12-27 사용자 승인)
  BattleBackground.prototype._targetRate = function () {
    var combat = this.combat;
    if (this.frozen || combat.skillCutin > 0) return 0;
    if (combat.state === StageCombat.STATE_DEAD || combat.state === StageCombat.STATE_RESULT) return 0;
    return combat.isFeverActive() ? this.cfg.feverRate : 1;
  };

  BattleBackground.prototype._update = function (realDt) {
    var c = this.cfg;
    var target = this._targetRate();
    if (target === 0) return; // 멈춘 동안에는 직전 배속을 기억해 둔다
    this._rate += (target - this._rate) * Math.min(1, realDt * c.rateEase);
    var dz = c.speed * this._rate * realDt;
    this._dist = (this._dist + dz * c.ground.depthTiles) % 1;

    var p = c.prop;
    var n = this._pz.length;
    var i;
    for (i = 0; i < this._pCount; i++) this._pz[(this._pHead + i) % n] -= dz;
    while (this._pCount > 0 && this._pz[this._pHead] < p.nearZ) {
      this._pHead = (this._pHead + 1) % n;
      this._pCount--;
    }
    this._pGap -= dz;
    if (this._pGap <= 0) {
      this._spawnProp(p.farZ);
      this._pGap += this._nextGap();
    }

    var m = c.mote;
    for (i = 0; i < this._mz.length; i++) {
      this._mz[i] -= dz * m.speedRatio;
      if (this._mz[i] < m.nearZ) this._resetMote(i, false);
    }
  };

  // ---------- 그리기 ----------

  BattleBackground.prototype.render = function (ctx, realDt) {
    if (!this.stageCfg) return;
    this._updateFade(realDt);
    if (!this._fallback) this._buildGradients(ctx);
    this._update(realDt);

    var w = this.view.width;
    var h = this.view.height;
    var set = this._set;
    if (!set.sky || !set.ground) {
      ctx.fillStyle = this._fallback;
      ctx.fillRect(0, 0, w, h);
    }
    if (set.sky) this._drawSky(ctx, set.sky);
    if (set.ground) this._drawGround(ctx, set.ground);

    var f = this.cfg.fog;
    ctx.fillStyle = this._fog;
    ctx.fillRect(0, this.horizonY - f.upPx, w, f.upPx + f.downPx);

    this._drawProps(ctx, set.props);

    ctx.fillStyle = this._veil;
    ctx.fillRect(0, 0, w, h);

    this._drawMotes(ctx);

    if (this._fadeT >= 0) {
      var half = this.cfg.regionFadeSec / 2;
      ctx.globalAlpha = this._fadeT < half ? this._fadeT / half : 2 - this._fadeT / half;
      ctx.fillStyle = '#0B0B1A';
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = 1;
    }
  };

  // 이미지 속 지평선을 화면 지평선에 맞춘다. 지평선 아래는 바닥이 덮는다.
  BattleBackground.prototype._drawSky = function (ctx, img) {
    var sky = this.stageCfg.sky;
    var w = this.view.width;
    var dw = w * sky.zoom;
    var dh = dw * img.naturalHeight / img.naturalWidth;
    ctx.drawImage(img, (w - dw) * sky.focusX, this.horizonY - dh * sky.horizon, dw, dh);
  };

  BattleBackground.prototype._drawGround = function (ctx, levels) {
    var b = this._bufferCtx;
    var w = this.view.width;
    var step = this.cfg.ground.stripPx;
    for (var i = 0; i < this._stripN; i++) {
      var level = this._sLevel[i];
      var t = TILE_SIZES[level];
      var sw = this._sSrcW[i] * t;
      var sx = (this._levelReps[level] * t - sw) / 2;
      // 이미지 위쪽이 먼 쪽이 되도록 거리를 뒤집는다
      var pos = -(this._sFar[i] + this._dist);
      pos -= Math.floor(pos);
      var sh = this._sDepth[i] * t;
      if (sh > TILE_WRAP) sh = TILE_WRAP;
      b.drawImage(levels[level], sx, pos * t, sw, sh, 0, i * step, w, step);
    }
    ctx.drawImage(this._buffer, 0, this.horizonY, w, this.groundH);
  };

  BattleBackground.prototype._drawProps = function (ctx, props) {
    var p = this.cfg.prop;
    var cx = this.view.width / 2;
    var n = this._pz.length;
    for (var k = this._pCount - 1; k >= 0; k--) { // 먼 것부터
      var i = (this._pHead + k) % n;
      var prop = props[this._pKind[i]];
      if (!prop) continue;
      var z = this._pz[i];
      var s = 1 / z;
      var dh = p.height * this._pScale[i] * s;
      var dw = dh * prop.ratio;
      var x = cx + this._pSide[i] * (this._pLane[i] * s + dw / 2);
      if (x + dw / 2 < 0 || x - dw / 2 > this.view.width) continue;
      var y = this.horizonY + (this.groundH - this._pLift[i]) * s - dh * p.footRatio;
      var alpha = (p.farZ - z) / (p.farZ - p.solidZ); // 안개 속에서 서서히 나타난다
      ctx.globalAlpha = alpha > 1 ? 1 : (alpha < 0 ? 0 : alpha);
      var img = dh > PROP_SMALL_H ? prop.big : prop.small;
      if (this._pFlip[i]) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(-1, 1);
        ctx.drawImage(img, -dw / 2, 0, dw, dh);
        ctx.restore();
      } else {
        ctx.drawImage(img, x - dw / 2, y, dw, dh);
      }
    }
    ctx.globalAlpha = 1;
  };

  // 떠다니는 빛 입자 + 옅은 속도선. 피버 중에는 수와 선이 강해진다.
  BattleBackground.prototype._drawMotes = function (ctx) {
    var m = this.cfg.mote;
    var fever = this.combat.isFeverActive();
    var count = fever ? m.feverCount : m.count;
    var streak = fever ? m.feverStreakAlpha : m.streakAlpha;
    var cx = this.view.width / 2;
    var hz = this.horizonY;
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = this._streakColor;
    ctx.lineWidth = 1.5;
    for (var i = 0; i < count; i++) {
      var z = this._mz[i];
      var s = 1 / z;
      var x = cx + this._mx[i] * s;
      var y = hz + this._my[i] * s;
      var fade = (m.farZ - z) / (m.farZ * 0.5);
      if (fade > 1) fade = 1;
      var tail = 1 / (z + m.streakZ * this._rate);
      ctx.globalAlpha = streak * fade;
      ctx.beginPath();
      ctx.moveTo(cx + this._mx[i] * tail, hz + this._my[i] * tail);
      ctx.lineTo(x, y);
      ctx.stroke();
      var size = m.size * s;
      if (size > m.maxSize) size = m.maxSize;
      ctx.globalAlpha = m.alpha * fade;
      ctx.drawImage(this._mote, x - size / 2, y - size / 2, size, size);
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  };

  POF.BattleBackground = BattleBackground;
})(window.POF = window.POF || {});
