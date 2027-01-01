// 상단 몬스터 필드 / 중단 플레이어 필드 렌더링 (에셋 없이 Canvas 벡터 드로잉)
// - 진행 헤더 (STAGE / TARGET / TYPE), 3x3 룬 프레임, 몬스터 HP 바, 밧줄 공격 타이머 (기획서 1.2)
// - 일반/중갑/암살/강습: 노드별 소형 몬스터 무리 (SwarmView). 정답 궤적 순서는 표시하지 않는다.
// - 보스: 궤적 모양으로 조립한 구조물 + 끝점 맥동 / 닫힌 궤적 이중 회전 링 마커, 흐린 보스가 뒤에서 튕겨 다닌다 (BossView, 기획서 4.6)
//   구조물 파일이 없으면 [임시] 반투명 무지개 궤적 선으로 대체한다.
// - 스프라이트 파일이 없으면 [임시] 벡터 그림으로 대체한다 (SpriteCache)
// - 정타 시 요정 섬광 돌진: 주인공이 작아지며 몬스터 프레임의 시작 노드로 직접 날아가 별빛 폭발 + 검기 호,
//   이후 원위치 점멸 복귀 (기획서 4.3)
//   타격마다 주인공 → 1번 동료 → 2번 동료 순으로 번갈아 돌진한다 (연출만, 2026-12-27 사용자 결정). 빈 슬롯은 건너뛴다.
// - 필드 그리드 위치에 따라 미러 그리드(mirrorGrid) 레이아웃을 갱신하고, 위치 변경은 미끄러지듯 보간한다
// - 플레이어 HP, 경과 시간, 주인공 플레이스홀더, 피격/정타 플래시
// - 보스 등장 연출 (기획서 3.5): ① 경보(Dim, 룬 문양 띠, WARNING 점멸, 미세 진동) ② 확대 등장 + 이름 카드 슬라이드 인
//   ③ 이름 카드 퇴장, 3x3 룬 프레임 조립, 밧줄 점화. 페이즈 전환 연출: 섬광 + PHASE N. 사운드는 미구현.
// - 보스 형태 변환 기믹 (기획서 6.3): 예고 중 몬스터 필드를 가림막으로 덮고 순환 아이콘 회전 (입력 잠금, 밧줄 정지 표시),
//   막이 걷히면 변환된 노드 모양으로 구조물이 다시 조립된다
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
  var SHOT_NAMES = ['', 'bossShot1', 'bossShot2', 'bossShot3', 'bossShot4', 'bossShot5']; // 스테이지 번호 -> 투사체 그림
  var STRIKE_COLOR = '#FFF3A0';
  var HERO = -1; // 공격 캐릭터 번호: 주인공 (0 이상은 동료 슬롯)
  var HUE_STEPS = 36;
  var MAX_TIME_TEXT = 1000;
  var FORM_LETTERS = 'ABCDEFGHI';
  var PHASE_TEXTS = ['PHASE 1', 'PHASE 2', 'PHASE 3', 'PHASE 4', 'PHASE 5'];
  var WARN_GLOW = '#FF1E3C'; // 경보 고리 뒤의 붉은 빛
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
    this.onImpact = null; // (치명타 여부) 돌진이 노드에 닿은 순간. main.js가 타격음을 연결한다
    this.hitFx = new POF.HitFx(opts.hitFx); // 피해 숫자·화면 흔들림·히트스톱
    this.fxView = opts.fxView; // 기믹 효과 그림 크기 (Balance.fxView)
    this.skin = opts.skin;     // HUD 부품 이미지 (HudSkin)
    this.background = opts.background || null; // 전투 배경 (BattleBackground, 없으면 단색)
    this.bossView = opts.bossView; // 보스 모습·구조물 (BossView)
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
    this._dualA = null;         // 쌍두 공격 두 궤적 (막은 뒤 흩어지는 연출까지 기억)
    this._dualB = null;
    this._dualBurstA = 0;       // 막은 궤적이 흩어지는 진행도 (0~1)
    this._dualBurstB = 0;
    this._groggyT = 0;          // 그로기 표시 경과 시간
    this._groggyFade = 0;       // 그로기 종료 후 선명한 보스가 흐려지며 남은 정도 (1 -> 0)
    this._groggyFromX = 0;      // 그로기 시작 때 흐린 보스가 있던 위치
    this._groggyFromY = 0;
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
    this.legFade = null;       // LegFade (다리를 컨트롤 존 쪽으로 흐려지게, main.js가 넣는다)
    this.traceRenderer = null; // GridRenderer (은폐 중 상단 궤적을 덮개 밑에 그린다, main.js가 넣는다)
    this._concealT = 0;        // 은폐 경과 시간 (음수: 무리 은폐 미리보기 남은 시간)
    this._lineX = 0;           // 은폐 줄 화면 사각형 (_concealRect)
    this._lineY = 0;
    this._lineW = 0;
    this._lineH = 0;
    this.wingFlap = null; // WingFlap (주인공 날갯짓, main.js가 연결)
    this._heroImg = null;
    this._heroW = 0;
    this._heroH = 0;
    this._strikeT = -1;        // 섬광 돌진 경과 시간 (-1: 없음)
    this._strikeNode = 0;      // 타격 시작 노드
    this._impactWait = false;  // 돌진이 아직 노드에 닿지 않음 (닿는 순간 _impact가 섬광·흔들림·숫자·HP를 반영)
    this._impactDmg = 0;
    this._strikeCrit = false;  // 이번 타격이 치명타
    this._heldHp = -1;         // 닿을 때까지 미뤄 둔 HP 표시 (-1: 없음)
    this._heldMaxHp = 0;
    this.partners = null;      // 편성 동료 (슬롯 순서, 빈 슬롯 null). main.js가 연결한다
    this._strikeWho = HERO;    // 지금 돌진하는 캐릭터 (HERO 또는 동료 슬롯)
    this._nextWho = HERO;      // 다음 타격 차례
    this.breathCfg = null;     // 몬스터 숨쉬기 값 (Balance.breath, main.js가 연결)
    this._breathT = 0;         // 숨쉬기 진행 시간 (결빙·기절·정지 중에는 멈춘다)
    this.attackFx = null;      // 적 공격 연출 (AttackFx, main.js가 연결)
    this._gimA = null;         // 달려드는 기믹 궤적 (발톱·균열, 쌍두의 사슬)
    this._gimB = null;         // 쌍두의 뱀 궤적
    this._gimDual = false;
    this.shotFx = null;        // 보스 투사체 (ShotFx, main.js가 연결)
    this._hpHeld = false;      // 공격이 닿을 때까지 플레이어 HP 표시를 미루는 중
    this._hpNow = 0;
    this._hpMax = 0;
    this.shadeCfg = null;      // 원거리 동료의 그림자 값 (Balance.rangedShade, main.js가 연결)
    this.shadowCfg = null;     // 소형 몬스터의 바닥 그림자 값 (Balance.swarmShadow, main.js가 연결)
    this._shadowImg = null;    // 구운 그림자 그림과 그 원본 몬스터 그림
    this._shadowSrc = null;
    this.monsterFit = 1;       // 몬스터 그림을 미리 줄여 둘 배율 (Balance.monsterFit, main.js가 연결)
    this.behindFx = null;      // 적보다 뒤에 그리는 스킬 연출 (StrikeFx, main.js가 연결)
    this.shotCfg = null;       // 투사체를 날리는 원거리 동료의 값 (Balance.partnerShot, main.js가 연결)
    this._shade = [];          // 슬롯별 구운 그림자와 그 원본 그림
    this._shadeSrc = [];
    this.dust = null;          // 돌진 가루 (DashDust, main.js가 연결)
    this._dustOn = false;      // 이번 돌진에서 가루를 뿌리는 중 (노드에 닿으면 끝)
    this._dustX = 0;           // 마지막으로 가루를 뿌린 위치
    this._dustY = 0;
    this.iceFx = null;         // 결빙 얼음 그림 (IceFx, main.js가 연결)
    this._forcedWho = HERO;    // 확정 치명타 패시브를 가진 동료가 차례와 상관없이 공격 (HERO: 없음)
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

    this.standby = false;   // 전투 시작 카운트다운: 몬스터 쪽은 배경만 보인다 (main.js)
    this.stageText = '';
    this.targetText = '';
    this.warningText = '';
    this.typeText = '';
    this.patternText = '';
    this.hpText = '';
    this.playerHpText = '';
    this.resultText = '';
    this.resultSubText = '';
    this._clearT = -1;  // 클리어 글자 연출 경과 시간 (-1: 클리어 아님)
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

    this._whiteT = 0;          // 맞은 적이 하얗게 번쩍이는 남은 시간 (hitFx.cfg.whiteSec)
    this.flashTimer = 0;
    this.flashDuration = 0.15;
    this.flashColor = '#FFFFFF';
    this._flashFills = {}; // 플래시 색 -> 세로 그라데이션

    var self = this;
    bus.on(E.STAGE_STARTED, function (index) {
      var stage = combat.stages[index];
      self.stageText = (combat.endless ? '무한 ' : 'STAGE ' + stage.stage) + '  ' + stage.region;
      self.resultText = '';
      self.resultSubText = '';
    });
    bus.on(E.STAGE_STARTED, function (index) {
      if (self.sprites) self.sprites.preloadStage(combat.stages[index], combat.bosses[index]);
      if (self.sprites && combat.endless) self.sprites.preloadMonsters(combat.stages);
    });
    // 무한 전투: 다음 지역 보스 이미지를 미리 불러오고, 지역 이름과 처치 수를 바꾼다
    bus.on(E.REGION_NEXT, function (index) {
      if (self.sprites) self.sprites.preloadStage(combat.stages[index], combat.bosses[index]);
    });
    bus.on(E.REGION_CHANGED, function (index) {
      self.stageText = '무한   ' + combat.stages[index].region;
      self.warningText = '';
    });
    bus.on(E.MONSTER_SPAWNED, function (waveIndex) {
      self._whiteT = 0;
      self._impactWait = false;
      self._heldHp = -1;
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
      self.targetText = combat.endless ? '처치 ' + combat.kills
        : 'TARGET: [ ' + pad2(waveIndex + 1) + ' / ' + pad2(combat.waveCount) + ' ]';
      self.warningText = combat.isBoss() ? 'WARNING: BOSS' : '';
      if (combat.isBoss()) {
        self.bossNameText = combat.boss.name;
        self.bossTitleText = combat.boss.title || '';
        self._flipDisp = 1;
        self._rotDisp = 0;
      }
      self._dualA = self._dualB = null;
      self._groggyFade = 0;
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
      if (self._impactWait) {
        self._heldHp = hp;
        self._heldMaxHp = maxHp;
        return;
      }
      self._showHp(hp, maxHp);
    });
    bus.on(E.PLAYER_HP, function (hp, maxHp) {
      self._hpNow = hp;
      self._hpMax = maxHp;
      self._hpHeld = self.attackFx !== null && self.attackFx.pending(); // 맞는 순간에 함께 줄어들게 한다
      if (!self._hpHeld) self._showPlayerHp();
    });
    bus.on(E.PATTERN_HIT, function (dmg, node) {
      self._impact(); // 앞 타격이 아직 닿지 않았으면 먼저 반영한다
      self._strikeT = 0;
      self._strikeNode = node;
      self._strikeCrit = combat.lastHitCrit;
      self._strikeHeavy = combat.isGroggy(); // 그로기 한 방
      self._impactDmg = dmg;
      self._impactWait = true;
      self._pickAttacker();
      self._dustOn = false;
    });
    // 동료 피해 스킬: 3x3 구역 가운데에 피해 숫자
    bus.on(E.SKILL_HIT, function (slot, dmg) {
      self._whiteT = self.hitFx.cfg.whiteSec;
      self.swarm.hit(true);
      if (combat.isBoss() && !combat.isGroggy()) self.bossView.flinch(self.partners && self.partners[slot] ? self.partners[slot].color : STRIKE_COLOR);
      var big = combat.lastSkillCrit; // 치명타면 CRITICAL! 글자(SkillFx) 아래에 더 크게
      self.hitFx.addNumber(dmg, self.grid.cx, self.grid.cy + (big ? self.hitFx.cfg.critOffsetY : self.hitFx.cfg.numberOffsetY), big ? 'heavy' : combat.lastSkillFixed ? 'fixed' : 'crit');
    });
    // 스킬 직후 확정 치명타 (바로 뒤에 PATTERN_HIT가 온다): 그 동료가 직접 공격한다
    bus.on(E.PARTNER_PASSIVE, function (slot) {
      var pd = self.partners ? self.partners[slot] : null;
      if (pd && pd.passive.type === 'critAfterSkill') self._forcedWho = slot;
    });
    bus.on(E.STAGE_STARTED, function () {
      self.hitFx.reset();
      if (self.dust) self.dust.reset();
      if (self.attackFx) self.attackFx.reset();
      self._impactWait = false;
      self._heldHp = -1;
      self._strikeT = -1;
      self._strikeWho = HERO;
      self._nextWho = HERO;
      self._forcedWho = HERO;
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
      self._dualA = combat.dualA;
      self._dualB = combat.dualB;
      self._dualBurstA = self._dualBurstB = 0;
    });
    bus.on(E.GROGGY_START, function () {
      self._snapFrame();
      self._groggyT = 0;
      self._groggyFromX = self.bossView.x;
      self._groggyFromY = self.bossView.y;
    });
    bus.on(E.GROGGY_END, function (hit) {
      // 보스는 있던 자리에서 흐려지며 다시 튕겨 다니고, 구조물은 새 위치에서 조립된다
      self._snapFrame();
      self._groggyFade = 1;
      if (hit) self._flash('#FFE600', 0.3);
    });
    bus.on(E.GUARD_START, function () {
      // 보스는 진입 연출 동안 이미 발톱을 그리기 시작했으므로 이어서 진행 (무리만 새로 시작)
      if (!combat.isBoss()) self._guardT = 0;
    });
    bus.on(E.GUARD_BLOCK, function (node) {
      self._blockT = 0;
      self._blockNode = node;
      // 마지막 궤적을 막으면 방어가 바로 끝나므로 여기서 흩어지기 시작한다
      if (combat.isDual() && self._dualA) {
        if (!combat.dualA && self._dualBurstA === 0) self._dualBurstA = 0.01;
        if (!combat.dualB && self._dualBurstB === 0) self._dualBurstB = 0.01;
      }
      self._flash(BLOCK_COLOR, 0.2);
    });
    // 타격 연출 종료 후 반응: 대형 변경이 없으면(MONSTER_PATTERN 미수신) 렌더 시 제자리 점프
    bus.on(E.MONSTER_REACT, function () {
      self._impact(); // 빠른 연속 입력: 대형이 바뀌기 전에 이번 타격을 반영한다
      if (!combat.isBoss()) self._hitPending = true;
    });
    bus.on(E.MONSTER_KILLED, function () {
      self._impact();
      self._hitPending = false;
      if (combat.endless) self.targetText = '처치 ' + combat.kills;
      if (!combat.isBoss()) self.swarm.kill();
    });
    bus.on(E.PATTERN_MISS, function () {
      self._flash('#FF2A2A', 0.25);
    });
    bus.on(E.MONSTER_ATTACK, function () {
      self._enemyDash(true);
    });
    bus.on(E.ATTACK_BLOCKED, function () {
      self._enemyDash(false);
    });
    bus.on(E.STAGE_CLEARED, function (index, clearTimeSec) {
      self.resultText = 'CLEAR!';
      self._clearT = 0;
      self.resultSubText = 'TIME ' + clearTimeSec.toFixed(1) + 's';
    });
    bus.on(E.PLAYER_DEAD, function () {
      self.resultText = combat.endless ? '도전 종료' : 'GAME OVER';
      self._clearT = -1;
      self.resultSubText = '';
    });
  }

  // 카운트다운이 끝나면 첫 몬스터가 뛰어오르며 등장한다
  FieldRenderer.prototype.reveal = function () {
    if (!this.standby) return;
    this.standby = false;
    this.swarm.hopAll();
  };

  // 3x3 프레임을 미끄러짐 없이 현재 위치로 옮긴다
  FieldRenderer.prototype._snapFrame = function () {
    this._dispCol = this._fromCol = this._toCol = this.combat.posCol;
    this._dispRow = this._fromRow = this._toRow = this.combat.posRow;
    this._moveT = 1;
    this._teleFade = 1;
    this._flipDisp = 1;
    this._rotDisp = 0;
  };

  FieldRenderer.prototype._showPlayerHp = function () {
    this.playerHpText = 'HP ' + Math.round(this._hpNow) + ' / ' + Math.round(this._hpMax);
    this.playerHpRatio = this._hpMax > 0 ? this._hpNow / this._hpMax : 0;
  };

  FieldRenderer.prototype._showHp = function (hp, maxHp) {
    this.hpText = Math.round(hp) + ' / ' + Math.round(maxHp);
    this.hpRatio = maxHp > 0 ? hp / maxHp : 0;
  };

  // 밧줄이 다 타 공격이 나갔다: 보스, 막지 못한 기믹, 무리 중 하나가 플레이어에게 달려든다. hurts: 실제로 맞았는지
  FieldRenderer.prototype._enemyDash = function (hurts) {
    var combat = this.combat;
    if (!this.attackFx) return;
    if (combat.isGuarding()) {
      // 이 공격 뒤에 방어가 끝나며 궤적이 지워지므로 지금 기억해 둔다
      this._gimDual = combat.isDual();
      this._gimA = this._gimDual ? combat.dualA : combat.guardNodes;
      this._gimB = this._gimDual ? combat.dualB : null;
      this.attackFx.start(POF.AttackFx.GIMMICK, hurts);
    } else if (this._shotImage()) {
      this.shotFx.launch(this._muzzleX(this._cell), this._muzzleY(this._cell));
      this.attackFx.start(POF.AttackFx.SHOT, hurts);
    } else {
      this.attackFx.start(combat.isBoss() ? POF.AttackFx.BOSS : POF.AttackFx.SWARM, hurts);
    }
  };

  // 지금 공격하는 요정의 색
  FieldRenderer.prototype._strikeColor = function () {
    var pd = this._strikeWho === HERO ? null : this.partners[this._strikeWho];
    return pd ? pd.color : STRIKE_COLOR;
  };

  // 보스 투사체 그림. 아직 없으면 null (보스가 몸으로 달려든다)
  FieldRenderer.prototype._shotImage = function () {
    var combat = this.combat;
    return combat.isBoss() && this.sprites ? this.sprites.fx(SHOT_NAMES[combat.boss.stage]) : null;
  };

  // 보스 그림에서 투사체가 나오는 위치 (화면 좌표). 움찔하거나 떨 때 함께 움직인다
  FieldRenderer.prototype._muzzleX = function (cell) {
    var bv = this.bossView;
    return bv.x + bv.ox + (this.attackFx.cfg.shots[this.combat.boss.stage].from.x - 0.5) * bv.size(cell) * bv.zoom;
  };
  FieldRenderer.prototype._muzzleY = function (cell) {
    var bv = this.bossView;
    return bv.y + bv.oy + (this.attackFx.cfg.shots[this.combat.boss.stage].from.y - 0.5) * bv.size(cell) * bv.zoom;
  };

  // 보스 투사체 뒤쪽 층 (보스와 구조물 사이): 모이는 모습, 꼬리, 날아오는 앞 절반
  FieldRenderer.prototype._drawShotBack = function (ctx, cell) {
    var fx = this.attackFx;
    var img = fx && this.shotFx ? this._shotImage() : null;
    if (!img) return;
    var no = this.combat.boss.stage;
    if (fx.kind === POF.AttackFx.SHOT) {
      this.shotFx.drawBack(ctx, no, img, this.view.heroX, this._heroY, cell, fx.reach, fx.fade, fx.time());
      return;
    }
    var k = this.combat.state === StageCombat.STATE_BATTLE && !this.combat.isGroggy() ? this.bossView.charge() : 0;
    if (k >= 0.05) this.shotFx.drawCharge(ctx, no, img, this._muzzleX(cell), this._muzzleY(cell), cell, k, this._time);
  };

  // 보스 투사체 앞쪽 층 (구조물과 캐릭터 위): 날아오는 뒤 절반과 터지는 모습
  FieldRenderer.prototype._drawShotFront = function (ctx) {
    var fx = this.attackFx;
    var img = fx && this.shotFx && fx.kind === POF.AttackFx.SHOT ? this._shotImage() : null;
    if (!img) return;
    var no = this.combat.boss.stage;
    this.shotFx.drawFront(ctx, no, img, fx.reach, fx.fade, fx.time(), this.bossCfg.view.stages[no].glow);
  };

  // 막지 못한 발톱·균열·쌍두 궤적이 플레이어에게 날아와 부딪치고 커지며 사라진다 (캐릭터보다 위)
  FieldRenderer.prototype._drawGimmickDash = function (ctx, cell) {
    var fx = this.attackFx;
    if (!fx || fx.kind !== POF.AttackFx.GIMMICK) return;
    var grid = this.grid;
    var k = (1 + fx.cfg.gimmickScale * fx.reach) * (1 + 0.25 * fx.fade);
    ctx.save();
    ctx.translate(grid.cx + (this.view.heroX - grid.cx) * fx.reach, grid.cy + (this._heroY - grid.cy) * fx.reach);
    ctx.scale(k, k);
    ctx.translate(-grid.cx, -grid.cy);
    if (this._gimDual) {
      var no = this.combat.boss.stage;
      if (this._gimA) this.bossView.drawDual(ctx, grid, this._gimA, no, false, cell, 1, fx.fade, this._time);
      if (this._gimB) this.bossView.drawDual(ctx, grid, this._gimB, no, true, cell, 1, fx.fade, this._time);
    } else if (this._gimA) {
      this._drawClaws(ctx, cell, this._gimA, 1 - fx.fade);
    }
    ctx.restore();
  };

  // 밧줄이 거의 다 탔을 때 보스가 붉게 빛나는 정도 (0~1). 밧줄이 멈춰 있으면 -1 (지금 모습 유지)
  FieldRenderer.prototype._bossWindup = function () {
    var combat = this.combat;
    if (combat.isRopeStopped()) return -1;
    if (combat.state !== StageCombat.STATE_BATTLE || combat.isGuarding() || combat.isWarnLocked()) return 0;
    return clamp01(1 - combat.ringTimer / this.bossCfg.view.react.windupSec);
  };

  // 돌진이 노드에 닿는 순간: 섬광, 맞은 대상 흔들림, 피해 숫자, HP 표시를 한꺼번에 반영한다. 이미 반영했으면 아무 일도 없다.
  FieldRenderer.prototype._impact = function () {
    if (!this._impactWait) return;
    this._impactWait = false;
    var fx = this.hitFx;
    var node = this._strikeNode;
    this._whiteT = fx.cfg.whiteSec;
    if (this._strikeCrit) this._flash('#FFFFFF', 0.12); // 화면 번쩍임은 치명타만. 평소에는 맞은 적만 번쩍인다 (2026-12-30)
    this.swarm.hit(this._strikeCrit || this._strikeHeavy); // 맞은 대상만 흔든다. 보스 구조물도 같은 흔들림 값을 쓴다
    if (node >= 1 && node <= 9) {
      fx.addNumber(this._impactDmg, this.grid.x[node],
        this.grid.y[node] + (this._strikeCrit ? fx.cfg.critOffsetY : fx.cfg.numberOffsetY), this._strikeHeavy ? 'heavy' : this._strikeCrit ? 'crit' : 'normal');
      if (this.combat.isBoss() && !this.combat.isGroggy()) this.bossView.hit(this.grid.x[node], this.grid.y[node], this._strikeCrit, this._strikeColor());
    }
    if (this._heldHp >= 0) {
      this._showHp(this._heldHp, this._heldMaxHp);
      this._heldHp = -1;
    }
    if (this.onImpact) this.onImpact(this._strikeCrit);
  };

  // 맞은 적의 하얀 번쩍임 세기 (0: 없음)
  FieldRenderer.prototype._whiteAlpha = function () {
    return this._whiteT > 0 ? this.hitFx.cfg.whiteAlpha * this._whiteT / this.hitFx.cfg.whiteSec : 0;
  };

  FieldRenderer.prototype._flash = function (color, duration) {
    this.flashColor = color;
    this.flashDuration = duration;
    this.flashTimer = duration;
  };

  // 아래로 갈수록 옅어지는 플래시 (기획서 3.4 경계 없는 연결). 색마다 처음 한 번만 만든다.
  FieldRenderer.prototype._flashFill = function (ctx, color) {
    var g = this._flashFills[color];
    if (!g) {
      g = ctx.createLinearGradient(0, 0, 0, this.topH + this.midH);
      g.addColorStop(0, color);
      g.addColorStop(0.5, color);
      g.addColorStop(1, color + '00');
      this._flashFills[color] = g;
    }
    return g;
  };

  // 보스 위치 변경 감지 및 미끄러짐 보간
  FieldRenderer.prototype._updateMove = function (realDt) {
    var combat = this.combat;
    // 측면 강습 연출 중에는 아래에서 위치를 직접 정한다 (여기서 이동을 다시 시작하면 도약 보스가 위로 밀린다)
    if (combat.state !== StageCombat.STATE_ASSAULT && (combat.posCol !== this._toCol || combat.posRow !== this._toRow)) {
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
      var exitSec = combat.assaultExitSec();
      if (combat.boss.assaultStyle === 'rift') {
        // 공허 균열: 미끄러지지 않고 제자리에서 사라진 뒤 도착 위치에 균열이 열린다
        var gone = dt >= exitSec;
        this._dispCol = gone ? combat.assaultToCol : this._assaultFromCol;
        this._teleFade = gone ? 1 : 1 - dt / exitSec;
        if (gone) this._guardT = dt - exitSec;
      } else if (combat.boss.assaultStyle === 'dive') {
        // 급강하: 구조물도 보스와 함께 위로 솟구쳐 사라지고, 도착 위치에 대각선으로 내리꽂힌다
        var risen = dt >= exitSec;
        this._dispCol = risen ? combat.assaultToCol : this._assaultFromCol;
        if (risen) this._guardT = dt - exitSec;
      } else if (dt < exitSec) {
        p = dt / exitSec;
        this._dispCol = this._assaultFromCol + (this._offCol(exitLeft) - this._assaultFromCol) * p * p;
      } else {
        // 진입 구간: 보스는 다시 나타나지 않고 도착 위치에 룬 프레임과 발톱 자국이 먼저 나타난다
        this._dispCol = combat.assaultToCol;
        this._guardT = dt - exitSec;
      }
      // 진입 완료 시 posCol 변경으로 미끄러짐 보간이 다시 일어나지 않게 맞춰 둔다
      this._fromCol = this._toCol = combat.assaultToCol;
      this._dispRow = this._fromRow = this._toRow = combat.posRow;
      if (combat.boss.assaultStyle !== 'rift') this._teleFade = 1;
      if (combat.boss.assaultStyle === 'dive' && dt < exitSec) this._dispRow -= (combat.posRow + 3.3) * (dt / exitSec) * (dt / exitSec);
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
    if (this._whiteT > 0) this._whiteT -= realDt;
    if (this.flashTimer > 0) {
      this.flashTimer -= realDt;
      if (this.flashTimer < 0) this.flashTimer = 0;
    }

    var w = this.view.width;
    var h = this.view.height;
    var grid = this.grid;
    var combat = this.combat;
    if (!combat.stage) return;

    this.hitFx.update(realDt);
    this._updateMove(realDt);
    var cell = this._layoutMirror();
    if (this._impactWait && this._strikeT + realDt >= this.strikeSec * this.strikeDashRatio) this._impact();

    // 피격 후 대형이 그대로면 무리 전체 제자리 점프 (같은 대형 재추첨)
    if (this._hitPending) {
      this._hitPending = false;
      if (combat.state === StageCombat.STATE_BATTLE && !combat.isBoss()) this.swarm.hopAll();
    }
    this.swarm.update(realDt);

    // 배경 (상단·중단 구분 없이 한 화면, 2026-12-13 UI 개편)
    if (this.background) {
      this.background.render(ctx, realDt);
    } else {
      ctx.fillStyle = '#0B0B1A';
      ctx.fillRect(0, 0, w, h);
    }

    if (this.standby) {
      this._cell = cell;
      return;
    }

    // 처치 타격 연출 / 페이즈 전환 연출 중에도 몬스터와 프레임을 표시한다
    var battle = combat.state === StageCombat.STATE_BATTLE || combat.state === StageCombat.STATE_FINISH ||
      combat.state === StageCombat.STATE_PHASE || combat.state === StageCombat.STATE_ASSAULT ||
      combat.state === StageCombat.STATE_GROGGY;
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
        var wk = clamp01(warnT / combat.gimmickWarnSec());
        this._bossSwayX = cell * (Math.sin(this._time * 30) * 0.04 * (0.5 + wk) - flipTarget * 0.12 * wk);
      }
      this._bossSwayX += this.swarm.shakeOffset(); // 피격 흔들림
    }

    // 측면 강습 진입 구간 (보스 숨김, 발톱 선행 표시)
    var assaultEnter = combat.state === StageCombat.STATE_ASSAULT && dirT >= combat.assaultExitSec();
    // 구조물이 사라져 있는 동안에는 예고와 은폐 표시도 숨긴다
    var structHidden = combat.state === StageCombat.STATE_ASSAULT || combat.isGuarding();
    // 흐린 보스: 구조물 뒤에서 튕겨 다닌다. 측면 강습·발톱 방어 중에는 숨겨 발톱만 보이게 한다.
    var bv = this.bossView;
    if (this.iceFx) this.iceFx.update(realDt);
    if (!combat.isRopeStopped() && !combat.isSkillCutin() && !(this.background !== null && this.background.frozen)) this._breathT += realDt;
    if (this.attackFx) this.attackFx.update(realDt);
    if (this._hpHeld && !this.attackFx.pending()) {
      this._hpHeld = false;
      this._showPlayerHp();
    }
    if (this.behindFx) this.behindFx.renderBehind(ctx); // 적을 꿰뚫고 뒤로 나간 화살
    if (battle && combat.isBoss()) {
      var iceOn = this.iceFx !== null && !structHidden;
      var paused = combat.isSkillCutin() || (this.background !== null && this.background.frozen);
      var still = paused || combat.isRopeStopped(); // 결빙·기절 중에는 보스도 멈춘다
      if (combat.isGroggy()) {
        bv.clearReact();
      } else if (!paused && bv.updateReact(realDt, cell, this._bossWindup(), this._time,
        this.attackFx && this.attackFx.kind === POF.AttackFx.BOSS ? this.attackFx.reach : 0, this.view.heroX, this.view.charTop) && this.dust) {
        this.dust.burst(bv.x, bv.y, bv._hitColor);
      }
      if (iceOn) this.iceFx.drawBack(ctx, bv.x + bv.ox, bv.y + bv.oy, bv.size(cell) * bv.zoom, 0, 1);
      if (combat.isGroggy()) {
        this._drawGroggyBoss(ctx, cell, dirT, still ? 0 : realDt);
      } else {
        // 그로기 그림은 기절·결빙 중에도 지운다. 남겨 두면 이어지는 강습과 겹쳐 보스가 둘로 보인다
        if (!paused && this._groggyFade > 0) this._groggyFade = Math.max(0, this._groggyFade - realDt / bc.phaseShiftSec);
        // 강습은 기절·결빙이 남아 있어도 진행되므로 보스도 함께 움직여 사라진다
        if (!still || (!paused && combat.state === StageCombat.STATE_ASSAULT)) {
          if (combat.state === StageCombat.STATE_ASSAULT && combat.boss.assaultStyle === 'dive') {
            // 급강하 보스는 옅어지는 대신 위로 솟구쳐 화면을 벗어난다
            if (dirT < combat.assaultExitSec()) bv.lift = (dirT / combat.assaultExitSec()) * (dirT / combat.assaultExitSec());
            else bv.hideGhost();
          } else {
            bv.lift = 0;
            bv.update(realDt, cell, combat.state !== StageCombat.STATE_ASSAULT && !combat.isGuarding());
          }
        }
        bv.drawGhost(ctx, combat.boss.stage, cell, 1 - this._groggyFade);
        if (this._groggyFade > 0) bv.drawGroggy(ctx, combat.boss.stage, bv.x, bv.y, cell, this._groggyFade, this._time);
      }
      if (iceOn) {
        this.iceFx.drawFront(ctx, combat.isGroggy() ? this.sprites.bossGroggy(combat.boss.stage) : this.sprites.bossIdle(combat.boss.stage),
          bv.x + bv.ox, bv.y + bv.oy, bv.size(cell) * bv.zoom, 0, 1, combat.isGroggy() ? 1 : this.iceFx.cfg.bossTintAlpha);
      }
    }
    this._drawShotBack(ctx, cell);
    if (battle && combat.isBoss() && !assaultEnter && !combat.isGroggy()) {
      // 발톱 방어 중에는 보스를 숨긴다 (발톱 자국만 남김)
      var sa = bc.sideAssault;
      var bodyAlpha = combat.isGuarding() ? 1 - clamp01(this._guardT / sa.guardHideSec) : 1;
      // 순간이동 중에는 공허로 빨려 들듯 작아지며 사라졌다가 새 위치에서 커지며 나타난다
      bodyAlpha *= this._teleFade;
      // 페이즈 전환: 새 궤적 모양으로 구조물이 다시 조립된다
      var build = combat.state === StageCombat.STATE_PHASE ? clamp01(dirT / bc.phaseShiftSec) : 1;
      if (bodyAlpha > 0) this._drawBossBody(ctx, cell, 0.6 + 0.4 * this._teleFade, bodyAlpha, build,
        combat.state === StageCombat.STATE_GROGGY ? clamp01(dirT / bc.groggy.scatterSec) : 0);
      if (this._teleFade < 1) this._drawTeleportRing(ctx, cell);
      bv.drawLink(ctx);
    }
    if (intro && dirT >= bc.introAlertSec) {
      // ② 어둠 속에서 확대 상태로 나타나 원래 크기로 안착
      var ap = clamp01((dirT - bc.introAlertSec) / (bc.introAppearSec - bc.introAlertSec));
      var ae = ap * (2 - ap);
      // ③ 보스가 흐려지며 물러나 튕김 비행을 시작하고, 구조물이 앞으로 나와 조립된다 (기획서 3.5)
      var bk = clamp01((dirT - bc.introAppearSec) / (bc.introSec - bc.introAppearSec));
      if (bk <= 0) {
        bv.resetFlight(grid.cx, grid.cy);
      } else {
        bv.update(realDt, cell, true);
        bv.drawGhost(ctx, combat.boss.stage, cell, bk);
      }
      if (bk < 1) bv.drawIdle(ctx, combat.boss.stage, bv.x, bv.y, cell, bc.introZoom - (bc.introZoom - 1) * ae, ap * (1 - bk));
      if (bk > 0) this._drawBossBody(ctx, cell, 1, 1, bk, 0);
    }
    if (intro && dirT >= bc.introAppearSec) this._drawRuneFrameAssemble(ctx, cell, dirT);

    if (battle) {
      // 3x3 룬 프레임
      ctx.setLineDash(DASH);
      // 구조물 매듭이 놓인 노드에는 점선 원을 겹쳐 그리지 않는다
      var structOn = combat.isBoss() && !combat.isGuarding() && combat.state !== StageCombat.STATE_ASSAULT && bv.structReady(combat.boss.stage);
      var bossNodes = structOn || combat.isGroggy() ? combat.basePattern() : null;
      var rune = this.sprites.fx('runeNode');
      var rs = cell * this.fxView.runeField;
      if (rune) ctx.globalAlpha = this.fxView.runeAlpha;
      for (var n = 1; n <= 9; n++) {
        if (bossNodes !== null && bossNodes.indexOf(n) !== -1) continue;
        if (combat.isDual() && ((combat.dualA && combat.dualA.indexOf(n) !== -1) || (combat.dualB && combat.dualB.indexOf(n) !== -1))) continue;
        if (rune) {
          ctx.drawImage(rune, grid.x[n] - rs / 2, grid.y[n] - rs / 2, rs, rs);
          continue;
        }
        ctx.beginPath();
        ctx.arc(grid.x[n], grid.y[n], cell * 0.2, 0, Math.PI * 2);
        // 밝은 안개 배경에서도 보이게 어두운 선을 먼저 깐다
        ctx.strokeStyle = 'rgba(12,12,32,0.55)';
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.85)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.setLineDash(NO_DASH);

      if (combat.isGuarding()) {
        this._guardT += realDt;
      } else if (combat.isGroggy()) {
        this._drawGroggyFront(ctx, cell, dirT);
      } else if (combat.isBoss() && combat.state !== StageCombat.STATE_ASSAULT && combat.state !== StageCombat.STATE_GROGGY) {
        this._drawBossMarkers(ctx, cell);
      }
      if (warnT >= 0 && !(combat.isBoss() && structHidden) && combat.gimmickType() !== 'conceal') this._drawGimmickWarn(ctx, cell, warnT);
    }

    // 무리 (처치 입자는 등장 대기 중에도 재생)
    this._drawSwarm(ctx, cell);

    // 마도서 은폐: 예고 중(보스) / 미리보기 중(무리)에는 가릴 줄 표시, 이후 줄을 통째로 덮는다
    if (battle && combat.concealDisplayLine() >= 0 && !(combat.isBoss() && structHidden)) {
      if (combat.isConcealed()) this._concealT += realDt;
      if (warnT >= 0) {
        this._drawConcealMark(ctx, cell, clamp01(warnT / combat.gimmickWarnSec()));
      } else if (combat.isConcealed() && this._concealT < 0) {
        this._drawConcealMark(ctx, cell, 1 + this._concealT / bc.conceal.swarmPreviewSec);
      } else if (combat.isConcealed()) {
        if (this.traceRenderer) this.traceRenderer.renderMirror(ctx); // 그은 궤적도 덮개 밑에 둔다
        this._drawConcealCover(ctx, cell, clamp01(this._concealT / bc.conceal.pageInSec));
      }
    }

    // 발톱 방어 자국 / 방어 성공 연출 (무리 위에 표시)
    if (battle && (combat.isGuarding() || assaultEnter) && !combat.isDual()) this._drawClaws(ctx, cell, combat.guardNodes, 1);
    if (battle && this._dualA && (combat.isGuarding() || assaultEnter || this._dualBurstA > 0 || this._dualBurstB > 0)) this._drawDual(ctx, cell, realDt);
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
    ctx.font = 'bold 18px GameFont, sans-serif';
    if (headerSkin) ctx.strokeText(this.stageText, stageX, headY);
    ctx.fillText(this.stageText, stageX, headY);
    ctx.textAlign = 'right';
    ctx.font = 'bold 16px GameFont, sans-serif';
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
    ctx.font = '15px GameFont, sans-serif';
    ctx.fillStyle = '#C8C8FF';
    ctx.fillText(this._timeTexts[sec], w - 18, v.headSubY);

    // 몬스터 정보: 이름(가운데) → HP 막대(숫자는 막대 안) → 밧줄 공격 타이머
    var barX = 70;
    var barW = w - 140;
    ctx.textAlign = 'center';
    ctx.font = 'bold 15px GameFont, sans-serif';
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
    this._barText(ctx, this.hpText, w / 2, barY + barH / 2, 'bold 11px GameFont, sans-serif');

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
  // 동료 백뷰(SkillFx.renderField)보다 먼저 그린다 (2026-12-13 사용자 결정). 다리는 컨트롤 존에서 흐려진다 (LegFade).
  // 이번 타격의 공격 캐릭터를 정한다. 확정 치명타 동료는 차례를 바꾸지 않고 끼어든다.
  FieldRenderer.prototype._pickAttacker = function () {
    if (this._forcedWho !== HERO) {
      this._strikeWho = this._forcedWho;
      this._forcedWho = HERO;
      return;
    }
    var list = this.partners;
    var n = list ? list.length : 0;
    this._strikeWho = this._nextWho;
    var next = this._nextWho + 1;
    while (next < n && !list[next]) next++;
    this._nextWho = next < n ? next : HERO;
  };

  // 직접 돌진하지 않고 그림자를 날리는 동료인지
  FieldRenderer.prototype._isRanged = function (who) {
    return who !== HERO && this.shadeCfg !== null && !!this.partners[who] && this.partners[who].ranged === true;
  };

  // 그림자 대신 투사체를 날리는 동료면 그 값, 아니면 null
  FieldRenderer.prototype._shotOf = function (who) {
    var pd = who === HERO || !this.shotCfg ? null : this.partners[who];
    return (pd && this.shotCfg[pd.shot]) || null;
  };

  // who가 돌진 중이라 제자리를 비웠는지 (원거리 동료는 비우지 않는다)
  FieldRenderer.prototype.isAway = function (who) {
    return !this._isRanged(who) && this._strikeWho === who && this._strikeT >= 0 && this._strikeT < this.strikeSec;
  };

  // 제자리 그림의 투명도: 돌진 중에는 옅은 잔상, 복귀할 때는 점멸, 평소 1
  FieldRenderer.prototype.homeAlpha = function (who) {
    if (this._strikeWho !== who || this._strikeT < 0 || this._isRanged(who)) return 1;
    if (this._strikeT < this.strikeSec) return 0.12;
    return ((this._strikeT * 40) | 0) % 2 === 0 ? 1 : 0.35;
  };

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
    var heroAlpha = this.homeAlpha(HERO);

    var heroImg = this.sprites ? this.sprites.hero() : null;
    var parts = heroImg && this.wingFlap ? this.sprites.partnerWings('hero') : null;
    var bob = parts ? this.wingFlap.bob(this._time, v.heroHeight, this.wingFlap.cfg.hero) : Math.sin(this._time * 2) * 4; // 날갯짓하면 날개와 박자를 맞춘다
    this._heroImg = heroImg;
    this._heroX = v.heroX;
    if (heroImg) {
      this._heroH = v.heroHeight;
      this._heroW = this._heroH * heroImg.naturalWidth / heroImg.naturalHeight;
      this._heroY = v.charTop + this._heroH / 2 + bob;
      if (parts) this._heroImg = this.wingFlap.compose(0, parts, this.wingFlap.cfg.hero, this._time, this._heroH * ctx.canvas.height / v.height, false);
    } else {
      this._heroY = this.topH + this.midH * 0.55 + bob;
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, this.legFade ? this.legFade.bottom : botTop);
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
    var v = this.view;
    var cell = this._cell;
    var barX = 70;
    var barW = w - 140;
    var striking = this._strikeT >= 0 && this._strikeT < this.strikeSec;
    this._bakeShades();
    ctx.textAlign = 'center';

    if (this.dust) {
      this.dust.update(realDt);
      if (striking) this._spreadDust();
      this.dust.draw(ctx);
    }
    this._drawGimmickDash(ctx, cell);
    this._drawShotFront(ctx);
    if (striking) this._drawStrike(ctx, cell);
    if (!this.standby) this.hitFx.drawNumbers(ctx);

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
    this._barText(ctx, this.playerHpText, w / 2, hpY + hpH / 2, 'bold 13px GameFont, sans-serif');
    ctx.textAlign = 'center';

    // 결과 텍스트
    if (this.resultText.length > 0 && this._clearT >= 0) {
      this._clearT += realDt;
      this._drawClearText(ctx, w);
    } else if (this.resultText.length > 0) {
      var midY = (this.view.fieldTop + this.view.fieldBottom) / 2;
      ctx.font = 'bold 48px GameFont, sans-serif';
      ctx.fillStyle = '#FFE600';
      ctx.shadowColor = '#FFE600';
      ctx.shadowBlur = 20;
      ctx.fillText(this.resultText, w / 2, midY);
      ctx.shadowBlur = 0;
      if (this.resultSubText.length > 0) {
        ctx.font = 'bold 20px GameFont, sans-serif';
        ctx.fillText(this.resultSubText, w / 2, midY + 44);
      }
    }

    // 정타/피격 플래시
    if (this.flashTimer > 0) {
      ctx.globalAlpha = 0.35 * (this.flashTimer / this.flashDuration);
      ctx.fillStyle = this._flashFill(ctx, this.flashColor);
      ctx.fillRect(0, 0, w, this.topH + this.midH);
      ctx.globalAlpha = 1;
    }
  };

  // 클리어 글자: 크게 날아와 도장처럼 찍히고, 찍히는 순간 붉은 고리가 퍼진다
  FieldRenderer.prototype._drawClearText = function (ctx, w) {
    var STAMP = 0.22;
    var t = this._clearT;
    var x = w / 2;
    var y = (this.view.fieldTop + this.view.fieldBottom) / 2;
    var p = clamp01(t / STAMP);
    var after = t - STAMP;
    var scale = p < 1 ? 3 - 2 * p * p : 1 + 0.12 * Math.exp(-after * 9) * Math.cos(after * 28);
    ctx.globalAlpha = 0.5 * p;
    ctx.fillStyle = '#12020A';
    ctx.fillRect(0, y - 96, w, 200);
    if (after > 0 && after < 0.5) {
      var r = after / 0.5;
      ctx.globalAlpha = 1 - r;
      ctx.strokeStyle = '#FF3A3A';
      ctx.lineWidth = 14 * (1 - r) + 2;
      ctx.beginPath();
      ctx.arc(x, y, 80 + 300 * r * (2 - r), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.globalAlpha = p;
    ctx.font = '900 124px GameFont, sans-serif';
    ctx.lineJoin = 'round';
    ctx.shadowColor = '#FF2020';
    ctx.shadowBlur = 30;
    ctx.strokeStyle = '#FFF3D6';
    ctx.lineWidth = 14;
    ctx.strokeText(this.resultText, 0, 0);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#F01E28';
    ctx.fillText(this.resultText, 0, 0);
    ctx.restore();
    if (after > 0) {
      ctx.globalAlpha = clamp01(after / 0.2);
      ctx.font = 'bold 24px GameFont, sans-serif';
      ctx.fillStyle = '#FFE9B0';
      ctx.fillText(this.resultSubText, x, y + 82);
    }
    ctx.globalAlpha = 1;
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
    } else if (!this.sprites || !this.sprites.loading()) {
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

  // 원거리 동료의 그림자를 미리 굽는다: 뒷모습 윤곽을 상징색 한 가지로 채운다 (2026-12-30 사용자 결정). 편성이 바뀔 때만 다시 만든다
  FieldRenderer.prototype._bakeShades = function () {
    var list = this.partners;
    if (!list || !this.sprites || typeof document === 'undefined') return;
    for (var s = 0; s < list.length; s++) {
      if (!this._isRanged(s) || this._shotOf(s)) continue;
      var img = this.sprites.partnerBack(list[s].id, this.view.partnerBackFacing[s]);
      if (!img || this._shadeSrc[s] === img) continue;
      this._shadeSrc[s] = img;
      this._shade[s] = this._bakeShade(img, list[s].color);
    }
  };

  FieldRenderer.prototype._bakeShade = function (img, color) {
    var cfg = this.shadeCfg;
    var h = cfg.px;
    var w = Math.round(h * img.naturalWidth / img.naturalHeight);
    var pad = cfg.glow * 2; // 빛이 잘리지 않게 두르는 여백
    var body = document.createElement('canvas');
    body.width = w;
    body.height = h;
    var g = body.getContext('2d');
    g.imageSmoothingQuality = 'high';
    for (var i = 0; i < 4; i++) g.drawImage(img, 0, 0, w, h); // 반투명한 날개도 농담 없이 꽉 채운다
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = color;
    g.fillRect(0, 0, w, h);
    var out = document.createElement('canvas');
    out.width = w + pad * 2;
    out.height = h + pad * 2;
    g = out.getContext('2d');
    g.shadowColor = color;
    g.shadowBlur = cfg.glow;
    g.drawImage(body, pad, pad);
    return out;
  };

  // 돌진 중인 캐릭터 그리기 (중심 좌표, 크기 배율, 투명도). 동료 이미지가 없으면 상징색 원.
  FieldRenderer.prototype._drawAttackerAt = function (ctx, cx, cy, scale, alpha) {
    var who = this._strikeWho;
    if (who === HERO) {
      this._drawHeroAt(ctx, cx, cy, scale, alpha);
      return;
    }
    var pd = this.partners[who];
    var img = this.sprites ? this.sprites.partnerBack(pd.id, this.view.partnerBackFacing[who]) : null;
    ctx.globalAlpha = alpha;
    if (this._isRanged(who) && this._shade[who]) {
      var shade = this._shade[who];
      var sh = POF.PartnerPose.height(this.view, pd, who) * scale * shade.height / this.shadeCfg.px;
      var sw = sh * shade.width / shade.height;
      ctx.shadowBlur = 0; // 빛은 구운 그림에 들어 있다
      ctx.globalAlpha = alpha * this.shadeCfg.alpha;
      ctx.drawImage(shade, cx - sw / 2, cy - sh / 2, sw, sh);
    } else if (img) {
      var hh = POF.PartnerPose.height(this.view, pd, who) * scale;
      var hw = hh * img.naturalWidth / img.naturalHeight;
      ctx.drawImage(img, cx - hw / 2, cy - hh / 2, hw, hh);
    } else {
      ctx.fillStyle = pd.color;
      ctx.beginPath();
      ctx.arc(cx, cy, 26 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };

  // 날아가는 투사체의 단색 잔상 (록사나의 화살). (x, y): 화살촉 끝, ang: 날아가는 방향
  FieldRenderer.prototype._drawShot = function (ctx, shot, color, x, y, ang, len, alpha) {
    var shade = this.sprites ? this.sprites.fxShade(shot.fx, color, shot.glow) : null;
    if (!shade) return;
    ctx.save();
    ctx.shadowBlur = 0;
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(ang);
    this.sprites.drawFxShade(ctx, shade, 0, len, shot.thin);
    ctx.restore();
  };

  // 돌진 중 지나간 구간에 가루를 뿌리고, 노드에 닿는 순간 한 번 튀긴다
  FieldRenderer.prototype._spreadDust = function () {
    var node = this._strikeNode;
    var who = this._strikeWho;
    var pd = who === HERO ? null : this.partners[who];
    if (node < 1 || node > 9 || (who !== HERO && !pd)) return;
    var p = this.hitFx.strikeProgress(this._strikeT, this.strikeSec, this.strikeDashRatio, this._strikeCrit);
    var d = clamp01(p / this.strikeDashRatio);
    if (d >= 1 && !this._dustOn) return;
    var color = pd ? pd.color : STRIKE_COLOR;
    var sx = pd ? this.view.partnerBackX[who] : this._heroX;
    var sy = pd ? POF.PartnerPose.centerY(this.view, pd, who) : this._heroY;
    if (!this._dustOn) {
      this._dustOn = true;
      this._dustX = sx;
      this._dustY = sy;
    }
    d = d * (2 - d); // 본체와 같은 ease-out
    var x = sx + (this.grid.x[node] - sx) * d;
    var y = sy + (this.grid.y[node] - sy) * d;
    this.dust.trail(this._dustX, this._dustY, x, y, color);
    this._dustX = x;
    this._dustY = y;
    if (d >= 1) {
      this._dustOn = false;
      this.dust.burst(x, y, color);
    }
  };

  FieldRenderer.prototype._drawStrike = function (ctx, cell) {
    var node = this._strikeNode;
    if (node < 1 || node > 9) return;
    var p = this.hitFx.strikeProgress(this._strikeT, this.strikeSec, this.strikeDashRatio, this._strikeCrit);
    var tx = this.grid.x[node];
    var ty = this.grid.y[node];
    var who = this._strikeWho;
    var pd = who === HERO ? null : this.partners[who];
    if (who !== HERO && !pd) return;
    var color = pd ? pd.color : STRIKE_COLOR; // 동료는 상징색
    var sx = pd ? this.view.partnerBackX[who] : this._heroX;
    var sy = pd ? POF.PartnerPose.centerY(this.view, pd, who) : this._heroY;
    var DASH_PART = this.strikeDashRatio;
    var SMALL = this._isRanged(who) ? this.shadeCfg.small : 0.45; // 도착 시 캐릭터 크기 배율
    var shot = this._shotOf(who);
    var ang = shot ? Math.atan2(ty - sy, tx - sx) : 0;

    ctx.lineCap = 'round';
    ctx.shadowColor = color;
    ctx.shadowBlur = 22;

    if (p < DASH_PART) {
      var d = p / DASH_PART;
      d = d * (2 - d); // ease-out
      var hx = sx + (tx - sx) * d;
      var hy = sy + (ty - sy) * d;
      var tail = d - 0.35 < 0 ? 0 : d - 0.35;
      ctx.strokeStyle = color;
      ctx.lineWidth = (this.dust ? this.dust.cfg.lineWidth : 10) * (shot ? shot.trail : 1);
      var len = shot ? shot.len + (shot.lenHit - shot.len) * d : 0;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.moveTo(sx + (tx - sx) * tail, sy + (ty - sy) * tail);
      ctx.lineTo(hx - Math.cos(ang) * len * 0.8, hy - Math.sin(ang) * len * 0.8); // 화살이면 꼬리까지만
      ctx.stroke();
      ctx.shadowBlur = 0;
      if (this.dust && !shot) this.dust.drawHead(ctx, hx, hy, this.dust.cfg.headRadius * (1 - (1 - SMALL) * d), color, this.dust.cfg.headGlow);
      // 캐릭터 본체가 작아지며 날아간다
      if (shot) this._drawShot(ctx, shot, color, hx, hy, ang, len, clamp01(d / shot.fadeIn));
      else this._drawAttackerAt(ctx, hx, hy, 1 - (1 - SMALL) * d, this._isRanged(who) ? clamp01(d / this.shadeCfg.fadeIn) : 1);
    } else {
      var e = (p - DASH_PART) / (1 - DASH_PART);
      var fade = 1 - e;
      // 시작 노드를 베고 지나간 자리에서 잠시 머무는 캐릭터
      if (shot) {
        // 화살은 꽂힌 채 조금 더 파고들며 사라진다
        var deep = cell * shot.stick * (1 - (1 - e) * (1 - e));
        this._drawShot(ctx, shot, color, tx + Math.cos(ang) * deep, ty + Math.sin(ang) * deep, ang, shot.lenHit, 1 - e * e);
      } else this._drawAttackerAt(ctx, tx + cell * 0.45 * e, ty - cell * 0.35 * e, SMALL, this._isRanged(who) ? 1 - e : 1 - e * 0.6); // 그림자는 완전히 흩어진다
      ctx.shadowColor = color;
      ctx.shadowBlur = 22;
      // 폭발 링
      ctx.globalAlpha = fade;
      ctx.strokeStyle = color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(tx, ty, cell * (0.2 + 0.55 * e), 0, Math.PI * 2);
      ctx.stroke();
      // 검기 호 (화살은 베지 않으므로 그리지 않는다)
      if (!shot) {
        var a0 = -Math.PI * 0.85;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 7 * fade + 2;
        ctx.beginPath();
        ctx.arc(tx, ty, cell * 0.45, a0, a0 + Math.PI * 1.3 * (0.4 + 0.6 * e));
        ctx.stroke();
      }
      // 별가루
      ctx.fillStyle = color;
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

  // 보스 궤적 구조물. 파일이 없으면 [임시] 반투명 무지개 궤적 선.
  // scale: 3x3 프레임 중심 기준 확대 배율, alpha: 투명도, build: 조립 진행도, burst: 흩어지는 진행도 (평소 1 / 1 / 1 / 0)
  // 예고 중이거나 맞았을 때 _bossSwayX만큼 흔든다.
  FieldRenderer.prototype._drawBossBody = function (ctx, cell, scale, alpha, build, burst) {
    var combat = this.combat;
    var grid = this.grid;
    // 이미 변환된 노드로 그리므로 반전 시 가로 배율의 크기만 써서 뒤집히는 느낌만 준다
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
    if (this.bossView.structReady(combat.boss.stage)) {
      this.bossView.drawStruct(ctx, grid, pattern, combat.boss.stage, cell, build, burst, alpha, combat.phaseIndex, this._time);
      if (scaled) ctx.restore();
      return;
    }
    var color = this._hues[((this._time * 12) | 0) % HUE_STEPS];
    ctx.globalAlpha = 0.45 * alpha * build * (1 - burst);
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

  // 그로기 보스: 흐린 보스가 새 위치로 옮겨 오며 선명해진다. 맞으면 흔들린다.
  FieldRenderer.prototype._drawGroggyBoss = function (ctx, cell, dirT, dt) {
    var combat = this.combat;
    var bv = this.bossView;
    var gc = this.bossCfg.groggy;
    var p = dirT >= 0 ? clamp01((dirT - gc.scatterSec) / gc.appearSec) : 1;
    var e = p * (2 - p);
    var x = this.grid.cx + combat.groggyOffsetCol() * cell;
    var y = this.grid.cy + combat.groggyOffsetRow() * cell;
    this._groggyT += dt;
    bv.x = this._groggyFromX + (x - this._groggyFromX) * e;
    bv.y = this._groggyFromY + (y - this._groggyFromY) * e;
    if (p < 1) bv.drawGhost(ctx, combat.boss.stage, cell, 1 - p);
    var shake = combat.strikeTimer > 0 && !this._impactWait ? Math.sin(this._time * 70) * cell * 0.05 : this.swarm.shakeOffset();
    bv.drawGroggy(ctx, combat.boss.stage, bv.x + shake, bv.y, cell, p, this._time, this._whiteAlpha());
  };

  // 그로기 약점 표시 + GROGGY! 글자
  FieldRenderer.prototype._drawGroggyFront = function (ctx, cell, dirT) {
    var gc = this.bossCfg.groggy;
    var p = dirT >= 0 ? clamp01((dirT - gc.scatterSec) / gc.appearSec) : 1;
    this.bossView.drawWeakPoints(ctx, this.grid, this.combat.basePattern(), cell, p, this._time);
    var t = this._groggyT / this.bossCfg.view.groggy.textSec;
    if (t >= 1) return;
    var v = this.view;
    var pop = t < 0.15 ? 1.5 - t / 0.3 : 1;
    ctx.globalAlpha = t > 0.7 ? (1 - t) / 0.3 : 1;
    ctx.save();
    ctx.translate(v.width / 2, v.fieldTop + 34);
    ctx.scale(pop, pop);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 40px GameFont, sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#2A0A48';
    ctx.strokeText('GROGGY!', 0, 0);
    ctx.fillStyle = '#FFE600';
    ctx.fillText('GROGGY!', 0, 0);
    ctx.restore();
    ctx.globalAlpha = 1;
  };

  // 쌍두 공격: 사슬 궤적과 뱀 궤적이 겹쳐 조립된다. 막은 쪽은 흩어지며 사라진다.
  FieldRenderer.prototype._drawDual = function (ctx, cell, realDt) {
    var combat = this.combat;
    var bv = this.bossView;
    var no = combat.boss.stage;
    var step = realDt / this.bossCfg.dualAssault.burstSec;
    var on = combat.isDual();
    var build = on ? clamp01(this._guardT / 0.35) : 1;
    if (this._dualBurstA > 0 || (on && !combat.dualA)) this._dualBurstA = Math.min(1, this._dualBurstA + step);
    if (this._dualBurstB > 0 || (on && !combat.dualB)) this._dualBurstB = Math.min(1, this._dualBurstB + step);
    if (on ? this._dualBurstA < 1 : this._dualBurstA > 0 && this._dualBurstA < 1) {
      bv.drawDual(ctx, this.grid, this._dualA, no, false, cell, build, this._dualBurstA, this._time);
    }
    if (on ? this._dualBurstB < 1 : this._dualBurstB > 0 && this._dualBurstB < 1) {
      bv.drawDual(ctx, this.grid, this._dualB, no, true, cell, build, this._dualBurstB, this._time);
    }
    if (!on && (this._dualBurstA === 0 || this._dualBurstA === 1) && (this._dualBurstB === 0 || this._dualBurstB === 1)) {
      this._dualA = this._dualB = null;
      this._dualBurstA = this._dualBurstB = 0;
    }
  };

  // 발톱 방어: 방어 대각선을 따라 세 줄 할퀸 자국이 빠르게 그어진 뒤 맥동한다 (Canvas 효과)
  // nodes: 방어 대각선, alpha: 투명도 (달려든 뒤 사라질 때 1 -> 0)
  FieldRenderer.prototype._drawClaws = function (ctx, cell, nodes, alpha) {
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
    var dive = this.combat.isBoss() && this.combat.boss.assaultStyle === 'dive';
    var draw = clamp01(this._guardT / (dive ? this.bossCfg.sideAssault.diveSec : 0.15)); // 그어지는 진행도
    if (this.combat.isBoss() && this.combat.boss.assaultStyle === 'rift') {
      this._drawRift(ctx, cell, x0, y0, x1, y1, draw, alpha);
      return;
    }
    var pulse = 0.75 + 0.25 * Math.sin(this._time * 14);
    var ext = 0.25;                                   // 양 끝 노드 바깥으로 연장
    var claw = this.sprites.fx('claw');
    if (claw) this._drawSlash(ctx, claw, x0, y0, x1, y1, len * this.fxView.clawLength, this.fxView.clawSquash, this.fxView.clawTilt, draw, (0.75 + 0.25 * pulse) * alpha);
    ctx.lineCap = 'round';
    ctx.strokeStyle = CLAW_COLOR;
    ctx.shadowColor = CLAW_COLOR;
    ctx.shadowBlur = 20;
    for (var k = claw ? 2 : -1; k <= 1; k++) { // 그림이 있으면 선은 그리지 않는다
      var off = k * cell * 0.2;
      var shrink = k === 0 ? 0 : 0.12;                // 바깥 두 줄은 조금 짧게
      var a = -ext + shrink;
      var b = a + (1 + 2 * ext - 2 * shrink) * draw;
      ctx.globalAlpha = (k === 0 ? 1 : 0.8) * pulse * alpha;
      ctx.lineWidth = k === 0 ? 7 : 5;
      ctx.beginPath();
      ctx.moveTo(x0 + dx * a + nx * off, y0 + dy * a + ny * off);
      ctx.lineTo(x0 + dx * b + nx * off, y0 + dy * b + ny * off);
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
    // 급강하하는 보스: 화면 위에서 대각선을 따라 내리꽂히며 발톱 자국을 앞서간다
    if (dive && draw < 1) {
      var dp = -0.9 + 2.3 * draw;
      this.bossView.drawIdle(ctx, this.combat.boss.stage, x0 + dx * dp, y0 + dy * dp, cell, 1.15, draw > 0.7 ? (1 - draw) / 0.3 : 1);
    }
  };

  // 가로로 그려진 자국 그림을 방어 대각선에 맞춰 돌려 그린다. draw: 시작 노드 쪽부터 드러난 정도 (0~1)
  FieldRenderer.prototype._drawSlash = function (ctx, img, x0, y0, x1, y1, length, squash, tilt, draw, alpha) {
    if (draw <= 0) return;
    var h = length * img.height / img.width;
    ctx.save();
    ctx.translate((x0 + x1) / 2, (y0 + y1) / 2);
    ctx.rotate(Math.atan2(y1 - y0, x1 - x0));
    ctx.scale(1, squash);
    ctx.rotate(tilt);
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, 0, 0, img.width * draw, img.height, -length / 2, -h / 2, length * draw, h);
    ctx.restore();
  };

  // 공허 균열 (오버로드): 대각선으로 공간이 찢어지며 안쪽의 어두운 공허가 드러나고, 가장자리에서 조각이 떠오른다
  FieldRenderer.prototype._drawRift = function (ctx, cell, x0, y0, x1, y1, draw, alpha) {
    var STEPS = 10;
    var dx = x1 - x0;
    var dy = y1 - y0;
    var len = Math.sqrt(dx * dx + dy * dy);
    var nx = -dy / len;
    var ny = dx / len;
    var i, k, t, w;
    var img = this.sprites.fx('rift');
    if (img) {
      // 틈이 벌어지듯 두께가 늘어난 뒤 살짝 숨 쉰다
      this._drawSlash(ctx, img, x0, y0, x1, y1, len * this.fxView.riftLength,
        this.fxView.riftSquash * draw * (1 + 0.07 * Math.sin(this._time * 9)), 0, 1, draw * alpha);
      this._drawRiftSparks(ctx, cell, x0, y0, dx, dy, nx, ny, draw * alpha);
      return;
    }
    ctx.beginPath();
    for (k = 0; k < 2; k++) {
      for (i = 0; i <= STEPS; i++) {
        var s = k === 0 ? i : STEPS - i;
        t = s / STEPS;
        // 가운데가 넓고 양 끝이 뾰족한 톱니 모양. 살짝 숨 쉬듯 벌어진다
        w = Math.sin(Math.PI * t) * cell * (0.24 + 0.03 * Math.sin(this._time * 9)) * (s % 2 === 0 ? 1 : 0.62) * (k === 0 ? 1 : -1) * draw;
        t = -0.22 + 1.44 * t;
        var px = x0 + dx * t + nx * w;
        var py = y0 + dy * t + ny * w;
        if (k === 0 && i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
    }
    ctx.closePath();
    ctx.globalAlpha = draw * alpha;
    ctx.fillStyle = '#0D0420';
    ctx.fill();
    ctx.lineJoin = 'round';
    ctx.strokeStyle = VOID_COLOR;
    ctx.shadowColor = VOID_COLOR;
    ctx.shadowBlur = 24;
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#F0DCFF';
    ctx.lineWidth = 2;
    ctx.stroke();
    this._drawRiftSparks(ctx, cell, x0, y0, dx, dy, nx, ny, draw * alpha);
  };

  // 균열 가장자리에서 떠오르는 조각
  FieldRenderer.prototype._drawRiftSparks = function (ctx, cell, x0, y0, dx, dy, nx, ny, draw) {
    ctx.fillStyle = '#C79BFF';
    for (var i = 0; i < 8; i++) {
      var t = (i + 0.5) / 8;
      var rise = (this._time * 0.9 + i * 0.37) % 1;
      var side = i % 2 === 0 ? 1 : -1;
      var sx = x0 + dx * t + nx * side * cell * (0.2 + 0.4 * rise);
      var sy = y0 + dy * t + ny * side * cell * (0.2 + 0.4 * rise);
      var r = cell * 0.05 * (1 - rise);
      ctx.globalAlpha = draw * (1 - rise);
      ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
    }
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
    var img = this.sprites.fx('guardBlock');
    ctx.globalAlpha = 1 - p;
    if (img) {
      // 방패가 커지며 나타났다가 옅어진다
      var bs = cell * (0.9 + 1.1 * p * (2 - p));
      ctx.globalAlpha = 1 - p * p;
      ctx.drawImage(img, x - bs / 2, y - bs / 2, bs, bs);
    }
    ctx.strokeStyle = BLOCK_COLOR;
    ctx.shadowColor = BLOCK_COLOR;
    ctx.shadowBlur = 22;
    if (!img) {
      ctx.lineWidth = 6 * (1 - p) + 2;
      ctx.beginPath();
      ctx.arc(x, y, cell * (0.3 + 0.9 * p), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 34px GameFont, sans-serif';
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

  // 가릴 줄에 맞춰 가로 그림(페이지·안개)을 그린다. 세로줄이면 90° 돌린다. k: 긴 쪽으로 펼쳐진 정도 (0~1)
  FieldRenderer.prototype._drawLineImage = function (ctx, img, cell, k, alpha) {
    var pad = cell * (this.combat.isBoss() ? this.fxView.coverPad : this.fxView.mistPad);
    var tall = this._lineH > this._lineW;
    var len = (tall ? this._lineH : this._lineW) + pad * 2;
    var thick = (tall ? this._lineW : this._lineH) + pad * 2;
    ctx.save();
    ctx.translate(this._lineX + this._lineW / 2, this._lineY + this._lineH / 2);
    if (tall) ctx.rotate(Math.PI / 2);
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, -len * k / 2, -thick / 2, len * k, thick);
    ctx.restore();
  };

  // 가릴 줄 표시 (보스 은폐 예고 / 무리 미리보기). k: 진행도 0~1, 끝으로 갈수록 빠르게 깜빡인다.
  FieldRenderer.prototype._drawConcealMark = function (ctx, cell, k) {
    this._concealRect(this.combat.concealDisplayLine());
    var blink = ((this._time * (6 + 12 * k)) | 0) % 2 === 0;
    var img = this.sprites.fx(this.combat.isBoss() ? 'page' : 'mist');
    if (img) {
      // 덮일 그림이 비쳐 보이며 깜빡인다 (아래 궤적은 계속 보인다)
      this._drawLineImage(ctx, img, cell, 1, this.fxView.markAlpha * (blink ? 1 : 0.55));
      return;
    }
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
    var img = this.sprites.fx(boss ? 'page' : 'mist');
    if (img) {
      if (k > 0) this._drawLineImage(ctx, img, cell, k, 1);
      return;
    }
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
    var img = this.sprites.fx('portal');
    if (img) {
      var ps = cell * (0.6 + 2.4 * f);
      ctx.save();
      ctx.translate(grid.cx, grid.cy);
      ctx.rotate(this._time * 5);
      ctx.globalAlpha = 1 - f;
      ctx.drawImage(img, -ps / 2, -ps / 2, ps, ps);
      ctx.restore();
      return;
    }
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
    var k = clamp01(t / this.combat.gimmickWarnSec());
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
    // 예고 중에도 입력을 받는 보스(오버로드)는 궤적이 비쳐 보이게 덮는다
    ctx.globalAlpha = (this.combat.isWarnLocked() ? 0.93 : 0.5) * cover;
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

    var turn = this.sprites.fx('turn');
    if (turn) {
      this._drawWarnImages(ctx, turn, cx, cy, base, k, cover);
      return;
    }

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

  // 예고 그림: 순환 화살표 바퀴가 돈다. 오버로드는 펼친 마도서 한가운데에서 작은 바퀴가 돈다
  FieldRenderer.prototype._drawWarnImages = function (ctx, turn, cx, cy, angle, k, cover) {
    var fv = this.fxView;
    var book = this.combat.isBoss() && this.combat.boss.openWarn ? this.sprites.fx('grimoire') : null;
    var pop = (0.7 + 0.3 * cover) * (1 + 0.05 * Math.sin(this._time * (10 + 14 * k)));
    var size = (book ? fv.grimoireTurn : fv.turnSize) * pop;
    ctx.globalAlpha = cover;
    if (book) {
      var bw = fv.grimoireWidth * (0.7 + 0.3 * cover);
      var bh = bw * book.height / book.width;
      ctx.drawImage(book, cx - bw / 2, cy - bh / 2, bw, bh);
    }
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.drawImage(turn, -size / 2, -size / 2, size, size);
    ctx.restore();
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
    ctx.fillRect(-this.bossCfg.introShakePx, 0, w + this.bossCfg.introShakePx * 2, this.topH); // 진동 중 가장자리가 비치지 않게

    var bandA = t < bc.introAlertSec ? clamp01(t / 0.15)
      : 1 - clamp01((t - bc.introAlertSec) / (bc.introAppearSec - bc.introAlertSec));
    if (bandA <= 0) {
      ctx.globalAlpha = 1;
      return;
    }
    if (this.sprites.fx('warnBand')) {
      this._drawWarnBands(ctx, t, bandA);
      this._drawWarnEye(ctx, t);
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

  // 경보 ①: 룬 사슬 띠. 위 띠는 왼쪽, 아래 띠는 오른쪽에서 밀려 들어와 같은 방향으로 계속 흐른다
  FieldRenderer.prototype._drawWarnBands = function (ctx, t, alpha) {
    var v = this.view;
    var wc = this.bossCfg.warn;
    var img = this.sprites.fx('warnBand');
    var pad = this.bossCfg.introShakePx;
    var bh = wc.bandH;
    var tw = bh * img.width / img.height;
    var pin = clamp01(t / wc.bandInSec);
    var out = (1 - pin) * (1 - pin) * (v.width + tw);
    var scroll = (t * wc.bandSpeed) % tw;
    ctx.globalAlpha = alpha;
    for (var x = scroll - tw - pad - out; x < v.width + pad - out; x += tw) {
      ctx.drawImage(img, x, v.fieldTop - bh / 2, tw + 0.5, bh);
    }
    for (var x2 = -scroll - pad + out; x2 < v.width + pad; x2 += tw) {
      ctx.drawImage(img, x2, v.fieldBottom - bh / 2, tw + 0.5, bh);
    }
  };

  // 경보 ①: 가시 고리가 커지며 돌고 그 안에서 눈이 떠진다. ② 시작에 번쩍이고 커지며 흩어진다
  FieldRenderer.prototype._drawWarnEye = function (ctx, t) {
    var ring = this.sprites.fx('warnRing');
    var eye = this.sprites.fx('warnEye');
    if (!ring || !eye) return;
    var v = this.view;
    var bc = this.bossCfg;
    var wc = bc.warn;
    var burst = clamp01((t - bc.introAlertSec) / wc.burstSec);
    if (burst >= 1) return;
    var pin = clamp01(t / wc.ringInSec);
    var back = 1 - pin;
    var size = Math.min(v.width, v.fieldBottom - v.fieldTop) * wc.ringSize;
    var k = (1 - back * back * back * 0.5) * (1 + (wc.burstScale - 1) * burst * burst);
    var a = pin * (1 - burst);
    var d = size * k;
    ctx.save();
    // 흩어질 때는 보스가 나타나는 자리로 옮겨 간다
    var go = burst * (2 - burst);
    var midX = v.width / 2;
    var midY = (v.fieldTop + v.fieldBottom) / 2 - wc.eyeUp;
    ctx.translate(midX + (this.grid.cx - midX) * go, midY + (this.grid.cy - midY) * go);
    ctx.save();
    ctx.rotate(t * wc.ringSpin);
    var glow = this.sprites.fxShade('warnRing', WARN_GLOW, 26);
    if (glow) {
      var gw = d * glow.canvas.width / glow.w;
      ctx.globalAlpha = a * wc.ringGlow * (0.65 + 0.35 * Math.sin(t * 9));
      ctx.drawImage(glow.canvas, -gw / 2, -gw / 2, gw, gw);
    }
    ctx.globalAlpha = a;
    ctx.drawImage(ring, -d / 2, -d / 2, d, d);
    ctx.restore();
    var open = clamp01((t - wc.eyeAt) / wc.eyeOpenSec);
    if (open > 0) {
      open = open * (2 - open);
      var ew = d * wc.eyeSize;
      var eh = ew * eye.height / eye.width * open;
      ctx.globalAlpha = a;
      ctx.drawImage(eye, -ew / 2, -eh / 2, ew, eh);
      var flash = clamp01((t - (bc.introAlertSec - wc.flashSec)) / wc.flashSec);
      if (flash > 0) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = flash * (1 - burst);
        ctx.drawImage(eye, -ew / 2, -eh / 2, ew, eh);
      }
    }
    ctx.restore();
  };

  // WARNING 글자는 한 번만 그려 두고 다시 쓴다
  FieldRenderer.prototype._warnText = function () {
    if (this._warnTextCv) return this._warnTextCv;
    var cv = document.createElement('canvas');
    cv.width = 640;
    cv.height = 160;
    var c = cv.getContext('2d');
    c.font = 'bold 104px GameFont, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    c.shadowColor = '#FF2A2A';
    c.shadowBlur = 22;
    c.lineWidth = 16;
    c.strokeStyle = '#2A0508';
    c.strokeText('WARNING', 320, 82, 590);
    c.shadowBlur = 0;
    var g = c.createLinearGradient(0, 36, 0, 126);
    g.addColorStop(0, '#FFE9B8');
    g.addColorStop(0.45, '#FF9A4A');
    g.addColorStop(1, '#D3182C');
    c.fillStyle = g;
    c.fillText('WARNING', 320, 82, 590);
    this._warnTextCv = cv;
    return cv;
  };

  // 경보 ①: 받침이 펼쳐지고 WARNING이 도장처럼 찍힌 뒤 은은하게 깜빡인다. ② 시작에 빠르게 사라진다
  FieldRenderer.prototype._drawWarnPlate = function (ctx, plate, t) {
    var v = this.view;
    var bc = this.bossCfg;
    var wc = bc.warn;
    var out = clamp01((t - bc.introAlertSec) / (wc.burstSec * 0.5));
    var pin = clamp01((t - wc.plateAt) / 0.14);
    if (pin <= 0 || out >= 1) return;
    var cy = (v.fieldTop + v.fieldBottom) / 2 + wc.plateY;
    var pw = Math.min(wc.plateW, v.width * 0.9);
    var ph = pw * plate.height / plate.width;
    var open = pin * (2 - pin);
    ctx.globalAlpha = 1 - out;
    ctx.drawImage(plate, v.width / 2 - pw * open / 2, cy - ph / 2, pw * open, ph);
    var hit = clamp01((t - wc.textAt) / wc.textInSec);
    if (hit > 0) {
      var img = this._warnText();
      var s = 1 + 0.9 * (1 - hit) * (1 - hit);
      var tw = pw * 0.72 * s;
      var th = tw * img.height / img.width;
      ctx.globalAlpha = hit * (1 - out) * (hit < 1 ? 1 : 0.86 + 0.14 * Math.cos((t - wc.textAt) * 18));
      ctx.drawImage(img, v.width / 2 - tw / 2, cy - th / 2, tw, th);
    }
    ctx.globalAlpha = 1;
  };

  // 보스 등장 ③ 준비: 3x3 룬 프레임이 노드 순서대로 조립된다
  FieldRenderer.prototype._drawRuneFrameAssemble = function (ctx, cell, t) {
    var bc = this.bossCfg;
    var grid = this.grid;
    var p = clamp01((t - bc.introAppearSec) / (bc.introSec - bc.introAppearSec));
    var rune = this.sprites.fx('runeNode');
    ctx.setLineDash(DASH);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    for (var n = 1; n <= 9; n++) {
      var k = clamp01((p - (n - 1) * 0.06) / 0.4);
      if (k <= 0) continue;
      var e = k * (2 - k);
      ctx.globalAlpha = k;
      if (rune) {
        var rs = cell * this.fxView.runeField * (0.3 + 0.7 * e);
        ctx.globalAlpha = k * this.fxView.runeAlpha;
        ctx.drawImage(rune, grid.x[n] - rs / 2, grid.y[n] - rs / 2, rs, rs);
        continue;
      }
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

    var plate = this.sprites.fx('warnPlate');
    if (plate) this._drawWarnPlate(ctx, plate, t);
    if (t < bc.introAlertSec) {
      if (!plate && ((t * 8) | 0) % 2 === 0) {
        ctx.font = 'bold 52px GameFont, sans-serif';
        ctx.fillStyle = '#FF2A2A';
        ctx.shadowColor = '#FF2A2A';
        ctx.shadowBlur = 24;
        ctx.fillText('WARNING', w / 2, midY);
        ctx.shadowBlur = 0;
      }
    }
    var cardAt = this.sprites.fx('bossCard') ? bc.warn.cardAt : bc.introAlertSec;
    if (t < cardAt) return;

    // 카드: ① 경보와 함께 introCardInSec 동안 오른쪽에서 슬라이드 인, 연출 끝 introCardOutSec 동안 왼쪽으로 퇴장
    var card = this.sprites.fx('bossCard');
    var cardW = card ? Math.min(bc.warn.cardW, w * 0.9) : 300;
    var cardH = card ? cardW * card.height / card.width : 64;
    var cx = w / 2;
    var a = 1;
    var outAt = bc.introSec - bc.introCardOutSec;
    if (t < outAt) {
      var pin = clamp01((t - cardAt) / bc.introCardInSec);
      cx = w / 2 + (1 - pin * (2 - pin)) * w;
    } else {
      var pout = clamp01((t - outAt) / bc.introCardOutSec);
      if (pout >= 1) return;
      cx = w / 2 - pout * pout * w;
      a = 1 - pout;
    }
    var cy = v.fieldBottom - cardH / 2 - (card ? bc.warn.bandH / 2 + 2 : 14);
    var x0 = cx - cardW / 2;
    if (card) {
      ctx.globalAlpha = a;
      ctx.drawImage(card, x0, cy - cardH / 2, cardW, cardH);
    } else {
      ctx.globalAlpha = a * 0.85;
      ctx.fillStyle = '#12061E';
      ctx.fillRect(x0, cy - cardH / 2, cardW, cardH);
      ctx.globalAlpha = a;
      ctx.fillStyle = BAND_COLORS[0];
      ctx.fillRect(x0, cy - cardH / 2, 6, cardH);
      ctx.fillStyle = BAND_COLORS[1];
      ctx.fillRect(x0 + cardW - 6, cy - cardH / 2, 6, cardH);
    }
    ctx.font = '14px GameFont, sans-serif';
    ctx.fillStyle = '#C8A8FF';
    ctx.fillText(this.bossTitleText, cx, cy - 14);
    ctx.font = 'bold 26px GameFont, sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(this.bossNameText, cx, cy + 12);
    ctx.globalAlpha = 1;
  };

  // 페이즈 전환 연출: 몬스터 필드 섬광 + PHASE N 표기 (페이즈 이미지는 연출 시작 시 교체됨)
  FieldRenderer.prototype._drawPhaseShift = function (ctx, t) {
    var v = this.view;
    var p = clamp01(t / this.bossCfg.phaseShiftSec);
    ctx.globalAlpha = 0.6 * (1 - p) * (1 - p);
    ctx.fillStyle = this._flashFill(ctx, '#FFFFFF');
    ctx.fillRect(0, 0, v.width, this.topH + this.midH);

    var idx = this.combat.phaseIndex;
    if (idx >= PHASE_TEXTS.length) idx = PHASE_TEXTS.length - 1;
    var pop = p < 0.2 ? 1.4 - 2 * p : 1;
    ctx.globalAlpha = p > 0.75 ? (1 - p) / 0.25 : 1;
    ctx.save();
    ctx.translate(v.width / 2, (v.fieldTop + v.fieldBottom) / 2);
    ctx.scale(pop, pop);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 44px GameFont, sans-serif';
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
      if (this.bossView.structReady(this.combat.boss.stage)) {
        // 매듭 그림을 가리지 않게 가운데는 작은 점, 둘레는 고리로 표시한다
        var ring = cell * 0.33 * pulse;
        var first = pattern[0];
        var last = pattern[len - 1];
        ctx.strokeStyle = color;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(grid.x[first], grid.y[first], ring, 0, Math.PI * 2);
        ctx.moveTo(grid.x[last] + ring, grid.y[last]);
        ctx.arc(grid.x[last], grid.y[last], ring, 0, Math.PI * 2);
        ctx.stroke();
        r = base * 0.45 * pulse;
      }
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

  // 눕힌 그림자: 몬스터 윤곽을 어둡게 칠해 번지게 하고, 머리가 앞쪽(아래)으로 가게 뒤집는다. 바닥처럼 먼 쪽(위)이 좁다
  FieldRenderer.prototype._bakeSwarmShadow = function (img) {
    var cfg = this.shadowCfg;
    var n = cfg.px;
    var pad = n * 0.08;
    var body = document.createElement('canvas');
    body.width = body.height = n;
    var g = body.getContext('2d');
    g.shadowColor = 'rgb(' + cfg.color + ')';
    g.shadowBlur = n * 0.07;
    g.shadowOffsetX = n * 2; // 그림은 화면 밖에 그리고 번진 그림자만 남긴다
    g.drawImage(img, pad - n * 2, pad, n - pad * 2, n - pad * 2);
    var out = document.createElement('canvas');
    out.width = out.height = n;
    g = out.getContext('2d');
    for (var y = 0; y < n; y++) {
      var w = n * (0.88 + 0.12 * y / n);
      g.drawImage(body, 0, n - 1 - y, n, 1, (n - w) / 2, y, w, 1);
    }
    return out;
  };

  // 바닥 그림자: 높이 뜬 몬스터일수록 작고 옅다. 하나씩 겹쳐 그려 같은 세로줄에 여럿이면 진해진다.
  // 은폐로 덮인 줄의 몬스터는 그림자도 함께 사라진다 (바닥을 보고 가려진 노드를 알 수 없게).
  FieldRenderer.prototype._drawSwarmShadows = function (ctx, cell, ox, oy, size, drop, alpha, img) {
    var cfg = this.shadowCfg;
    if (!cfg || !img) return;
    if (this._shadowSrc !== img) {
      this._shadowSrc = img;
      this._shadowImg = this._bakeSwarmShadow(img);
    }
    var swarm = this.swarm;
    var line = -1;
    var cover = 0;
    if (this.combat.isConcealed()) {
      line = this.combat.concealDisplayLine();
      cover = clamp01(this._concealT / this.bossCfg.conceal.pageInSec);
    }
    for (var i = 0; i < swarm.count; i++) {
      var y = oy + (swarm.y[i] - swarm.lift[i]) * cell + drop;
      var k = clamp01((cfg.groundY - y) / cfg.heightRange);
      var a = alpha * (cfg.alphaNear + (cfg.alphaFar - cfg.alphaNear) * k);
      if (line >= 0 && Math.round(line < 3 ? swarm.x[i] : swarm.y[i]) === line % 3) a *= 1 - cover;
      if (a <= 0) continue;
      var w = size * (cfg.widthNear + (cfg.widthFar - cfg.widthNear) * k);
      var h = w * cfg.flat;
      ctx.globalAlpha = a;
      ctx.drawImage(this._shadowImg, ox + swarm.x[i] * cell - w / 2, cfg.groundY - h / 2, w, h);
    }
    ctx.globalAlpha = 1;
  };

  // 소형 몬스터 무리. 스프라이트가 없으면 [임시] 등급 색 정령 그림.
  FieldRenderer.prototype._drawSwarm = function (ctx, cell) {
    var swarm = this.swarm;
    var grid = this.grid;
    var ox = grid.cx - cell + swarm.shakeOffset();
    var oy = grid.cy - cell;
    var i;

    var img = this.sprites && this.combat.def ? this.sprites.monster(this.combat.def.id, cell * this.view.swarmSpriteRatio * ctx.canvas.height / this.view.height * this.monsterFit) : null;
    var waiting = !img && this.sprites && this.sprites.loading(); // 이미지를 불러오는 중이면 임시 그림을 보이지 않는다
    if (swarm.visible && this.combat.def && !this.combat.isBoss() && !waiting) {
      var s = cell * this.view.swarmSpriteRatio;
      var br = this.breathCfg;
      var bs = br ? s * (1 + br.amp * Math.sin(this._breathT / br.sec * Math.PI * 2)) : s; // 숨쉬기 (무리가 함께)
      var af = this.attackFx;
      var reach = af && af.kind === POF.AttackFx.SWARM ? af.reach : 0; // 공격하는 순간 함께 작게 달려든다
      if (reach > 0) bs *= 1 + af.cfg.swarmScale * reach;
      var drop = reach > 0 ? af.cfg.swarmDrop * reach * cell : 0;
      var memberAlpha = this.combat.isGuarding() ? this.bossCfg.sideAssault.swarmGuardAlpha : 1;
      this._drawSwarmShadows(ctx, cell, ox, oy, s, drop, memberAlpha, img);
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
      var wa = img ? this._whiteAlpha() : 0;
      var white = wa > 0 ? this.sprites.white(img, 512) : null;
      // 발톱 방어 중에는 무리를 옅게 (발톱 자국이 그을 대상임을 분명히)
      ctx.globalAlpha = memberAlpha;
      for (i = 0; i < swarm.count; i++) {
        var x = ox + swarm.x[i] * cell;
        var y = oy + (swarm.y[i] - swarm.lift[i]) * cell + drop;
        if (img) {
          if (this.iceFx) {
            this.iceFx.drawBack(ctx, x, y, s, i, memberAlpha);
            ctx.globalAlpha = memberAlpha;
          }
          ctx.drawImage(img, x - bs / 2, y - bs / 2, bs, bs);
          if (white) {
            ctx.globalAlpha = memberAlpha * wa;
            ctx.drawImage(white, x - bs / 2, y - bs / 2, bs, bs);
            ctx.globalAlpha = memberAlpha;
          }
          if (this.iceFx) this.iceFx.drawFront(ctx, img, x, y, bs, i, memberAlpha, memberAlpha);
          ctx.globalAlpha = memberAlpha;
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
    var groggy = combat.isGroggy(); // 그로기 전용 밧줄: 공격이 아니라 남은 기회이므로 보라색, 임박 경고 없음
    var frozen = combat.freezeTimer > 0;                 // 결빙: 도화선이 얼어붙는다 (기획서 1.2)
    var stopped = combat.isRopeStopped();
    var warn = !groggy && !stopped && combat.ringTimer <= this.ropeWarnSec;
    var paused = stopped || combat.isWarnLocked() || combat.state === StageCombat.STATE_GROGGY; // 기믹 예고 중 밧줄 정지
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
    var ropeColor = frozen ? '#BFEFFF' : (warn ? '#FF2A2A' : (groggy ? '#C77BFF' : (combat.ropeSlow() > 1 ? '#8FD8FF' : '#E8B860')));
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
    var sparkColor = frozen ? '#9EE6FF' : (warn ? '#FF6A4A' : '#FFF3A0');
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
