// 상단 몬스터 필드 / 중단 플레이어 필드 렌더링 (에셋 없이 Canvas 벡터 드로잉)
// - 진행 헤더 (STAGE / TARGET / TYPE), 3x3 룬 프레임, 몬스터 HP 바, 밧줄 공격 타이머 (기획서 1.2)
// - 일반/중갑/암살/강습: 노드별 소형 몬스터 무리 (SwarmView). 정답 궤적 순서는 표시하지 않는다.
// - 보스: 페이즈 일러스트 + 끝점 맥동 / 닫힌 궤적 이중 회전 링 마커.
//   일러스트 파일이 없으면 [임시] 반투명 무지개 궤적 선으로 대체한다.
// - 스프라이트 파일이 없으면 [임시] 벡터 그림으로 대체한다 (SpriteCache)
// - 정타 시 요정 섬광 돌진: 주인공이 작아지며 몬스터 프레임의 시작 노드로 직접 날아가 별빛 폭발 + 검기 호,
//   이후 원위치 점멸 복귀 (기획서 4.3)
// - 필드 그리드 위치에 따라 미러 그리드(mirrorGrid) 레이아웃을 갱신하고, 위치 변경은 미끄러지듯 보간한다
// - 플레이어 HP, 경과 시간, 주인공 플레이스홀더, 피격/정타 플래시
// 텍스트는 이벤트 수신 시점에만 문자열을 생성해 캐싱한다 (프레임 내 문자열 결합 금지).
(function (POF) {
  'use strict';

  var E = POF.Events;
  var StageCombat = POF.StageCombat;

  var DASH = [4, 6];
  var NO_DASH = [];
  var ROPE_DASH = [3, 4];
  var STRIKE_COLOR = '#FFF3A0';
  var HUE_STEPS = 36;
  var MAX_TIME_TEXT = 1000;
  var FORM_LETTERS = 'ABCDEFGHI';

  // 등급별 마력 속성 색상 (기획서 1.2)
  var GRADE_COLORS = {
    normal: '#FFE600',
    armored: '#FF7A00',
    assassin: '#FF7A00',
    assault: '#FF2A2A'
  };

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  // opts: { ropeWarnSec, formation, sprites(SpriteCache), path(PatternPath, 읽기 전용), strikeSec, strikeDashRatio, strikeReturnSec }
  function FieldRenderer(view, combat, mirrorGrid, bus, moveSec, opts) {
    this.view = view;
    this.combat = combat;
    this.grid = mirrorGrid;
    this.moveSec = moveSec;
    this.ropeWarnSec = opts.ropeWarnSec;
    this.sprites = opts.sprites;
    this.path = opts.path;
    this.swarm = new POF.SwarmView(opts.formation);
    this._swarmPattern = null; // 무리가 현재 서 있는 대형 (대형 변경 감지용)
    this._hitPending = false;  // 피격 후 대형 변경이 없으면 제자리 점프
    this._ropeDisp = 1;        // 도화선 표시 비율 (늘어나는 연출 보간)
    this.strikeSec = opts.strikeSec;
    this.strikeReturnSec = opts.strikeReturnSec;
    this.strikeDashRatio = opts.strikeDashRatio;
    this._heroImg = null;
    this._heroW = 0;
    this._heroH = 0;
    this._strikeT = -1;        // 섬광 돌진 경과 시간 (-1: 없음)
    this._strikeNode = 0;      // 타격 시작 노드
    this._heroX = view.width / 2;
    this._heroY = this.topH + this.midH / 2;

    this.topH = view.height * view.topRatio;
    this.midH = view.height * view.midRatio;

    // 보스 무지개 펄스용 색상 사전 생성
    this._hues = new Array(HUE_STEPS);
    for (var i = 0; i < HUE_STEPS; i++) {
      this._hues[i] = 'hsl(' + (i * 10) + ', 100%, 60%)';
    }
    // 경과 시간 표시 문자열 사전 생성 (초 단위)
    this._timeTexts = new Array(MAX_TIME_TEXT);
    for (i = 0; i < MAX_TIME_TEXT; i++) {
      this._timeTexts[i] = 'TIME ' + i + 's';
    }
    this._time = 0;

    this.stageText = '';
    this.targetText = '';
    this.warningText = '';
    this.typeText = '';
    this.patternText = '';
    this.hpText = '';
    this.playerHpText = '';
    this.resultText = '';
    this.resultSubText = '';
    this.hpRatio = 1;
    this.playerHpRatio = 1;
    this.patternColor = GRADE_COLORS.normal;

    // 몬스터 위치 보간 (필드 그리드 칸 단위)
    this._dispCol = 0;
    this._dispRow = 0;
    this._fromCol = 0;
    this._fromRow = 0;
    this._toCol = 0;
    this._toRow = 0;
    this._moveT = 1;

    this.flashTimer = 0;
    this.flashDuration = 0.15;
    this.flashColor = '#FFFFFF';

    var self = this;
    bus.on(E.STAGE_STARTED, function (index) {
      var stage = combat.stages[index];
      self.stageText = 'STAGE ' + stage.stage + '  ' + stage.region;
      self.resultText = '';
      self.resultSubText = '';
    });
    bus.on(E.STAGE_STARTED, function (index) {
      if (self.sprites) self.sprites.preloadStage(combat.stages[index], combat.bosses[index]);
    });
    bus.on(E.MONSTER_SPAWNED, function (waveIndex) {
      self._ropeDisp = 1;
      self._hitPending = false;
      if (combat.isBoss()) {
        self.swarm.hide();
        self._swarmPattern = null;
      } else {
        self._swarmPattern = combat.currentPattern();
        self.swarm.reset(self._swarmPattern);
      }
      self.targetText = 'TARGET: [ ' + pad2(waveIndex + 1) + ' / ' + pad2(combat.waveCount) + ' ]';
      self.warningText = combat.isBoss() ? 'WARNING: BOSS' : '';
      self.patternColor = combat.isBoss() ? '' : GRADE_COLORS[combat.def.grade];
      // 등장 위치는 보간 없이 즉시 배치
      self._dispCol = self._fromCol = self._toCol = combat.posCol;
      self._dispRow = self._fromRow = self._toRow = combat.posRow;
      self._moveT = 1;
    });
    bus.on(E.MONSTER_PATTERN, function (index) {
      var pattern = combat.currentPattern();
      // 무리 대형 변경: 작은 몬스터들이 새 노드로 일제히 이동 (기획서 4.3)
      if (!combat.isBoss() && self._swarmPattern !== null && pattern !== self._swarmPattern) {
        self._swarmPattern = pattern;
        self.swarm.shiftTo(pattern);
        self._hitPending = false;
      }
      self.typeText = 'TYPE: [' + combat.grade.label + '] ' + combat.def.name + ' (' + pattern.length + ' NODES)';
      if (combat.isBoss()) {
        self.patternText = 'Phase ' + (index + 1) + ' · ' + combat.currentPatternName();
      } else {
        self.patternText = 'Form ' + FORM_LETTERS.charAt(index) + ' · ' + combat.currentPatternName();
      }
    });
    bus.on(E.MONSTER_HP, function (hp, maxHp) {
      self.hpText = hp.toFixed(1) + ' / ' + maxHp.toFixed(1);
      self.hpRatio = maxHp > 0 ? hp / maxHp : 0;
    });
    bus.on(E.PLAYER_HP, function (hp, maxHp) {
      self.playerHpText = 'HP ' + hp.toFixed(1) + ' / ' + maxHp.toFixed(1);
      self.playerHpRatio = maxHp > 0 ? hp / maxHp : 0;
    });
    bus.on(E.PATTERN_HIT, function (dmg, node) {
      self._flash('#FFFFFF', 0.12);
      self._strikeT = 0;
      self._strikeNode = node;
      if (!combat.isBoss()) self.swarm.hit();
    });
    // 타격 연출 종료 후 반응: 대형 변경이 없으면(MONSTER_PATTERN 미수신) 렌더 시 제자리 점프
    bus.on(E.MONSTER_REACT, function () {
      if (!combat.isBoss()) self._hitPending = true;
    });
    bus.on(E.MONSTER_KILLED, function () {
      self._hitPending = false;
      if (!combat.isBoss()) self.swarm.kill();
    });
    bus.on(E.PATTERN_MISS, function () {
      self._flash('#FF2A2A', 0.25);
    });
    bus.on(E.MONSTER_ATTACK, function () {
      self._flash('#FF2A2A', 0.3);
    });
    bus.on(E.STAGE_CLEARED, function (index, clearTimeSec) {
      self.resultText = 'CLEAR!';
      self.resultSubText = 'TIME ' + clearTimeSec.toFixed(1) + 's';
    });
    bus.on(E.PLAYER_DEAD, function () {
      self.resultText = 'GAME OVER';
      self.resultSubText = '';
    });
  }

  FieldRenderer.prototype._flash = function (color, duration) {
    this.flashColor = color;
    this.flashDuration = duration;
    this.flashTimer = duration;
  };

  // 보스 위치 변경 감지 및 미끄러짐 보간
  FieldRenderer.prototype._updateMove = function (realDt) {
    var combat = this.combat;
    if (combat.posCol !== this._toCol || combat.posRow !== this._toRow) {
      this._fromCol = this._dispCol;
      this._fromRow = this._dispRow;
      this._toCol = combat.posCol;
      this._toRow = combat.posRow;
      this._moveT = 0;
    }
    if (this._moveT < 1) {
      this._moveT += this.moveSec > 0 ? realDt / this.moveSec : 1;
      if (this._moveT > 1) this._moveT = 1;
      var t = this._moveT;
      var e = t * (2 - t); // ease-out
      this._dispCol = this._fromCol + (this._toCol - this._fromCol) * e;
      this._dispRow = this._fromRow + (this._toRow - this._fromRow) * e;
    }
  };

  // 필드 그리드 칸 크기 및 몬스터 3x3 프레임 위치로 미러 그리드 레이아웃 갱신. 칸 크기 반환.
  FieldRenderer.prototype._layoutMirror = function () {
    var v = this.view;
    var g = this.combat.stage.grid;
    var fieldH = v.fieldBottom - v.fieldTop;
    var cell = Math.min(v.width / g.cols, fieldH / g.rows);
    var offX = (v.width - cell * g.cols) / 2;
    var offY = v.fieldTop + (fieldH - cell * g.rows) / 2;
    this.grid.setLayout(offX + (this._dispCol + 1.5) * cell, offY + (this._dispRow + 1.5) * cell, cell);
    return cell;
  };

  FieldRenderer.prototype.render = function (ctx, realDt) {
    this._time += realDt;
    if (this.flashTimer > 0) {
      this.flashTimer -= realDt;
      if (this.flashTimer < 0) this.flashTimer = 0;
    }

    var w = this.view.width;
    var h = this.view.height;
    var grid = this.grid;
    var combat = this.combat;
    if (!combat.stage) return;

    this._updateMove(realDt);
    var cell = this._layoutMirror();

    // 피격 후 대형이 그대로면 무리 전체 제자리 점프 (같은 대형 재추첨)
    if (this._hitPending) {
      this._hitPending = false;
      if (combat.state === StageCombat.STATE_BATTLE && !combat.isBoss()) this.swarm.hopAll();
    }
    this.swarm.update(realDt);

    // 배경
    ctx.fillStyle = '#0B0B1A';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#10102A';
    ctx.fillRect(0, this.topH, w, this.midH);

    // 구역 구분선
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, this.topH);
    ctx.lineTo(w, this.topH);
    ctx.moveTo(0, this.topH + this.midH);
    ctx.lineTo(w, this.topH + this.midH);
    ctx.stroke();

    // 처치 타격 연출 중에도 몬스터와 프레임을 표시한다
    var battle = combat.state === StageCombat.STATE_BATTLE || combat.state === StageCombat.STATE_FINISH;

    if (battle && combat.isBoss()) this._drawBossBody(ctx, cell);

    if (battle) {
      // 3x3 룬 프레임
      ctx.setLineDash(DASH);
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 2;
      for (var n = 1; n <= 9; n++) {
        ctx.beginPath();
        ctx.arc(grid.x[n], grid.y[n], cell * 0.2, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.setLineDash(NO_DASH);

      if (combat.isBoss()) this._drawBossMarkers(ctx, cell);
    }

    // 무리 (처치 입자는 등장 대기 중에도 재생)
    this._drawSwarm(ctx, cell);

    // 진행 헤더
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(this.stageText, 16, 20);
    ctx.font = '15px sans-serif';
    ctx.fillStyle = '#C8C8FF';
    ctx.fillText(this.typeText, 16, 44);
    ctx.textAlign = 'right';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillStyle = this.warningText.length > 0 ? '#FF2A2A' : '#FFFFFF';
    ctx.fillText(this.targetText, w - 16, 20);
    if (this.warningText.length > 0 && ((this._time * 4) | 0) % 2 === 0) {
      ctx.fillText(this.warningText, w - 16, 44);
    }

    // 몬스터 HP 바
    var barX = 70;
    var barW = w - 140;
    var barY = this.topH - 28;
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.fillRect(barX, barY, barW, 8);
    ctx.fillStyle = '#FF2A2A';
    ctx.fillRect(barX, barY, barW * this.hpRatio, 8);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '13px sans-serif';
    ctx.fillText(this.hpText, w / 2, barY - 9);

    // 밧줄 공격 타이머 (HP 바 바로 아래 고정 위치)
    if (battle) this._drawRope(ctx, barX, barY + 18, barW, realDt);

    // 중단: 현재 폼/페이즈(좌상단), 경과 시간(우상단) - 가운데 주인공과 겹치지 않게 양옆 배치
    ctx.font = 'bold 16px sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'left';
    ctx.fillText(this.patternText, 16, this.topH + 22);
    var sec = combat.elapsed | 0;
    if (sec >= MAX_TIME_TEXT) sec = MAX_TIME_TEXT - 1;
    ctx.font = '15px sans-serif';
    ctx.fillStyle = '#C8C8FF';
    ctx.textAlign = 'right';
    ctx.fillText(this._timeTexts[sec], w - 16, this.topH + 22);
    ctx.textAlign = 'center';

    // 주인공 (중단 플레이어 필드, 2.5D 백뷰). 이미지가 없으면 [임시] 원형 플레이스홀더.
    // 주인공: 평소 제자리, 돌진 중에는 제자리에 옅은 잔상만 남기고 본체는 _drawStrike가 그린다, 복귀 시 점멸
    if (this._strikeT >= 0) {
      this._strikeT += realDt;
      if (this._strikeT >= this.strikeSec + this.strikeReturnSec) this._strikeT = -1;
    }
    var striking = this._strikeT >= 0 && this._strikeT < this.strikeSec;
    var heroAlpha = 1;
    if (striking) heroAlpha = 0.12;
    else if (this._strikeT >= 0) heroAlpha = ((this._strikeT * 40) | 0) % 2 === 0 ? 1 : 0.35;

    var heroImg = this.sprites ? this.sprites.hero() : null;
    var bob = Math.sin(this._time * 2) * 4;
    this._heroImg = heroImg;
    this._heroX = w / 2;
    if (heroImg) {
      this._heroH = this.view.heroHeight;
      this._heroW = this._heroH * heroImg.naturalWidth / heroImg.naturalHeight;
      this._heroY = this.topH + this.midH - this.view.heroBottomGap - this._heroH / 2 + bob;
    } else {
      this._heroY = this.topH + this.midH * 0.55 + bob;
    }
    this._drawHeroAt(ctx, this._heroX, this._heroY, 1, heroAlpha);

    if (striking) this._drawStrike(ctx, cell);

    // 플레이어 HP
    var hpY = this.topH + this.midH - 26;
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.fillRect(barX, hpY + 12, barW, 6);
    ctx.fillStyle = '#4CFF8A';
    ctx.fillRect(barX, hpY + 12, barW * this.playerHpRatio, 6);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(this.playerHpText, w / 2, hpY - 4);

    // 결과 텍스트
    if (this.resultText.length > 0) {
      var midY = (this.view.fieldTop + this.view.fieldBottom) / 2;
      ctx.font = 'bold 48px sans-serif';
      ctx.fillStyle = '#FFE600';
      ctx.shadowColor = '#FFE600';
      ctx.shadowBlur = 20;
      ctx.fillText(this.resultText, w / 2, midY);
      ctx.shadowBlur = 0;
      if (this.resultSubText.length > 0) {
        ctx.font = 'bold 20px sans-serif';
        ctx.fillText(this.resultSubText, w / 2, midY + 44);
      }
    }

    // 정타/피격 플래시
    if (this.flashTimer > 0) {
      ctx.globalAlpha = 0.35 * (this.flashTimer / this.flashDuration);
      ctx.fillStyle = this.flashColor;
      ctx.fillRect(0, 0, w, this.topH);
      ctx.globalAlpha = 1;
    }
  };

  // 요정 섬광 돌진 + 시작 노드 타격 폭발 (strikeSec 동안)
  // 앞 40%: 주인공에서 시작 노드로 빛줄기 돌진, 이후: 별빛 폭발 링 + 검기 호 + 별가루
  // 주인공 그리기 (중심 좌표, 크기 배율, 투명도). 이미지가 없으면 [임시] 원형.
  FieldRenderer.prototype._drawHeroAt = function (ctx, cx, cy, scale, alpha) {
    ctx.globalAlpha = alpha;
    var img = this._heroImg;
    if (img) {
      var hw = this._heroW * scale;
      var hh = this._heroH * scale;
      ctx.drawImage(img, cx - hw / 2, cy - hh / 2, hw, hh);
    } else {
      ctx.fillStyle = '#7FE7FF';
      ctx.shadowColor = '#7FE7FF';
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(cx, cy, 26 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
    ctx.globalAlpha = 1;
  };

  FieldRenderer.prototype._drawStrike = function (ctx, cell) {
    var node = this._strikeNode;
    if (node < 1 || node > 9) return;
    var p = this._strikeT / this.strikeSec;
    var tx = this.grid.x[node];
    var ty = this.grid.y[node];
    var sx = this._heroX;
    var sy = this._heroY;
    var DASH_PART = this.strikeDashRatio;
    var SMALL = 0.45; // 도착 시 주인공 크기 배율

    ctx.lineCap = 'round';
    ctx.shadowColor = STRIKE_COLOR;
    ctx.shadowBlur = 22;

    if (p < DASH_PART) {
      var d = p / DASH_PART;
      d = d * (2 - d); // ease-out
      var hx = sx + (tx - sx) * d;
      var hy = sy + (ty - sy) * d;
      var tail = d - 0.35 < 0 ? 0 : d - 0.35;
      ctx.strokeStyle = STRIKE_COLOR;
      ctx.lineWidth = 10;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.moveTo(sx + (tx - sx) * tail, sy + (ty - sy) * tail);
      ctx.lineTo(hx, hy);
      ctx.stroke();
      ctx.shadowBlur = 0;
      // 주인공 본체가 작아지며 날아간다
      this._drawHeroAt(ctx, hx, hy, 1 - (1 - SMALL) * d, 1);
    } else {
      var e = (p - DASH_PART) / (1 - DASH_PART);
      var fade = 1 - e;
      // 시작 노드를 베고 지나간 자리에서 잠시 머무는 주인공
      this._drawHeroAt(ctx, tx + cell * 0.45 * e, ty - cell * 0.35 * e, SMALL, 1 - e * 0.6);
      ctx.shadowColor = STRIKE_COLOR;
      ctx.shadowBlur = 22;
      // 폭발 링
      ctx.globalAlpha = fade;
      ctx.strokeStyle = STRIKE_COLOR;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(tx, ty, cell * (0.2 + 0.55 * e), 0, Math.PI * 2);
      ctx.stroke();
      // 검기 호
      var a0 = -Math.PI * 0.85;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 7 * fade + 2;
      ctx.beginPath();
      ctx.arc(tx, ty, cell * 0.45, a0, a0 + Math.PI * 1.3 * (0.4 + 0.6 * e));
      ctx.stroke();
      // 별가루
      ctx.fillStyle = STRIKE_COLOR;
      ctx.beginPath();
      var r = cell * (0.25 + 0.6 * e);
      for (var i = 0; i < 8; i++) {
        var ang = i * Math.PI / 4 + 0.3;
        var px = tx + Math.cos(ang) * r;
        var py = ty + Math.sin(ang) * r;
        ctx.moveTo(px + 3, py);
        ctx.arc(px, py, 3, 0, Math.PI * 2);
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  };

  // 보스 페이즈 일러스트 (3x3 칸 크기). 파일이 없으면 [임시] 반투명 무지개 궤적 선.
  FieldRenderer.prototype._drawBossBody = function (ctx, cell) {
    var combat = this.combat;
    var grid = this.grid;
    var img = this.sprites ? this.sprites.boss(combat.boss.stage, combat.phaseIndex) : null;
    if (img) {
      var s = cell * this.view.bossSpriteRatio;
      ctx.drawImage(img, grid.cx - s / 2, grid.cy - s / 2, s, s);
      return;
    }
    var pattern = combat.currentPattern();
    var color = this._hues[((this._time * 12) | 0) % HUE_STEPS];
    ctx.globalAlpha = 0.45;
    ctx.strokeStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 18;
    ctx.lineWidth = cell * 0.14;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(grid.x[pattern[0]], grid.y[pattern[0]]);
    for (var i = 1; i < pattern.length; i++) {
      ctx.lineTo(grid.x[pattern[i]], grid.y[pattern[i]]);
    }
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  };

  // 보스 궤적 마커 (기획서 1.2)
  // - 열린 궤적: 양 끝점 룬 결정체가 1.2배 크고 밝게 맥동
  // - 닫힌 궤적: 시작점에 이중 회전 링, 마지막 재방문 직전 강하게 점멸
  FieldRenderer.prototype._drawBossMarkers = function (ctx, cell) {
    var grid = this.grid;
    var pattern = this.combat.currentPattern();
    var len = pattern.length;
    var base = cell * 0.2;
    var t = this._time;
    var color = this._hues[((t * 12) | 0) % HUE_STEPS];
    ctx.shadowColor = color;

    if (!POF.PatternMatcher.isClosed(pattern, len)) {
      var pulse = 1 + 0.08 * Math.sin(t * 6);
      var r = base * 1.2 * pulse;
      ctx.fillStyle = color;
      ctx.shadowBlur = 20;
      ctx.globalAlpha = 0.75 + 0.25 * Math.sin(t * 6);
      ctx.beginPath();
      ctx.arc(grid.x[pattern[0]], grid.y[pattern[0]], r, 0, Math.PI * 2);
      ctx.arc(grid.x[pattern[len - 1]], grid.y[pattern[len - 1]], r, 0, Math.PI * 2);
      ctx.fill();
    } else {
      var n0 = pattern[0];
      var cx = grid.x[n0];
      var cy = grid.y[n0];
      var path = this.path;
      var almost = path && path.length === len - 1 && !path.closed;
      var a = t * 2.5;
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.shadowBlur = almost ? 30 : 14;
      ctx.globalAlpha = almost ? (((t * 12) | 0) % 2 === 0 ? 1 : 0.3) : 0.85;
      ctx.setLineDash(DASH);
      ctx.beginPath();
      ctx.arc(cx, cy, base * 1.45, a, a + Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, base * 1.85, -a, -a + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash(NO_DASH);
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  };

  // 소형 몬스터 무리. 스프라이트가 없으면 [임시] 등급 색 정령 그림.
  FieldRenderer.prototype._drawSwarm = function (ctx, cell) {
    var swarm = this.swarm;
    var grid = this.grid;
    var ox = grid.cx - cell + swarm.shakeOffset();
    var oy = grid.cy - cell;
    var i;

    if (swarm.visible && this.combat.def && !this.combat.isBoss()) {
      var img = this.sprites ? this.sprites.monster(this.combat.def.id) : null;
      var s = cell * this.view.swarmSpriteRatio;
      var color = this.patternColor;
      for (i = 0; i < swarm.count; i++) {
        var x = ox + swarm.x[i] * cell;
        var y = oy + (swarm.y[i] - swarm.lift[i]) * cell;
        if (img) {
          ctx.drawImage(img, x - s / 2, y - s / 2, s, s);
          continue;
        }
        var r = s * 0.32;
        ctx.fillStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#1A1030';
        ctx.beginPath();
        ctx.arc(x - r * 0.35, y - r * 0.1, r * 0.16, 0, Math.PI * 2);
        ctx.arc(x + r * 0.35, y - r * 0.1, r * 0.16, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (swarm.pCount > 0) {
      ctx.globalAlpha = swarm.particleAlpha();
      ctx.fillStyle = '#9B5CFF';
      ctx.shadowColor = '#9B5CFF';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      for (i = 0; i < swarm.pCount; i++) {
        var px = ox + swarm.px[i] * cell;
        var py = oy + swarm.py[i] * cell;
        ctx.moveTo(px + 3, py);
        ctx.arc(px, py, 3, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
    }
  };

  // 밧줄 공격 타이머 (Burning Rope, 기획서 1.2)
  // 남은 시간 비율만큼 도화선이 남고 오른쪽 끝 불꽃이 왼쪽으로 타들어 간다.
  // 피격 시간 가산 때는 도화선이 다시 늘어나는 연출(보간), 잔여 ropeWarnSec 이하면 붉은 경고.
  FieldRenderer.prototype._drawRope = function (ctx, x0, y, width, realDt) {
    var combat = this.combat;
    var target = combat.ringRatio();
    if (target > this._ropeDisp) {
      var k = realDt * 15;
      this._ropeDisp += (target - this._ropeDisp) * (k < 1 ? k : 1);
    } else {
      this._ropeDisp = target;
    }
    var warn = combat.ringTimer <= this.ropeWarnSec;
    var len = width * this._ropeDisp;
    var endX = x0 + len;

    // 타 버린 자리
    ctx.strokeStyle = 'rgba(255,255,255,0.10)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.lineTo(x0 + width, y);
    ctx.stroke();

    // 남은 도화선 (꼬인 줄 무늬)
    var ropeColor = warn ? '#FF2A2A' : '#E8B860';
    ctx.strokeStyle = ropeColor;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.lineTo(endX, y);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(40,20,0,0.45)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'butt';
    ctx.setLineDash(ROPE_DASH);
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.lineTo(endX, y);
    ctx.stroke();
    ctx.setLineDash(NO_DASH);
    ctx.lineCap = 'round';

    // 별빛 불꽃 (임박 시 빠르게 점멸)
    var freq = warn ? 40 : 16;
    var flick = 0.65 + 0.35 * Math.sin(this._time * freq);
    var sparkColor = warn ? '#FF6A4A' : '#FFF3A0';
    ctx.globalAlpha = flick;
    ctx.fillStyle = sparkColor;
    ctx.strokeStyle = sparkColor;
    ctx.shadowColor = sparkColor;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(endX, y, 4.5, 0, Math.PI * 2);
    ctx.fill();
    var sr = 9 * flick;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(endX - sr, y);
    ctx.lineTo(endX + sr, y);
    ctx.moveTo(endX, y - sr);
    ctx.lineTo(endX, y + sr);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  };

  POF.FieldRenderer = FieldRenderer;
})(window.POF = window.POF || {});
