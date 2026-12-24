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
// - 보스 등장 연출 (기획서 3.5): ① 경보(Dim, 룬 문양 띠, WARNING 점멸, 미세 진동) ② 확대 등장 + 이름 카드 슬라이드 인
//   ③ 이름 카드 퇴장, 3x3 룬 프레임 조립, 밧줄 점화. 페이즈 전환 연출: 섬광 + PHASE N. 사운드는 미구현.
// - 보스 형태 변환 기믹 (기획서 6.3): 예고 중 몬스터 필드를 가림막으로 덮고 순환 아이콘 회전 (입력 잠금, 밧줄 정지 표시),
//   좌우 반전 적용 시 보스 이미지가 가로로 뒤집힌다 (페이즈당 이미지 1장 유지, Canvas 변환)
// - 측면 강습: 보스는 화면 밖으로 빠졌다가 반대쪽에서 진입, 무리는 반대편으로 돌진(프레임 잔상).
//   발톱 방어 중에는 방어 대각선을 따라 붉은 세 줄 발톱 자국(Canvas 효과), 막기 성공 시 방패 섬광 + BLOCK!
//   방어 중에는 "발톱대로 그어야 한다"는 것만 보이도록 보스 그림·궤적 마커를 숨기고 무리는 옅게 표시한다.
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
  var PHASE_TEXTS = ['PHASE 1', 'PHASE 2', 'PHASE 3', 'PHASE 4', 'PHASE 5'];
  var BAND_COLORS = ['#C8143C', '#7A2CFF']; // 룬 문양 띠 진홍 / 공허 보라
  var FRAME_GHOSTS = 16;
  var CLAW_COLOR = '#FF3A3A';
  var BLOCK_COLOR = '#7FE7FF';
  var VOID_COLOR = '#9B5CFF';  // 은폐·순간이동 공허 보라
  var PAGE_COLOR = '#1E1230';  // 마도서 페이지 바탕
  var PAGE_LINES = 5;          // 마도서 페이지에 그리는 글줄 수

  function clamp01(v) {
    return v < 0 ? 0 : (v > 1 ? 1 : v);
  }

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

  // opts: { ropeWarnSec, formation, sprites(SpriteCache), skin(HudSkin), path(PatternPath, 읽기 전용), strikeSec, strikeDashRatio, strikeReturnSec,
  //         boss(Balance.boss 연출 시간) }
  function FieldRenderer(view, combat, mirrorGrid, bus, moveSec, opts) {
    this.view = view;
    this.combat = combat;
    this.grid = mirrorGrid;
    this.moveSec = moveSec;
    this.ropeWarnSec = opts.ropeWarnSec;
    this.sprites = opts.sprites;
    this.skin = opts.skin;     // HUD 부품 이미지 (HudSkin)
    this.path = opts.path;
    this.swarm = new POF.SwarmView(opts.formation);
    this.formationCfg = opts.formation;
    this._gimmickShift = false; // 다음 대형 변경이 기믹 변환 (고속 이동 + 잔상)
    this._frameDash = false;    // 다음 위치 이동이 무리 측면 강습 돌진 (프레임 잔상)
    this._dashing = false;      // 무리 측면 강습 돌진 이동 중
    this._fgCol = new Float32Array(FRAME_GHOSTS); // 돌진 프레임 잔상 풀 (칸 단위 위치, 수명)
    this._fgRow = new Float32Array(FRAME_GHOSTS);
    this._fgLife = new Float32Array(FRAME_GHOSTS);
    this._fgHead = 0;
    this._assaultFromCol = 0;   // 보스 측면 강습 이탈 시작 위치
    this._guardT = 0;           // 발톱 방어 경과 시간
    this._blockT = -1;          // 방어 성공 연출 경과 시간 (-1: 없음)
    this._blockNode = 5;
    this._swarmPattern = null; // 무리가 현재 서 있는 대형 (대형 변경 감지용)
    this._hitPending = false;  // 피격 후 대형 변경이 없으면 제자리 점프
    this._ropeDisp = 1;        // 도화선 표시 비율 (늘어나는 연출 보간)
    this.strikeSec = opts.strikeSec;
    this.strikeReturnSec = opts.strikeReturnSec;
    this.strikeDashRatio = opts.strikeDashRatio;
    this.bossCfg = opts.boss;
    this.bossNameText = '';
    this.bossTitleText = '';
    this._flipDisp = 1;        // 보스 이미지 가로 배율 표시값 (-1: 좌우 반전, 보간)
    this._rotDisp = 0;         // 보스 이미지 회전 표시값 (90° 단위, +1: 시계 방향 / -1: 반시계 방향, 보간)
    this._bossSwayX = 0;       // 기믹 예고 흔들림 오프셋
    this._teleFade = 1;        // 보스 순간이동 표시 배율 (1: 평소, 0: 사라진 순간)
    this._concealT = 0;        // 은폐 경과 시간 (음수: 무리 은폐 미리보기 남은 시간)
    this._lineX = 0;           // 은폐 줄 화면 사각형 (_concealRect)
    this._lineY = 0;
    this._lineW = 0;
    this._lineH = 0;
    this._heroImg = null;
    this._heroW = 0;
    this._heroH = 0;
    this._strikeT = -1;        // 섬광 돌진 경과 시간 (-1: 없음)
    this._strikeNode = 0;      // 타격 시작 노드
    this._cell = 0;            // 이번 프레임 필드 칸 크기 (render에서 계산, renderFront에서 사용)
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
        self._swarmPattern = combat.basePattern();
        self.swarm.reset(self._swarmPattern);
      }
      self._blockT = -1;
      for (var g = 0; g < FRAME_GHOSTS; g++) self._fgLife[g] = 0;
      self.targetText = 'TARGET: [ ' + pad2(waveIndex + 1) + ' / ' + pad2(combat.waveCount) + ' ]';
      self.warningText = combat.isBoss() ? 'WARNING: BOSS' : '';
      if (combat.isBoss()) {
        self.bossNameText = combat.boss.name;
        self.bossTitleText = combat.boss.title || '';
        self._flipDisp = 1;
        self._rotDisp = 0;
      }
      self._teleFade = 1;
      self.patternColor = combat.isBoss() ? '' : GRADE_COLORS[combat.def.grade];
      // 등장 위치는 보간 없이 즉시 배치
      self._dispCol = self._fromCol = self._toCol = combat.posCol;
      self._dispRow = self._fromRow = self._toRow = combat.posRow;
      self._moveT = 1;
    });
    bus.on(E.MONSTER_PATTERN, function (index) {
      var pattern = combat.currentPattern();
      // 무리 대형 변경: 작은 몬스터들이 새 노드로 일제히 이동 (기획서 4.3). 발톱 방어 궤적은 무리 배치와 무관.
      var base = combat.basePattern();
      if (!combat.isBoss() && self._swarmPattern !== null && base !== self._swarmPattern) {
        self._swarmPattern = base;
        self.swarm.shiftTo(base, self._gimmickShift ? self.formationCfg.gimmickSpeed : 1);
        self._hitPending = false;
      }
      self._gimmickShift = false;
      self.typeText = '[' + combat.grade.label + '] ' + combat.def.name;
      if (combat.isBoss()) {
        self.patternText = 'Phase ' + (index + 1) + ' · ' + combat.currentPatternName();
      } else if (combat.profile) {
        self.patternText = combat.currentPatternName(); // 무작위 대형: 모양 종류 이름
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
    bus.on(E.SWARM_GIMMICK, function () {
      self._gimmickShift = true;
    });
    bus.on(E.CONCEAL_START, function (previewSec) {
      self._concealT = -previewSec;
    });
    bus.on(E.SIDE_ASSAULT, function () {
      if (combat.isBoss()) self._assaultFromCol = self._dispCol;
      else self._frameDash = true;
    });
    bus.on(E.GUARD_START, function () {
      // 보스는 진입 연출 동안 이미 발톱을 그리기 시작했으므로 이어서 진행 (무리만 새로 시작)
      if (!combat.isBoss()) self._guardT = 0;
    });
    bus.on(E.GUARD_BLOCK, function (node) {
      self._blockT = 0;
      self._blockNode = node;
      self._flash(BLOCK_COLOR, 0.2);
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
      this._dashing = this._frameDash;
      this._frameDash = false;
    }
    if (this._moveT < 1) {
      // 도약 보스(키메라)는 더 긴 시간 동안 포물선으로 뛰어 이동한다
      var leap = combat.isBoss() && combat.boss.leap && !this._dashing ? this.bossCfg.leap : null;
      // 순간이동 보스(오버로드)는 제자리에서 사라졌다가 새 위치에 나타난다 (측면 강습 이동 제외)
      var tele = combat.isBoss() && combat.boss.teleport && !this._dashing &&
        combat.state !== StageCombat.STATE_ASSAULT ? this.bossCfg.teleport : null;
      var msec = leap ? leap.sec : (tele ? tele.sec : this.moveSec);
      this._moveT += msec > 0 ? realDt / msec : 1;
      if (this._moveT > 1) this._moveT = 1;
      var t = this._moveT;
      var e = leap ? t : t * (2 - t); // 도약: 등속 + 포물선 높이 / 미끄러짐: ease-out
      if (tele) e = t < 0.5 ? 0 : 1;
      this._dispCol = this._fromCol + (this._toCol - this._fromCol) * e;
      this._dispRow = this._fromRow + (this._toRow - this._fromRow) * e;
      if (leap) this._dispRow -= Math.sin(Math.PI * t) * leap.height;
      this._teleFade = tele ? Math.abs(1 - t * 2) : 1;
      // 무리 측면 강습 돌진: 지나간 프레임 위치에 잔상을 찍는다
      if (this._dashing) {
        var g = this._fgHead;
        this._fgCol[g] = this._dispCol;
        this._fgRow[g] = this._dispRow;
        this._fgLife[g] = this.formationCfg.ghostLifeSec;
        this._fgHead = (g + 1) % FRAME_GHOSTS;
        if (this._moveT >= 1) this._dashing = false;
      }
    }
    for (var k = 0; k < FRAME_GHOSTS; k++) {
      if (this._fgLife[k] > 0) this._fgLife[k] -= realDt;
    }
    // 보스 측면 강습: 가까운 가장자리로 빠졌다가(ease-in) 반대쪽 화면 밖에서 도착 위치로 진입(ease-out)
    if (combat.state === StageCombat.STATE_ASSAULT) {
      var sa = this.bossCfg.sideAssault;
      var dt = combat.directionTime();
      var exitLeft = combat.assaultDir < 0; // 왼쪽으로 진행 = 왼쪽으로 빠져 오른쪽에서 진입
      var p;
      if (dt < sa.exitSec) {
        p = dt / sa.exitSec;
        this._dispCol = this._assaultFromCol + (this._offCol(exitLeft) - this._assaultFromCol) * p * p;
      } else {
        // 진입 구간: 보스는 다시 나타나지 않고 도착 위치에 룬 프레임과 발톱 자국이 먼저 나타난다
        this._dispCol = combat.assaultToCol;
        this._guardT = dt - sa.exitSec;
      }
      // 진입 완료 시 posCol 변경으로 미끄러짐 보간이 다시 일어나지 않게 맞춰 둔다
      this._fromCol = this._toCol = combat.assaultToCol;
      this._moveT = 1;
    }
  };

  // 3x3 프레임이 화면 밖에 완전히 나가는 위치 칸 (left: 왼쪽 밖 / 오른쪽 밖)
  FieldRenderer.prototype._offCol = function (left) {
    var v = this.view;
    var g = this.combat.stage.grid;
    var fieldH = v.fieldBottom - v.fieldTop;
    var cell = Math.min(v.width / g.cols, fieldH / g.rows);
    var offX = (v.width - cell * g.cols) / 2;
    return left ? -offX / cell - 3.3 : (v.width - offX) / cell + 0.3;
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

    // 배경 (상단·중단 구분 없이 한 화면, 2026-12-13 UI 개편)
    ctx.fillStyle = '#0B0B1A';
    ctx.fillRect(0, 0, w, h);

    // 처치 타격 연출 / 페이즈 전환 연출 중에도 몬스터와 프레임을 표시한다
    var battle = combat.state === StageCombat.STATE_BATTLE || combat.state === StageCombat.STATE_FINISH ||
      combat.state === StageCombat.STATE_PHASE || combat.state === StageCombat.STATE_ASSAULT;
    var intro = combat.state === StageCombat.STATE_INTRO;
    var dirT = combat.directionTime();
    var bc = this.bossCfg;

    // 보스 등장 ① 경보 구간 미세 화면 진동
    var shakeX = 0;
    if (intro && dirT < bc.introAlertSec) {
      shakeX = Math.sin(this._time * 90) * bc.introShakePx * (1 - dirT / bc.introAlertSec);
      ctx.translate(shakeX, 0);
    }

    if (intro) this._drawIntroBack(ctx, dirT);

    // 보스 기믹: 좌우 반전 표시 보간 + 예고 흔들림
    var warnT = combat.gimmickWarnTime();
    this._bossSwayX = 0;
    if (combat.isBoss()) {
      var xname = combat.bossXformName();
      var flipTarget = xname === 'flipH' ? -1 : 1;
      var fstep = bc.gimmickFlipSec > 0 ? realDt * 2 / bc.gimmickFlipSec : 2;
      if (this._flipDisp < flipTarget) this._flipDisp = Math.min(flipTarget, this._flipDisp + fstep);
      else if (this._flipDisp > flipTarget) this._flipDisp = Math.max(flipTarget, this._flipDisp - fstep);
      // 90° 회전 기믹: 시계 방향(+1), 반시계 방향(-1). 반전과 같은 연출 시간으로 돌아간다
      var rotTarget = xname === 'rotCW' ? 1 : (xname === 'rotCCW' ? -1 : 0);
      if (this._rotDisp < rotTarget) this._rotDisp = Math.min(rotTarget, this._rotDisp + fstep);
      else if (this._rotDisp > rotTarget) this._rotDisp = Math.max(rotTarget, this._rotDisp - fstep);
      if (warnT >= 0 && combat.gimmickType() !== 'conceal') {
        // 무게 중심을 반대쪽으로 옮기듯 기울며 점점 크게 흔들린다 (은폐 예고는 가릴 줄을 보여주므로 흔들지 않음)
        var wk = clamp01(warnT / bc.gimmickWarnSec);
        this._bossSwayX = cell * (Math.sin(this._time * 30) * 0.04 * (0.5 + wk) - flipTarget * 0.12 * wk);
      }
    }

    // 측면 강습 진입 구간 (보스 숨김, 발톱 선행 표시)
    var assaultEnter = combat.state === StageCombat.STATE_ASSAULT && dirT >= bc.sideAssault.exitSec;
    if (battle && combat.isBoss() && !assaultEnter) {
      // 발톱 방어 중에는 보스를 숨긴다 (발톱 자국만 남김)
      var sa = bc.sideAssault;
      var bodyAlpha = combat.isGuarding() ? 1 - clamp01(this._guardT / sa.guardHideSec) : 1;
      // 순간이동 중에는 공허로 빨려 들듯 작아지며 사라졌다가 새 위치에서 커지며 나타난다
      bodyAlpha *= this._teleFade;
      if (bodyAlpha > 0) this._drawBossBody(ctx, cell, 0.6 + 0.4 * this._teleFade, bodyAlpha);
      if (this._teleFade < 1) this._drawTeleportRing(ctx, cell);
    }
    if (intro && dirT >= bc.introAlertSec) {
      // ② 어둠 속에서 확대 상태로 나타나 원래 크기로 안착
      var ap = clamp01((dirT - bc.introAlertSec) / (bc.introAppearSec - bc.introAlertSec));
      var ae = ap * (2 - ap);
      this._drawBossBody(ctx, cell, bc.introZoom - (bc.introZoom - 1) * ae, ap);
    }
    if (intro && dirT >= bc.introAppearSec) this._drawRuneFrameAssemble(ctx, cell, dirT);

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

      if (combat.isGuarding()) {
        this._guardT += realDt;
      } else if (combat.isBoss() && combat.state !== StageCombat.STATE_ASSAULT) {
        this._drawBossMarkers(ctx, cell);
      }
      if (warnT >= 0 && combat.gimmickType() !== 'conceal') this._drawGimmickWarn(ctx, cell, warnT);
    }

    // 무리 (처치 입자는 등장 대기 중에도 재생)
    this._drawSwarm(ctx, cell);

    // 마도서 은폐: 예고 중(보스) / 미리보기 중(무리)에는 가릴 줄 표시, 이후 줄을 통째로 덮는다
    if (battle && combat.concealDisplayLine() >= 0) {
      if (combat.isConcealed()) this._concealT += realDt;
      if (warnT >= 0) {
        this._drawConcealMark(ctx, cell, clamp01(warnT / bc.gimmickWarnSec));
      } else if (combat.isConcealed() && this._concealT < 0) {
        this._drawConcealMark(ctx, cell, 1 + this._concealT / bc.conceal.swarmPreviewSec);
      } else if (combat.isConcealed()) {
        this._drawConcealCover(ctx, cell, clamp01(this._concealT / bc.conceal.pageInSec));
      }
    }

    // 발톱 방어 자국 / 방어 성공 연출 (무리 위에 표시)
    if (battle && (combat.isGuarding() || assaultEnter)) this._drawClaws(ctx, cell);
    if (this._blockT >= 0) this._drawBlock(ctx, cell, realDt);

    // 진행 헤더: 1줄 스테이지(왼쪽)·TARGET(오른쪽), 2줄 보스 경고(왼쪽)·경과 시간(오른쪽)
    var v = this.view;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    var skin = this.skin;
    var headerSkin = skin.ready('header_battle');
    var stageX = 48; // 왼쪽 위는 일시정지 버튼 (MenuUI)
    var targetX = w - 16;
    var headY = 20;
    if (headerSkin) {
      var hd = skin.cfg.header;
      ctx.globalAlpha = hd.alpha;
      skin.draw(ctx, 'header_battle', hd.x, hd.y, hd.w, hd.h);
      ctx.globalAlpha = 1;
      stageX = hd.x + hd.padX;
      targetX = hd.x + hd.w - hd.padX;
      headY = hd.y + hd.h / 2;
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    }
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 18px sans-serif';
    if (headerSkin) ctx.strokeText(this.stageText, stageX, headY);
    ctx.fillText(this.stageText, stageX, headY);
    ctx.textAlign = 'right';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillStyle = this.warningText.length > 0 ? (headerSkin ? '#FF9C8C' : '#FF2A2A') : '#FFFFFF'; // 헤더 바탕이 밝아 연한 빨강을 쓴다
    if (headerSkin) ctx.strokeText(this.targetText, targetX, headY);
    ctx.fillText(this.targetText, targetX, headY);
    if (this.warningText.length > 0 && ((this._time * 4) | 0) % 2 === 0) {
      ctx.textAlign = 'left';
      ctx.fillText(this.warningText, 16, v.headSubY);
    }
    var sec = combat.elapsed | 0;
    if (sec >= MAX_TIME_TEXT) sec = MAX_TIME_TEXT - 1;
    ctx.fillStyle = 'rgba(30,30,70,0.7)';
    ctx.fillRect(w - 96, v.headSubY - 10, 84, 20);
    ctx.textAlign = 'right';
    ctx.font = '15px sans-serif';
    ctx.fillStyle = '#C8C8FF';
    ctx.fillText(this._timeTexts[sec], w - 18, v.headSubY);

    // 몬스터 정보: 이름(가운데) → HP 막대(숫자는 막대 안) → 밧줄 공격 타이머
    var barX = 70;
    var barW = w - 140;
    ctx.textAlign = 'center';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillStyle = '#C8C8FF';
    ctx.fillText(this.typeText, w / 2, v.infoNameY);
    var barY = v.hpBarY;
    var barH = v.hpBarH;
    if (skin.ready('gauge_monster_hp_frame') && skin.ready('gauge_monster_hp_fill')) {
      this._skinBar(ctx, 'gauge_monster_hp_frame', 'gauge_monster_hp_fill', barX, barY, barW, barH, this.hpRatio);
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.15)';
      ctx.fillRect(barX, barY, barW, barH);
      ctx.fillStyle = '#FF2A2A';
      ctx.fillRect(barX, barY, barW * this.hpRatio, barH);
    }
    this._barText(ctx, this.hpText, w / 2, barY + barH / 2, 'bold 11px sans-serif');

    // 밧줄 공격 타이머 (HP 바 아래 고정 위치). 등장 ③ 준비 구간에서 점화되며 늘어난다.
    if (battle) {
      this._drawRope(ctx, barX, v.ropeY, barW, realDt, 1);
    } else if (intro && dirT >= bc.introAppearSec) {
      this._drawRope(ctx, barX, v.ropeY, barW, realDt,
        clamp01((dirT - bc.introAppearSec) / (bc.introSec - bc.introAppearSec)));
    }

    // 보스 등장 연출 전경 (WARNING, 이름 카드) / 페이즈 전환 연출
    if (intro) this._drawIntroFront(ctx, dirT);
    if (combat.state === StageCombat.STATE_PHASE) this._drawPhaseShift(ctx, dirT);
    if (shakeX !== 0) ctx.translate(-shakeX, 0);
    this._cell = cell;
  };

  // 틀과 채움 이미지로 그리는 HP 막대 (빈 부분 → 채움 → 틀 순서)
  FieldRenderer.prototype._skinBar = function (ctx, frame, fill, x, y, w, h, ratio) {
    var c = this.skin.cfg;
    var o = c.hpFrameOut;
    ctx.fillStyle = c.hpTrack;
    ctx.fillRect(x, y, w, h);
    this.skin.drawFillX(ctx, fill, x, y, w, h, clamp01(ratio));
    this.skin.draw(ctx, frame, x - o, y - o, w + o * 2, h + o * 2);
  };

  // 막대 위 숫자 (어두운 외곽선으로 막대 색과 무관하게 읽히게)
  FieldRenderer.prototype._barText = function (ctx, text, x, y, font) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = font;
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(0,0,0,0.75)';
    ctx.strokeText(text, x, y);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(text, x, y);
  };

  // 주인공 백뷰 (캐릭터 중 가장 아래 레이어: 몬스터와 대치할 때 맨 앞에 선 주인공이므로 동료가 겹치면 동료가 위에 보인다).
  // 동료 백뷰(SkillFx.renderField)보다 먼저 그린다 (2026-12-13 사용자 결정). 컨트롤 존 경계(botTop)에서 잘린다.
  FieldRenderer.prototype.renderHero = function (ctx, realDt) {
    var combat = this.combat;
    if (!combat.stage) return;
    var w = this.view.width;
    var v = this.view;
    var botTop = this.topH + this.midH;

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
    this._heroX = v.heroX;
    if (heroImg) {
      this._heroH = v.heroHeight;
      this._heroW = this._heroH * heroImg.naturalWidth / heroImg.naturalHeight;
      this._heroY = v.charTop + this._heroH / 2 + bob;
    } else {
      this._heroY = this.topH + this.midH * 0.55 + bob;
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, botTop);
    ctx.clip();
    this._drawHeroAt(ctx, this._heroX, this._heroY, 1, heroAlpha);
    ctx.restore();
  };

  // 앞쪽 레이어: 컨트롤 존 테두리·섬광 돌진·플레이어 HP·결과 텍스트·플래시 (동료 백뷰 다음에 그린다).
  // 돌진 중인 주인공은 잘리지 않고 동료보다 위에 그린다.
  FieldRenderer.prototype.renderFront = function (ctx, realDt) {
    var combat = this.combat;
    if (!combat.stage) return;
    var w = this.view.width;
    var h = this.view.height;
    var v = this.view;
    var cell = this._cell;
    var botTop = this.topH + this.midH;
    var barX = 70;
    var barW = w - 140;
    var striking = this._strikeT >= 0 && this._strikeT < this.strikeSec;
    ctx.textAlign = 'center';

    // 컨트롤 존 테두리 (잘린 캐릭터 백뷰와 터치 패드 경계)
    var inset = v.controlFrameInset;
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(inset, botTop + inset, w - inset * 2, h - botTop - inset * 2);

    if (striking) this._drawStrike(ctx, cell);

    // 플레이어 HP (캐릭터 발치에 겹침, 숫자는 막대 안)
    var hpY = v.playerHpY;
    var hpH = v.playerHpH;
    if (this.skin.ready('gauge_player_hp_frame') && this.skin.ready('gauge_player_hp_fill')) {
      this._skinBar(ctx, 'gauge_player_hp_frame', 'gauge_player_hp_fill', barX, hpY, barW, hpH, this.playerHpRatio);
    } else {
      ctx.fillStyle = 'rgba(40,40,80,0.85)';
      ctx.fillRect(barX, hpY, barW, hpH);
      ctx.fillStyle = '#4CFF8A';
      ctx.fillRect(barX, hpY, barW * this.playerHpRatio, hpH);
    }
    this._barText(ctx, this.playerHpText, w / 2, hpY + hpH / 2, 'bold 13px sans-serif');
    ctx.textAlign = 'center';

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
  // scale: 3x3 프레임 중심 기준 확대 배율, alpha: 투명도 (등장 연출용, 평소 1 / 1)
  // 좌우 반전 기믹은 _flipDisp(가로 배율)로 이미지를 뒤집고, 90° 회전 기믹은 _rotDisp만큼 이미지 중심 기준으로 돌린다.
  // 예고 중에는 _bossSwayX만큼 흔든다.
  FieldRenderer.prototype._drawBossBody = function (ctx, cell, scale, alpha) {
    var combat = this.combat;
    var grid = this.grid;
    var img = this.sprites ? this.sprites.boss(combat.boss.stage, combat.phaseIndex) : null;
    if (img) {
      var s = cell * this.view.bossSpriteRatio;
      ctx.save();
      ctx.globalAlpha = alpha;
      // 궤적 평행이동(와이번 등)만큼 보스 그림도 노드 간격 단위로 밀어 그린다 (페이즈당 이미지 1장 유지)
      var shX = combat.bossShiftCol() * (grid.x[2] - grid.x[1]);
      var shY = combat.bossShiftRow() * (grid.y[1] - grid.y[4]);
      ctx.translate(grid.cx + this._bossSwayX + shX, grid.cy + shY);
      // 회전된 궤적의 평행이동 오프셋은 회전된 원래 궤적 기준이므로, 밀어 그린 뒤 그림 중심에서 회전한다
      if (this._rotDisp !== 0) ctx.rotate(this._rotDisp * Math.PI / 2);
      ctx.scale(scale * this._flipDisp, scale);
      ctx.drawImage(img, -s / 2, -s / 2, s, s);
      ctx.restore();
      ctx.globalAlpha = 1;
      return;
    }
    // [임시] 궤적 선은 이미 변환된 노드로 그리므로 반전 시 가로 배율의 크기만 써서 뒤집히는 느낌만 준다
    // 회전도 남은 보간량(표시값 - 목표값)만큼만 돌려, 연출이 끝나면 변환된 노드 위치와 일치한다
    var sx = scale * Math.abs(this._flipDisp);
    var xname = combat.bossXformName();
    var rotTarget = xname === 'rotCW' ? 1 : (xname === 'rotCCW' ? -1 : 0);
    var rotLeft = this._rotDisp - rotTarget;
    var scaled = sx !== 1 || scale !== 1 || this._bossSwayX !== 0 || rotLeft !== 0;
    if (scaled) {
      ctx.save();
      ctx.translate(grid.cx + this._bossSwayX, grid.cy);
      if (rotLeft !== 0) ctx.rotate(rotLeft * Math.PI / 2);
      ctx.scale(sx, scale);
      ctx.translate(-grid.cx, -grid.cy);
    }
    var pattern = combat.basePattern();
    var color = this._hues[((this._time * 12) | 0) % HUE_STEPS];
    ctx.globalAlpha = 0.45 * alpha;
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
    if (scaled) ctx.restore();
  };

  // 발톱 방어: 방어 대각선을 따라 세 줄 할퀸 자국이 빠르게 그어진 뒤 맥동한다 (Canvas 효과)
  FieldRenderer.prototype._drawClaws = function (ctx, cell) {
    var nodes = this.combat.guardNodes;
    if (!nodes) return;
    var grid = this.grid;
    var x0 = grid.x[nodes[0]];
    var y0 = grid.y[nodes[0]];
    var x1 = grid.x[nodes[2]];
    var y1 = grid.y[nodes[2]];
    var dx = x1 - x0;
    var dy = y1 - y0;
    var len = Math.sqrt(dx * dx + dy * dy);
    var nx = -dy / len;
    var ny = dx / len;
    var draw = clamp01(this._guardT / 0.15);          // 그어지는 진행도
    var pulse = 0.75 + 0.25 * Math.sin(this._time * 14);
    var ext = 0.25;                                   // 양 끝 노드 바깥으로 연장
    ctx.lineCap = 'round';
    ctx.strokeStyle = CLAW_COLOR;
    ctx.shadowColor = CLAW_COLOR;
    ctx.shadowBlur = 20;
    for (var k = -1; k <= 1; k++) {
      var off = k * cell * 0.2;
      var shrink = k === 0 ? 0 : 0.12;                // 바깥 두 줄은 조금 짧게
      var a = -ext + shrink;
      var b = a + (1 + 2 * ext - 2 * shrink) * draw;
      ctx.globalAlpha = (k === 0 ? 1 : 0.8) * pulse;
      ctx.lineWidth = k === 0 ? 7 : 5;
      ctx.beginPath();
      ctx.moveTo(x0 + dx * a + nx * off, y0 + dy * a + ny * off);
      ctx.lineTo(x0 + dx * b + nx * off, y0 + dy * b + ny * off);
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  };

  // 방어 성공: 방어 궤적 가운데 노드에서 방패 섬광 링이 퍼지고 BLOCK! 표기
  FieldRenderer.prototype._drawBlock = function (ctx, cell, realDt) {
    var dur = this.bossCfg.sideAssault.blockFxSec;
    this._blockT += realDt;
    if (this._blockT >= dur) {
      this._blockT = -1;
      return;
    }
    var p = this._blockT / dur;
    var x = this.grid.x[this._blockNode];
    var y = this.grid.y[this._blockNode];
    ctx.globalAlpha = 1 - p;
    ctx.strokeStyle = BLOCK_COLOR;
    ctx.shadowColor = BLOCK_COLOR;
    ctx.shadowBlur = 22;
    ctx.lineWidth = 6 * (1 - p) + 2;
    ctx.beginPath();
    ctx.arc(x, y, cell * (0.3 + 0.9 * p), 0, Math.PI * 2);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('BLOCK!', x, y - cell * 0.2 - p * 20);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  };

  // 은폐 줄의 화면 사각형 (3x3 가로줄 또는 세로줄, 노드 간격 1칸 폭). this._lineX/Y/W/H에 기록한다.
  FieldRenderer.prototype._concealRect = function (line) {
    var grid = this.grid;
    var gap = grid.x[2] - grid.x[1];
    var half = gap * 0.5;
    if (line < 3) {
      this._lineX = grid.x[7 + line] - half;
      this._lineY = grid.y[7] - half;
      this._lineW = gap;
      this._lineH = gap * 3;
    } else {
      var n0 = 7 - (line - 3) * 3;
      this._lineX = grid.x[n0] - half;
      this._lineY = grid.y[n0] - half;
      this._lineW = gap * 3;
      this._lineH = gap;
    }
  };

  // 가릴 줄 표시 (보스 은폐 예고 / 무리 미리보기). k: 진행도 0~1, 끝으로 갈수록 빠르게 깜빡인다.
  FieldRenderer.prototype._drawConcealMark = function (ctx, cell, k) {
    this._concealRect(this.combat.concealDisplayLine());
    var blink = ((this._time * (6 + 12 * k)) | 0) % 2 === 0;
    ctx.globalAlpha = blink ? 0.35 : 0.15;
    ctx.fillStyle = VOID_COLOR;
    ctx.fillRect(this._lineX, this._lineY, this._lineW, this._lineH);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = VOID_COLOR;
    ctx.shadowColor = VOID_COLOR;
    ctx.shadowBlur = 14;
    ctx.lineWidth = 3;
    ctx.setLineDash(DASH);
    ctx.strokeRect(this._lineX, this._lineY, this._lineW, this._lineH);
    ctx.setLineDash(NO_DASH);
    ctx.shadowBlur = 0;
  };

  // 은폐 덮개: 보스는 마도서 페이지, 무리는 공허 안개. k: 덮이는 진행도 0~1
  // 줄 안의 노드·몬스터·궤적이 전혀 보이지 않도록 불투명하게 덮는다.
  FieldRenderer.prototype._drawConcealCover = function (ctx, cell, k) {
    this._concealRect(this.combat.concealDisplayLine());
    var x = this._lineX;
    var y = this._lineY;
    var w = this._lineW;
    var h = this._lineH;
    var boss = this.combat.isBoss();
    ctx.save();
    // 줄 가운데에서 펼쳐지듯 덮인다
    var cx = x + w / 2;
    var cy = y + h / 2;
    ctx.translate(cx, cy);
    ctx.scale(w > h ? k : 1, w > h ? 1 : k);
    ctx.translate(-cx, -cy);
    ctx.fillStyle = boss ? PAGE_COLOR : '#120A20';
    ctx.shadowColor = VOID_COLOR;
    ctx.shadowBlur = 18;
    ctx.fillRect(x, y, w, h);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = VOID_COLOR;
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 3, y + 3, w - 6, h - 6);
    var i;
    if (boss) {
      // 마도서 글줄 (긴 쪽을 따라 맥동하는 룬 줄)
      ctx.globalAlpha = 0.45 + 0.2 * Math.sin(this._time * 4);
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (i = 1; i <= PAGE_LINES; i++) {
        if (w > h) {
          var ly = y + h * i / (PAGE_LINES + 1);
          ctx.moveTo(x + w * 0.08, ly);
          ctx.lineTo(x + w * (i % 2 === 0 ? 0.8 : 0.92), ly);
        } else {
          var lx = x + w * i / (PAGE_LINES + 1);
          ctx.moveTo(lx, y + h * 0.06);
          ctx.lineTo(lx, y + h * (i % 2 === 0 ? 0.82 : 0.94));
        }
      }
      ctx.stroke();
    } else {
      // 공허 안개: 줄 안에서 소용돌이치는 입자
      ctx.globalAlpha = 0.6;
      ctx.fillStyle = VOID_COLOR;
      ctx.beginPath();
      for (i = 0; i < 9; i++) {
        var a = this._time * 1.5 + i * 0.7;
        var px = cx + Math.cos(a) * (w * 0.32) * Math.sin(i * 1.3 + this._time);
        var py = cy + Math.sin(a * 1.2) * (h * 0.32);
        ctx.moveTo(px + 3, py);
        ctx.arc(px, py, 3, 0, Math.PI * 2);
      }
      ctx.fill();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  };

  // 순간이동 링: 사라지는 위치·나타나는 위치의 3x3 중심에서 공허 링이 조여 들거나 퍼진다
  FieldRenderer.prototype._drawTeleportRing = function (ctx, cell) {
    var grid = this.grid;
    var f = this._teleFade;
    ctx.globalAlpha = 1 - f;
    ctx.strokeStyle = VOID_COLOR;
    ctx.shadowColor = VOID_COLOR;
    ctx.shadowBlur = 20;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(grid.cx, grid.cy, cell * (0.3 + 1.2 * f), 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  };

  // 기믹 발동 예고: 몬스터 필드를 어두운 막으로 가리고 가운데에 "패턴이 바뀐다"는 순환 아이콘
  // (화살표 3개가 원을 따라 회전, 점점 빨라짐). 막이 걷히면 변환된 보스가 드러난다.
  FieldRenderer.prototype._drawGimmickWarn = function (ctx, cell, t) {
    var v = this.view;
    var k = clamp01(t / this.bossCfg.gimmickWarnSec);
    var cover = clamp01(t / 0.15); // 빠르게 덮기
    var cx = v.width / 2;
    var cy = (v.fieldTop + v.fieldBottom) / 2;
    var r = 52;
    var head = 20;
    var ARROWS = 3;
    var span = Math.PI * 2 / ARROWS * 0.62;           // 화살표 1개 호 길이
    var base = this._time * (4 + 10 * k);              // 회전 각도 (시계 방향, 점점 빨라짐)
    var color = ((t * (6 + 10 * k)) | 0) % 2 === 0 ? '#FF2A6A' : '#B36BFF';

    // 몬스터 필드 가림막 (헤더와 HP 바·밧줄은 보이게 둔다)
    ctx.globalAlpha = 0.93 * cover;
    ctx.fillStyle = '#0A0618';
    ctx.fillRect(0, v.fieldTop - 6, v.width, v.fieldBottom - v.fieldTop + 12);
    ctx.globalAlpha = 0.6 * cover;
    ctx.strokeStyle = BAND_COLORS[1];
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, v.fieldTop - 6);
    ctx.lineTo(v.width, v.fieldTop - 6);
    ctx.moveTo(0, v.fieldBottom + 6);
    ctx.lineTo(v.width, v.fieldBottom + 6);
    ctx.stroke();

    ctx.globalAlpha = cover;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 18;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    for (var i = 0; i < ARROWS; i++) {
      var a0 = base + i * Math.PI * 2 / ARROWS;
      var a1 = a0 + span;
      ctx.beginPath();
      ctx.arc(cx, cy, r, a0, a1);
      ctx.stroke();
      // 화살촉: 호 끝에서 진행 방향(접선)을 향한 삼각형
      var ex = cx + Math.cos(a1) * r;
      var ey = cy + Math.sin(a1) * r;
      var tx = -Math.sin(a1);
      var ty = Math.cos(a1);
      var nx = Math.cos(a1);
      var ny = Math.sin(a1);
      ctx.beginPath();
      ctx.moveTo(ex + tx * head, ey + ty * head);
      ctx.lineTo(ex + nx * head * 0.7, ey + ny * head * 0.7);
      ctx.lineTo(ex - nx * head * 0.7, ey - ny * head * 0.7);
      ctx.closePath();
      ctx.fill();
    }
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  };

  // 보스 등장 연출 배경: 몬스터 필드 Dim + 상하단 룬 문양 띠 (① 경보에 나타나 ②에서 사라짐, Dim은 ③에서 걷힘)
  FieldRenderer.prototype._drawIntroBack = function (ctx, t) {
    var v = this.view;
    var bc = this.bossCfg;
    var w = v.width;
    var dim = t < bc.introAppearSec ? 0.7 : 0.7 * (1 - clamp01((t - bc.introAppearSec) / (bc.introSec - bc.introAppearSec)));
    ctx.globalAlpha = dim;
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, w, this.topH);

    var bandA = t < bc.introAlertSec ? clamp01(t / 0.15)
      : 1 - clamp01((t - bc.introAlertSec) / (bc.introAppearSec - bc.introAlertSec));
    if (bandA <= 0) {
      ctx.globalAlpha = 1;
      return;
    }
    var bh = 20;
    var step = 28;
    var scroll = (this._time * 120) % step;
    for (var b = 0; b < 2; b++) {
      var y = b === 0 ? v.fieldTop - bh / 2 : v.fieldBottom - bh / 2;
      var color = BAND_COLORS[b];
      ctx.globalAlpha = bandA * 0.85;
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 16;
      ctx.fillRect(0, y, w, bh);
      ctx.shadowBlur = 0;
      // 룬 문양 (마름모), 위 띠는 오른쪽, 아래 띠는 왼쪽으로 흐른다
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.beginPath();
      var cy = y + bh / 2;
      var off = b === 0 ? scroll : step - scroll;
      for (var x = -step + off; x < w + step; x += step) {
        ctx.moveTo(x, cy - 6);
        ctx.lineTo(x + 6, cy);
        ctx.lineTo(x, cy + 6);
        ctx.lineTo(x - 6, cy);
        ctx.closePath();
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };

  // 보스 등장 ③ 준비: 3x3 룬 프레임이 노드 순서대로 조립된다
  FieldRenderer.prototype._drawRuneFrameAssemble = function (ctx, cell, t) {
    var bc = this.bossCfg;
    var grid = this.grid;
    var p = clamp01((t - bc.introAppearSec) / (bc.introSec - bc.introAppearSec));
    ctx.setLineDash(DASH);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    for (var n = 1; n <= 9; n++) {
      var k = clamp01((p - (n - 1) * 0.06) / 0.4);
      if (k <= 0) continue;
      var e = k * (2 - k);
      ctx.globalAlpha = k;
      ctx.beginPath();
      ctx.arc(grid.x[n], grid.y[n], cell * 0.2 * (0.3 + 0.7 * e), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.setLineDash(NO_DASH);
    ctx.globalAlpha = 1;
  };

  // 보스 등장 연출 전경: ① 중앙 WARNING 점멸, ② 이름 + 별칭 카드 슬라이드 인, ③ 카드 퇴장
  FieldRenderer.prototype._drawIntroFront = function (ctx, t) {
    var v = this.view;
    var bc = this.bossCfg;
    var w = v.width;
    var midY = (v.fieldTop + v.fieldBottom) / 2;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (t < bc.introAlertSec) {
      if (((t * 8) | 0) % 2 === 0) {
        ctx.font = 'bold 52px sans-serif';
        ctx.fillStyle = '#FF2A2A';
        ctx.shadowColor = '#FF2A2A';
        ctx.shadowBlur = 24;
        ctx.fillText('WARNING', w / 2, midY);
        ctx.shadowBlur = 0;
      }
      return;
    }

    // 카드: ② 시작 introCardInSec 동안 오른쪽에서 슬라이드 인, ③ 시작 introCardOutSec 동안 왼쪽으로 퇴장
    var cardW = 300;
    var cardH = 64;
    var cx = w / 2;
    var a = 1;
    if (t < bc.introAppearSec) {
      var pin = clamp01((t - bc.introAlertSec) / bc.introCardInSec);
      cx = w / 2 + (1 - pin * (2 - pin)) * w;
    } else {
      var pout = clamp01((t - bc.introAppearSec) / bc.introCardOutSec);
      if (pout >= 1) return;
      cx = w / 2 - pout * pout * w;
      a = 1 - pout;
    }
    var cy = v.fieldBottom - cardH / 2 - 14;
    var x0 = cx - cardW / 2;
    ctx.globalAlpha = a * 0.85;
    ctx.fillStyle = '#12061E';
    ctx.fillRect(x0, cy - cardH / 2, cardW, cardH);
    ctx.globalAlpha = a;
    ctx.fillStyle = BAND_COLORS[0];
    ctx.fillRect(x0, cy - cardH / 2, 6, cardH);
    ctx.fillStyle = BAND_COLORS[1];
    ctx.fillRect(x0 + cardW - 6, cy - cardH / 2, 6, cardH);
    ctx.font = '14px sans-serif';
    ctx.fillStyle = '#C8A8FF';
    ctx.fillText(this.bossTitleText, cx, cy - 14);
    ctx.font = 'bold 26px sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(this.bossNameText, cx, cy + 12);
    ctx.globalAlpha = 1;
  };

  // 페이즈 전환 연출: 몬스터 필드 섬광 + PHASE N 표기 (페이즈 이미지는 연출 시작 시 교체됨)
  FieldRenderer.prototype._drawPhaseShift = function (ctx, t) {
    var v = this.view;
    var p = clamp01(t / this.bossCfg.phaseShiftSec);
    ctx.globalAlpha = 0.6 * (1 - p) * (1 - p);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, v.width, this.topH);

    var idx = this.combat.phaseIndex;
    if (idx >= PHASE_TEXTS.length) idx = PHASE_TEXTS.length - 1;
    var pop = p < 0.2 ? 1.4 - 2 * p : 1;
    ctx.globalAlpha = p > 0.75 ? (1 - p) / 0.25 : 1;
    ctx.save();
    ctx.translate(v.width / 2, (v.fieldTop + v.fieldBottom) / 2);
    ctx.scale(pop, pop);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 44px sans-serif';
    ctx.fillStyle = '#FFE600';
    ctx.shadowColor = '#FF2A2A';
    ctx.shadowBlur = 20;
    ctx.fillText(PHASE_TEXTS[idx], 0, 0);
    ctx.restore();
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
      ctx.globalAlpha = (0.75 + 0.25 * Math.sin(t * 6)) * this._teleFade;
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
      ctx.globalAlpha = (almost ? (((t * 12) | 0) % 2 === 0 ? 1 : 0.3) : 0.85) * this._teleFade;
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
      // 기믹 대형 변환 잔상 (본체보다 먼저 그림, 남은 수명만큼 옅어짐)
      for (var g = 0; g < swarm.ghostMax; g++) {
        if (swarm.ghostLife[g] <= 0) continue;
        var gx = ox + swarm.ghostX[g] * cell;
        var gy = oy + swarm.ghostY[g] * cell;
        ctx.globalAlpha = 0.55 * swarm.ghostAlpha(g);
        if (img) {
          ctx.drawImage(img, gx - s / 2, gy - s / 2, s, s);
        } else {
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(gx, gy, s * 0.32, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // 측면 강습 돌진 프레임 잔상 (무리 전체를 지나간 프레임 위치에 옅게)
      for (var fg = 0; fg < FRAME_GHOSTS; fg++) {
        if (this._fgLife[fg] <= 0) continue;
        var fox = ox + (this._fgCol[fg] - this._dispCol) * cell;
        var foy = oy + (this._fgRow[fg] - this._dispRow) * cell;
        ctx.globalAlpha = 0.5 * this._fgLife[fg] / this.formationCfg.ghostLifeSec;
        for (var fm = 0; fm < swarm.count; fm++) {
          var fx = fox + swarm.x[fm] * cell;
          var fy = foy + (swarm.y[fm] - swarm.lift[fm]) * cell;
          if (img) {
            ctx.drawImage(img, fx - s / 2, fy - s / 2, s, s);
          } else {
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(fx, fy, s * 0.32, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      // 발톱 방어 중에는 무리를 옅게 (발톱 자국이 그을 대상임을 분명히)
      var memberAlpha = this.combat.isGuarding() ? this.bossCfg.sideAssault.swarmGuardAlpha : 1;
      ctx.globalAlpha = memberAlpha;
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
      ctx.globalAlpha = 1;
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
  // grow: 도화선 점화 연출 비율 (0 ~ 1, 평소 1)
  FieldRenderer.prototype._drawRope = function (ctx, x0, y, width, realDt, grow) {
    var combat = this.combat;
    var target = combat.ringRatio();
    if (target > this._ropeDisp) {
      var k = realDt * 15;
      this._ropeDisp += (target - this._ropeDisp) * (k < 1 ? k : 1);
    } else {
      this._ropeDisp = target;
    }
    var warn = combat.ringTimer <= this.ropeWarnSec;
    var paused = combat.gimmickWarnTime() >= 0; // 기믹 예고 중 밧줄 정지
    var len = width * this._ropeDisp * grow;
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
    var flick = paused ? 0.45 : 0.65 + 0.35 * Math.sin(this._time * freq); // 정지 중에는 불꽃이 흔들리지 않고 어둡게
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
