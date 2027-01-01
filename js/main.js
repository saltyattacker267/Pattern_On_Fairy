// 초기화 및 모듈 연결
// 화면 흐름 (2026-12-13): 로비(MenuUI) → 스테이지 선택 → 편성 → 전투(캔버스) → 결과 → 스테이지 선택 / 한 번 더(패배 시 재시도)
// 전투 중에만 전투 갱신·키보드 입력을 켜고, 일시정지 시 멈춘 뒤 진행을 누르면 카운트다운 후 재개한다.
(function (POF) {
  'use strict';

  var B = POF.Balance;
  var V = B.view;

  var viewport = document.getElementById('viewport');
  var frame = document.getElementById('frame');
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var debugBar = document.getElementById('debugBar');
  var uiRoot = document.getElementById('ui');

  var topH = V.height * V.topRatio;
  var midH = V.height * V.midRatio;
  var botTop = topH + midH;
  var botCy = botTop + (V.height - botTop) / 2;

  // 모델
  var bus = new POF.EventBus();
  var inputGrid = new POF.PatternGrid(V.width / 2, botCy, V.gridSpacing, V.nodeHitRadius);
  // 상단 미러 그리드 레이아웃은 FieldRenderer가 몬스터 위치에 맞춰 매 프레임 갱신한다
  var mirrorGrid = new POF.PatternGrid(V.width / 2, (V.fieldTop + V.fieldBottom) / 2, V.gridSpacing, 0);
  var path = new POF.PatternPath(B.pattern.closeMinNodes);
  var combat = new POF.StageCombat(B, POF.Monsters.stages, POF.Patterns.bosses, bus);
  var drag = { active: false, x: 0, y: 0 };
  var strokeLocked = false; // 정타/Miss 판정 후 릴리즈 전까지 추가 드로잉 차단

  // 뷰 (이벤트 구독을 위해 전투 시작 전에 생성)
  var sprites = new POF.SpriteCache(B.assets);
  var hudSkin = new POF.HudSkin(B.uiSkin.prefix, B.uiSkin.ext, B.hudSkin);
  var background = new POF.BattleBackground(V, combat, bus, B.battleBg);
  var fieldRenderer = new POF.FieldRenderer(V, combat, mirrorGrid, bus, B.stage.moveSec, {
    ropeWarnSec: B.combat.ropeWarnSec,
    formation: B.stage.formation,
    sprites: sprites,
    fxView: B.fxView,
    hitFx: B.hitFx,
    skin: hudSkin,
    background: background,
    bossView: new POF.BossView(V, B.boss.view, sprites),
    path: path,
    strikeSec: B.combat.strikeSec,
    strikeDashRatio: B.combat.strikeDashRatio,
    strikeReturnSec: B.combat.strikeReturnSec,
    boss: B.boss
  });
  var gridRenderer = new POF.GridRenderer(inputGrid, mirrorGrid, path, drag, combat);
  gridRenderer.blockTrace = B.combat.blockTrace;
  gridRenderer.sprites = sprites;
  gridRenderer.ringSize = B.fxView.runeInput;
  fieldRenderer.traceRenderer = gridRenderer; // 은폐 중에는 그은 궤적을 덮개 밑에 그린다

  // 계정 저장 데이터 (계정 이름, 편성, 클리어 기록, 보유 동료)
  var EQ = POF.EquipmentData;
  var OG = POF.Outgame;
  var save = new POF.SaveData(B.combo.partySlots, POF.Partners.party, POF.Partners.ownedDefault, EQ, OG);

  // 효과음: 첫 입력 때 켜고, 앱을 벗어나면 멈춘다
  var sound = new POF.SoundFx(POF.Sound, {
    AudioContext: window.AudioContext || window.webkitAudioContext,
    now: function () { return performance.now(); }
  });
  // 배경 음악: 어느 곡을 낼지는 매 프레임 render에서 정한다
  var music = new POF.MusicPlayer(POF.Sound.music, function (src) { return new Audio(src); });
  function applySound() {
    sound.setVolume(save.data.sound.volume, save.data.sound.muted);
    music.setVolume(save.data.music.volume, save.data.music.muted);
  }
  function unlockSound() {
    sound.unlock();
    music.unlock();
  }
  applySound();
  // 안드로이드 앱: 휴대폰 스피커로 듣는지 알려 준다 (MainActivity의 AudioOutput). 이어폰을 꽂거나 빼면 다시 알린다. PC와 HTML에는 없다
  var audioOutput = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AudioOutput;
  if (audioOutput) {
    var applyOutput = function (state) { sound.setSpeaker(state.speaker === true); };
    audioOutput.addListener('change', applyOutput);
    audioOutput.get().then(applyOutput, function () {}); // 확인하지 못하면 보정을 켜지 않는다
  }
  sound.bindCombat(bus, combat);
  fieldRenderer.onImpact = function (crit) { sound.impact(crit); };
  window.addEventListener('pointerdown', unlockSound, true);
  window.addEventListener('pointerup', unlockSound, true);
  window.addEventListener('keydown', unlockSound, true);
  document.addEventListener('visibilitychange', function () {
    sound.setHidden(document.hidden);
    music.setHidden(document.hidden);
  });
  sound.warmUp(function (fn) { setTimeout(fn, 0); });

  var battleKills = 0; // 이번 전투 처치 수 (퀘스트 진행도, 결과·포기 때 반영)
  var equipStats = {}; // 장착 아티팩트 능력치 합계 (전투 시작 때 계산)

  // 편성 동료 세로 패널·에너지 게이지 및 콤보 표시. 1번 동료는 7번 노드 쪽(왼쪽), 2번 동료는 9번 노드 쪽(오른쪽)
  // 컨트롤 존 좌우 화면 가장자리에 세로 패널 (2026-12-12 사용자 결정, 폭은 Balance.view.partyPanelW)
  // party: 슬롯 순서의 동료 전투 데이터 (빈 슬롯 null). 전투 시작 때 저장된 편성으로 채운다 (applyParty)
  var party = [];
  for (var pi = 0; pi < B.combo.partySlots; pi++) party.push(null);
  var panelPad = V.partyPanelPad;
  var panelW = V.partyPanelW;
  var partyHud = new POF.PartyHud(V, combat, sprites, party, {
    panelX: [panelPad, V.width - panelPad - panelW],
    panelY: botTop + panelPad,
    panelW: panelW,
    panelH: V.height - botTop - panelPad * 2,
    comboX: V.width / 2,
    comboY: V.comboY
  }, hudSkin);
  // 동료 스킬 연출: 중단 필드 동료 백뷰·버프 오오라·일섬·치명타 / 액티브 컷인 (기획서 4.4)
  var skillFx = new POF.SkillFx(V, combat, bus, sprites, party, B.skill, mirrorGrid);
  // 번갈아 공격하는 연출: 돌진은 FieldRenderer, 동료 제자리 그림은 SkillFx가 그린다
  fieldRenderer.partners = party;
  skillFx.field = fieldRenderer;
  skillFx.wingFlap = new POF.WingFlap(B.wingFlap, 2);
  fieldRenderer.wingFlap = new POF.WingFlap(B.wingFlap, 1); // 주인공
  sprites.preloadPartnerWings('hero', B.wingFlap.hero.front);
  var legFade = new POF.LegFade(V, V.height * (V.topRatio + V.midRatio), B.legFade);
  fieldRenderer.legFade = legFade;
  skillFx.legFade = legFade;
  // 동료별 스킬 발동 연출과 화면 테두리 효과 (2026-12-28)
  var strikeFx = new POF.StrikeFx(V, combat, bus, party, mirrorGrid, sprites);
  strikeFx.arrowCfg = B.partnerShot.arrow;
  fieldRenderer.behindFx = strikeFx;
  var attackFx = new POF.AttackFx(B.attackFx);
  fieldRenderer.attackFx = attackFx;
  attackFx.onLand = function () { sound.play('hurt'); };
  fieldRenderer.shotFx = new POF.ShotFx(B.attackFx);
  fieldRenderer.breathCfg = B.breath;
  fieldRenderer.dust = new POF.DashDust(B.dashDust);
  fieldRenderer.shadeCfg = B.rangedShade;
  fieldRenderer.shotCfg = B.partnerShot;
  fieldRenderer.shadowCfg = B.swarmShadow;
  fieldRenderer.monsterFit = B.monsterFit;
  fieldRenderer.iceFx = new POF.IceFx(B.iceFx, combat, bus, sprites); // 얼음은 몬스터 앞뒤에 그려야 해서 FieldRenderer가 부른다
  var edgeFx = new POF.EdgeFx(V, combat, bus, party, B.edgeFx);
  // 열정 게이지·피버 연출 (기획서 4.5)
  var feverFx = new POF.FeverFx(V, combat, bus, sprites, party, B.fever, mirrorGrid, B.feverHitFx);

  // 저장된 편성을 전투에 적용 (보유 + 스킬 구현된 동료만, 아니면 빈 슬롯)
  var testParty = ['', '']; // 디버그 패널에서 고른 시험 편성 ('': 저장된 편성 사용)
  function applyParty() {
    feverFx.heroName = save.data.accountName;
    for (var s = 0; s < party.length; s++) {
      if (inTutorial) { // 편성과 돌파에 상관없이 정해진 동료
        party[s] = POF.Partners.list[POF.Tutorial.party[s]];
        combat.setPartner(s, party[s]);
        continue;
      }
      var id = save.data.party[s];
      var def = id && save.isOwned(id) ? POF.Partners.list[id] || null : null;
      if (testParty[s]) { // 디버그 편성 (보유하지 않아도 시험, 저장 안 함)
        id = testParty[s];
        def = POF.Partners.list[id];
      }
      if (def) def = POF.Breakthrough.apply(def, save.isOwned(id) ? save.breakLevel(id) : 2);
      party[s] = def;
      combat.setPartner(s, def);
    }
    partyHud.refresh();
    skillFx.refresh();
    edgeFx.refresh();
  }

  // 키 표시 (기획서 4.1): 마지막에 누른 키 종류로 숫자/글자 전환, 로컬 저장. 기본값 숫자.
  // 터치 전용 기기(정밀 포인터 없음)에서는 키보드를 한 번 누르기 전까지 표시하지 않는다.
  var keyLabelMode = 'digit';
  try {
    if (window.localStorage.getItem(B.input.keyLabelStorageKey) === 'letter') keyLabelMode = 'letter';
  } catch (e) { /* 저장소 사용 불가 시 기본값 */ }
  gridRenderer.keyLabels = B.input.keyLabels[keyLabelMode];
  gridRenderer.showKeyLabels = !!(window.matchMedia && window.matchMedia('(any-pointer: fine)').matches);

  function updateKeyLabelMode(code) {
    gridRenderer.showKeyLabels = true;
    var mode = code.indexOf('Numpad') === 0 ? 'digit' : 'letter';
    if (mode === keyLabelMode) return;
    keyLabelMode = mode;
    gridRenderer.keyLabels = B.input.keyLabels[mode];
    try {
      window.localStorage.setItem(B.input.keyLabelStorageKey, mode);
    } catch (e) { /* 저장 실패는 무시 */ }
  }

  var renderScale = 1;

  // 판정 기준 궤적 변경 감지 (대형 모핑, 보스 페이즈 전환·기믹 변환·평행이동, 발톱 방어 시작/종료, 새 몬스터 등장)
  // 바뀌기 전에 입력한 노드가 새 궤적 기준으로 판정되어 Miss가 나는 것을 막는다 (2026-12-13 사용자 결정 C안).
  // - 홀딩 중이면 그대로 둔다 (기존대로 붉은 경고)
  // - 키보드: 궤적을 비우고 다음 키부터 새 궤적
  // - 터치 드로잉 중: 궤적을 비우고 손을 뗄 때까지 이번 획을 무효 처리 (릴리즈 Miss 없음)
  var lastPattern = null;

  // 판정 기준 궤적이 바뀌었으면 입력 중이던 궤적을 비운다 (참조 비교, 할당 없음)
  function watchPattern() {
    var cur = combat.strokePattern();
    if (cur === lastPattern) return;
    lastPattern = cur;
    onPatternChanged();
  }

  function onPatternChanged() {
    keyStrokes.patternChanged();
    if (path.length === 0 || combat.isHolding()) return;
    if (drag.active) {
      path.reset();
      strokeLocked = true;
    } else {
      endDrag();
    }
  }

  // 화면 상태: 'battle'(전투 진행) / 'result'(결과, 멈춘 전투 화면 위에 표시) / 그 밖의 메뉴 화면
  var screen = '';
  var currentStage = 0;
  var endless = false;     // 무한 전투 중 (한 번 더·포기 처리용)
  var paused = false;      // 일시정지 창이 열려 있음
  var inTutorial = false;  // 튜토리얼 전투 중 (안내와 실전 모두)
  var loadWait = 0;        // 이미지를 기다릴 수 있는 남은 시간 (초)
  var warmAt = -1;         // 전투 그림 미리 준비: 다음 단계 (-1: 안 함)
  var warmWait = 0;        // 첫 단계까지, 또는 그림을 기다릴 수 있는 남은 시간 (초)
  var warmStage = -2;      // 준비한 스테이지 (무한 전투는 -1, 없으면 -2)
  var warmParty = [];      // 준비한 편성
  var firstRegion = -1;    // 미리 정해 둔 무한 전투의 첫 지역 (-1: 아직 안 정함)
  var countdown = 0;       // 시작·재개 카운트다운 남은 초 (0이면 없음)
  var shownCount = 0;      // 화면에 표시 중인 카운트 숫자 (바뀔 때만 DOM 갱신)
  var keyboard = null;

  function battleRunning() {
    return screen === 'battle' && !paused && countdown <= 0 && !guide.frozen;
  }

  var loop = new POF.GameLoop(
    function update(scaledDt) {
      if (screen !== 'battle' || paused) return;
      if (countdown > 0) {
        countdown -= scaledDt;
        // 이미지를 덜 불러왔으면 숫자 1에서 잠시 기다린다
        if (countdown <= 0 && loadWait > 0 && sprites.loading()) {
          loadWait -= scaledDt;
          countdown = 0.01;
        }
        var n = countdown > 0 ? Math.ceil(countdown) : 0;
        if (n !== shownCount) {
          shownCount = n;
          ui.setCountdown(n);
        }
        if (countdown <= 0) {
          countdown = 0;
          fieldRenderer.reveal();
          ui.setPauseVisible(true);
          keyboard.enabled = true;
        }
        return;
      }
      if (guide.active) {
        guide.update(scaledDt);
        if (guide.frozen) return;
      }
      combat.update(scaledDt);
      sound.watchRope(combat, B.combat.ropeWarnSec);
      watchPattern();
    },
    function render(realDt) {
      if (!battleRunning()) sound.stopRope(); // 일시정지, 카운트다운, 안내, 결과 화면
      var inBattle = screen === 'battle';
      music.update(realDt, !inBattle ? 'lobby' : combat.isBoss() ? 'boss' : 'battle', inBattle && combat.isFeverActive(), paused);
      if (screen !== 'battle' && screen !== 'result') { // 메뉴 화면에서는 캔버스를 그리지 않는다
        if (warmAt >= 0) warmStep(realDt);
        return;
      }
      ctx.setTransform(renderScale, 0, 0, renderScale, 0, 0);
      // 맞았을 때 화면 흔들림: 흔들리는 만큼 살짝 키워 가장자리가 비치지 않게 한다. 입력 그리드는 흔들지 않는다
      var hurtAmp = attackFx.shakeAmp();
      if (hurtAmp > 0) {
        var hurtZoom = 1 + 2 * hurtAmp / V.width;
        ctx.translate(attackFx.shakeX() - hurtAmp, attackFx.shakeY() - hurtAmp * V.height / V.width);
        ctx.scale(hurtZoom, hurtZoom);
      }
      background.frozen = !battleRunning();
      strikeFx.update(realDt);
      fieldRenderer.render(ctx, realDt);
      legFade.begin(ctx); // 캐릭터를 그리기 전의 배경을 떠 둔다 (덮는 것은 skillFx.renderField)
      strikeFx.renderShield(ctx); // 에이린 실드 고리는 주인공·동료 뒤 (2027-01-01 사용자 결정)
      fieldRenderer.renderHero(ctx, realDt);
      skillFx.renderField(ctx, realDt);
      strikeFx.render(ctx, realDt);
      fieldRenderer.renderFront(ctx, realDt);
      feverFx.renderField(ctx, realDt);
      if (hurtAmp > 0) ctx.setTransform(renderScale, 0, 0, renderScale, 0, 0);
      edgeFx.render(ctx, realDt);
      gridRenderer.render(ctx, realDt);
      partyHud.render(ctx, realDt);
      skillFx.renderOverlay(ctx, realDt);
      feverFx.renderOverlay(ctx);
      attackFx.renderEdge(ctx, V.width, V.height);
    },
    B.time.maxDeltaSec
  );

  // 노드 1개를 궤적에 반영하고 즉시 판정한다 (터치/키보드 공용). 궤적 변화가 없으면 STROKE_PROGRESS.
  // noMiss: true면 틀린 입력을 Miss 없이 버린다 (키보드 오입력 직후)
  function feedNode(node, noMiss) {
    path.allowClose = combat.allowsClose(); // 닫힌 궤적은 보스 전용 (기획서 4.1)
    if (!path.tryAdd(node)) return POF.StageCombat.STROKE_PROGRESS;
    var count = path.length;
    var result = combat.judgeStroke(path.nodes, count, noMiss);
    if (result === POF.StageCombat.STROKE_PROGRESS || result === POF.StageCombat.STROKE_HIT) sound.node();
    if (result === POF.StageCombat.STROKE_PROGRESS) return result;
    strokeLocked = true;
    if (result === POF.StageCombat.STROKE_BLOCK) gridRenderer.keepStroke();
    // 정타는 홀딩 중 궤적을 유지해 보여주고, 그 외에는 즉시 지운다 (방어는 끝난 선만 잠깐 남긴다)
    if (result !== POF.StageCombat.STROKE_HIT) path.reset();
    return result;
  }

  // 드래그 구간 동안 지나간 노드를 궤적에 반영하고, 궤적이 바뀔 때마다 즉시 판정한다
  function feedSegment(x0, y0, x1, y1) {
    if (strokeLocked) return;
    var count = inputGrid.collectSegmentHits(x0, y0, x1, y1);
    for (var i = 0; i < count; i++) {
      if (feedNode(inputGrid.hitNodes[i]) !== POF.StageCombat.STROKE_PROGRESS) return;
    }
  }

  // 홀딩 중 손가락이 마지막 노드 판정 반경을 벗어나면 홀딩 취소 (페널티 없음)
  function checkHoldLeave(x, y) {
    if (!combat.isHolding()) return;
    var last = path.lastNode();
    var dx = x - inputGrid.x[last];
    var dy = y - inputGrid.y[last];
    var r = inputGrid.hitRadius;
    if (dx * dx + dy * dy > r * r) combat.cancelHold();
  }

  function endDrag() {
    drag.active = false;
    strokeLocked = false;
    combat.cancelHold();
    path.reset();
  }

  // 동료 스킬 터치 (기획서 4.4, 2026-12-27 사용자 결정): 좌우 동료 패널과 게이지를 누르면 발동한다.
  // 화면 가장자리부터 게이지 안쪽 끝까지 누를 수 있다. 빈 슬롯은 -1 (일반 드로잉)
  var panelTouchW = panelPad + panelW + B.hudSkin.energy.gap + B.hudSkin.energy.w + B.hudSkin.energy.frameOut;

  function skillSlotAt(x, y) {
    if (y < botTop) return -1;
    var slot = x <= panelTouchW ? 0 : (x >= V.width - panelTouchW ? 1 : -1);
    return slot >= 0 && slot < party.length && party[slot] ? slot : -1;
  }

  var input = new POF.PointerInput(canvas, {
    // 패널 누르기: 다른 손가락으로 그리거나 누르고 있는 중에도 받는다. 게이지가 덜 찼으면 아무 일도 없다 (Miss 아님)
    onTap: function (x, y) {
      if (!battleRunning() || combat.isFever() || !guide.allows('skill')) return false;
      var slot = skillSlotAt(x, y);
      if (slot < 0) return false;
      // 키보드로 입력하던 궤적은 비운다 (터치 드로잉 중이면 궤적 유지)
      if (combat.useSkill(slot) && !drag.active) endDrag();
      return true;
    },
    onDown: function (x, y) {
      if (y < botTop || !guide.allows('stroke')) return false; // 컨트롤 존에서만 드로잉 시작
      // 피버 중: 컨트롤 존 탭은 난타 1회 (드래그를 시작하지 않으므로 여러 손가락 연타 가능)
      if (combat.isFever()) {
        combat.feverTap();
        return false;
      }
      // 키보드로 입력하던 궤적이 있으면 버리고 새로 그린다 (키보드와 터치/마우스를 언제든 바꿔 쓸 수 있게, 페널티 없음)
      path.reset();
      strokeLocked = false;
      combat.cancelHold();
      drag.active = true;
      drag.x = x;
      drag.y = y;
      feedSegment(x, y, x, y);
      return true;
    },
    onMove: function (x, y) {
      if (!drag.active) return;
      feedSegment(drag.x, drag.y, x, y);
      checkHoldLeave(x, y);
      drag.x = x;
      drag.y = y;
    },
    onUp: function (x, y) {
      if (!drag.active) return;
      feedSegment(drag.x, drag.y, x, y);
      // 판정 전 릴리즈 = 중도 포기 (노드를 하나라도 거쳤으면 Miss)
      if (!strokeLocked) combat.releaseStroke(path.length);
      endDrag();
    },
    onCancel: function () {
      // 시스템 취소(pointercancel 등)는 유저 릴리즈가 아니므로 판정하지 않는다
      endDrag();
    }
  }, B.input.ghostTouchGuardMs);

  // 키보드 조작: 키를 순서대로 눌러 노드를 잇는다. 완성 전에 키를 떼도 Miss가 아니며 궤적을 유지한다.
  // 오입력 직후(keyMissGraceMs)에는 다시 Miss로 치지 않고, 시작할 수 있는 키는 바로 받는다 (2026-12-29 사용자 결정).
  var keyGraceUntil = 0;
  var keyStroke = {
    length: function () { return path.length; },
    feed: feedNode,
    clear: endDrag,
    has: function (node) { return path.isVisited(node); },
    last: function () { return path.lastNode(); }
  };
  var keyStrokes = new POF.KeyboardInput.StrokeKeys(keyStroke, B.input.keyChange);

  keyboard = new POF.KeyboardInput(window, {
    onNodeDown: function (node, timeStamp, code) {
      updateKeyLabelMode(code);
      if (!guide.allows('stroke')) return;
      // 피버 중: 노드 키 아무거나 = 탭 1회
      if (combat.isFever()) {
        combat.feverTap();
        return;
      }
      if (drag.active) return; // 터치/마우스 드로잉 중에는 무시
      watchPattern(); // 직전 입력으로 궤적이 바뀌었으면 다음 프레임을 기다리지 않고 반영한다
      if (strokeLocked) endDrag(); // 직전 판정이 끝난 상태면 홀딩을 취소하고 새 궤적 시작
      if (keyStrokes.press(node, timeStamp, timeStamp < keyGraceUntil) === POF.StageCombat.STROKE_MISS) {
        keyGraceUntil = timeStamp + B.input.keyMissGraceMs;
      }
    },
    onNodeUp: function (node) {
      if (drag.active) return;
      // 타격을 발동한 마지막 키를 떼면 홀딩 취소
      if (strokeLocked && node === path.lastNode()) endDrag();
    },
    onCancel: function () {
      if (!drag.active) endDrag();
    },
    onSkill: function (slot) {
      if (slot >= party.length || !party[slot] || !guide.allows('skill')) return;
      // 키보드로 입력하던 궤적은 비운다 (터치 드로잉 중이면 궤적 유지)
      if (combat.useSkill(slot) && !drag.active) endDrag();
    }
  }, B.input.keyMap, B.input.skillKeyMap);

  // 피버 시작 시 키보드로 입력하던 궤적을 비운다
  bus.on(POF.Events.FEVER_START, function () {
    if (!drag.active) endDrag();
  });

  // 새 몬스터 등장 시 키보드로 입력하다 만 궤적을 비운다 (사망 후 재시작 등)
  bus.on(POF.Events.MONSTER_SPAWNED, function () {
    keyStrokes.patternChanged(); // 이전 몬스터에게 치던 남은 키를 새 몬스터의 입력으로 받지 않는다
    if (!drag.active) endDrag();
  });

  // 9:16 레터박스 맞춤 (Safe Area 패딩은 CSS에서 처리)
  function resize() {
    var aw = viewport.clientWidth;
    var ah = viewport.clientHeight;
    var cssW = Math.min(aw, ah * V.width / V.height);
    var cssH = cssW * V.height / V.width;
    var dpr = window.devicePixelRatio || 1;

    frame.style.width = cssW + 'px';
    frame.style.height = cssH + 'px';
    uiRoot.style.setProperty('--u', (cssW / V.width) + 'px'); // 메뉴 크기 단위 (논리 해상도 1px)
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    renderScale = canvas.width / V.width;

    var rect = canvas.getBoundingClientRect();
    input.setMapping(rect.left, rect.top, V.width / rect.width, V.height / rect.height);
  }

  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', resize);

  // 게임에 필요 없는 브라우저 기본 동작 막기: 길게 누르기·오른쪽 클릭 메뉴(글자를 입력하는 칸은 제외), 아이폰 두 손가락 확대
  document.addEventListener('contextmenu', function (e) {
    if (e.target.tagName !== 'INPUT') e.preventDefault();
  });
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); }, { passive: false });

  // 전투 시작 (편성 화면 출전 / 결과 화면 재시도)
  // 피로도가 클리어 소모량보다 적으면 출전하지 않는다 (MenuUI가 안내)
  function startBattle(stageIndex) {
    if (!save.canStartStage()) {
      ui.showToast('피로도가 부족합니다. + 버튼으로 회복하세요');
      return;
    }
    endless = false;
    inTutorial = false;
    enterBattle(stageIndex);
  }

  // 무한 전투 시작 (편성 화면 출전 / 결과 화면 한 번 더). 피로도를 쓰지 않는다 (기획서 6.6)
  function startEndless() {
    endless = true;
    inTutorial = false;
    enterBattle(0);
  }

  // 전투 그림 미리 준비 (2027-01-01 사용자 승인): 첫 전투 직후에 몰리던 그림 만들기를 편성 화면에서 나눠서 해 둔다.
  // 메뉴에 가려진 전투 화면에 첫 장면을 한 프레임에 한 부분씩 그리면, 전투에서 쓸 크기의 그림이 모두 만들어진다.
  // 전투 상태는 출전할 때 처음부터 다시 시작한다 (enterBattle)
  function warmBattle() {
    var stage = ui.endless ? -1 : ui.stageIndex;
    var same = warmStage === stage;
    for (var s = 0; s < party.length; s++) {
      if (warmParty[s] !== save.data.party[s]) same = false;
      warmParty[s] = save.data.party[s];
    }
    if (same) return; // 슬롯만 바꿔 골랐다
    warmStage = stage;
    warmAt = 0;
    warmWait = B.ui.warmDelaySec;
  }

  function warmStep(realDt) {
    if (warmAt === 0) {
      warmWait -= realDt;
      if (warmWait > 0) return;
      endless = warmStage < 0;
      inTutorial = false;
      applyParty();
      combat.setMode(endless ? B.modes.endless : B.modes.stage);
      if (endless) {
        combat.startEndless(firstRegion);
        firstRegion = combat.stageIndex;
      } else combat.startStage(warmStage);
      fieldRenderer.standby = false; // 몬스터도 그린다
      background.frozen = true;
      warmWait = B.ui.loadWaitSec;
      warmAt = 1;
      return;
    }
    if (warmAt === 1) {
      warmWait -= realDt;
      if (warmWait > 0 && (sprites.loading() || !background.ready())) return;
    }
    ctx.setTransform(renderScale, 0, 0, renderScale, 0, 0);
    if (warmAt === 1) background.render(ctx, 0);
    else if (warmAt === 2) fieldRenderer.render(ctx, 0);
    else if (warmAt === 3) legFade.begin(ctx);
    else if (warmAt === 4) fieldRenderer.renderHero(ctx, 0);
    else if (warmAt === 5) skillFx.renderField(ctx, 0);
    else if (warmAt === 6) fieldRenderer.renderFront(ctx, 0);
    else if (warmAt === 7) {
      feverFx.renderField(ctx, 0);
      gridRenderer.render(ctx, 0);
    } else partyHud.render(ctx, 0);
    warmAt = warmAt < 8 ? warmAt + 1 : -1;
  }

  // 전투 화면으로 들어가 카운트다운을 시작한다 (스테이지 / 무한 전투 공통)
  function enterBattle(stageIndex) {
    endDrag();
    battleKills = 0;
    applyParty();
    combat.setEquipStats(POF.Equipment.sum(EQ, save.data.equipped, equipStats));
    currentStage = stageIndex;
    paused = false;
    countdown = 0;
    shownCount = 0;
    lastPattern = null;
    combat.setMode(endless ? B.modes.endless : B.modes.stage);
    if (endless) combat.startEndless(firstRegion);
    else combat.startStage(stageIndex);
    if (endless) firstRegion = -1;
    fieldRenderer.standby = true; // 카운트다운이 끝날 때까지 몬스터를 숨긴다 (2026-12-27 사용자 요청)
    ui.show('battle');
    keyboard.enabled = false;
    if (endless && !save.data.feverHelpSeen) {
      // 무한 전투 첫 진입: 피버 도움말을 닫으면 카운트다운 시작 (2026-12-27 사용자 요청)
      paused = true;
      ui.setPauseVisible(false);
      ui.openFeverHelp(function () {
        save.markFeverHelpSeen();
        paused = false;
        startCountdown();
      });
      return;
    }
    startCountdown();
  }

  // 전투 시작·재개 전 카운트다운. 끝나면 전투와 키보드 입력이 시작된다 (update)
  function startCountdown() {
    countdown = B.ui.countdownSec;
    loadWait = B.ui.loadWaitSec;
    shownCount = countdown;
    ui.setCountdown(shownCount);
    ui.setPauseVisible(false);
  }

  // 튜토리얼 전투 (2026-12-29 사용자 시나리오): 피로도·보상·기록·퀘스트에 반영하지 않는다
  // fromWave가 있으면 안내 없이 실전부터 (쓰러졌을 때)
  var TUTORIAL_STATS = { maxHp: 0, attack: 0, crit: 0, energyEff: 0 }; // 다시 해도 같은 피해로 배우도록 장비를 뺀다

  function startTutorial(fromWave) {
    endDrag();
    guide.stop();
    inTutorial = true;
    endless = false;
    battleKills = 0;
    applyParty();
    combat.setEquipStats(TUTORIAL_STATS);
    paused = false;
    countdown = 0;
    shownCount = 0;
    lastPattern = null;
    combat.setMode(B.modes.stage);
    combat.startTutorial(POF.Tutorial, fromWave || 0);
    fieldRenderer.standby = true;
    ui.show('battle');
    if (fromWave) {
      keyboard.enabled = false;
      startCountdown();
      return;
    }
    combat.ropeHold = true;
    ui.setPauseVisible(false);
    keyboard.enabled = true;
    guide.start();
  }

  // 튜토리얼을 마치거나 그만두고 로비로
  function leaveTutorial() {
    save.markTutorialDone();
    battleKills = 0;
    ui.show('lobby');
  }

  // 안내에서 밝게 남길 자리 (논리 좌표)
  function guideRects(target) {
    if (target === 'monsterHp') return [{ x: 60, y: V.infoNameY - 14, w: V.width - 120, h: V.hpBarY + V.hpBarH - V.infoNameY + 22 }];
    if (target === 'rope') return [{ x: 14, y: V.ropeY - 14, w: V.width - 28, h: 28 }];
    if (target === 'playerHp') return [{ x: 14, y: V.playerHpY - 12, w: V.width - 28, h: V.playerHpH + 24 }];
    if (target === 'pause') {
      ui.setPauseVisible(true); // 안내 중에는 숨겨 두므로 가리키는 동안만 보인다 (누르는 것은 안내 화면이 받는다)
      return [{ x: 3, y: 1, w: 40, h: 38 }];
    }
    if (target === 'gauge') return [panelRect(POF.Tutorial.skillSlot)];
    if (target === 'party') return [panelRect(0), panelRect(1)];
    var r = [patternRect()];
    if (target === 'draw') r.push({ x: panelTouchW + 6, y: botTop + 6, w: V.width - 2 * panelTouchW - 12, h: V.height - botTop - 12 });
    return r;
  }

  function panelRect(slot) {
    var y = botTop + panelPad - 6;
    return { x: slot === 0 ? 4 : V.width - panelTouchW - 4, y: y, w: panelTouchW, h: V.height - y - 6 };
  }

  // 몬스터 무리가 서 있는 자리 (FieldRenderer가 맞춰 둔 미러 그리드에서 읽는다)
  function patternRect() {
    var p = combat.currentPattern();
    var pad = mirrorGrid.spacing * 0.5 + 6;
    var x0 = V.width, x1 = 0, y0 = V.height, y1 = 0;
    for (var i = 0; i < p.length; i++) {
      x0 = Math.min(x0, mirrorGrid.x[p[i]]);
      x1 = Math.max(x1, mirrorGrid.x[p[i]]);
      y0 = Math.min(y0, mirrorGrid.y[p[i]]);
      y1 = Math.max(y1, mirrorGrid.y[p[i]]);
    }
    return { x: x0 - pad, y: y0 - pad, w: x1 - x0 + pad * 2, h: y1 - y0 + pad * 2 };
  }

  function openPause() {
    if (screen !== 'battle' || paused || guide.active) return;
    paused = true;
    countdown = 0;
    shownCount = 0;
    ui.setCountdown(0);
    endDrag();
    keyboard.enabled = false;
    ui.openPause();
  }

  // 아웃게임 메뉴 (MenuUI는 화면 전환을 onScreenChange로 알린다)
  var ui = new POF.MenuUI(uiRoot, {
    save: save,
    stages: POF.Monsters.stages,
    bosses: POF.Patterns.bosses,
    catalog: POF.Partners.catalog,
    partnerList: POF.Partners.list,
    partySlots: B.combo.partySlots,
    progress: B.progress,
    assets: B.assets,
    uiSkin: B.uiSkin,
    screens: POF.Screens,
    equip: EQ,
    outgame: OG,
    help: POF.Help,
    helpOpts: {
      labels: B.input.keyLabels,
      vars: { hold: B.combat.holdRepeatSec, miss: B.combat.missRopeBurnSec,
        feverSec: B.fever.tapSec, feverTaps: B.fever.healTaps, feverHeal: Math.round(B.fever.healPct * 100) + '%' }
    },
    heroCard: B.fever.heroCard,
    baseStats: { maxHp: B.combat.playerMaxHp, attack: B.combat.baseAttack, crit: B.combat.critChance, energyEff: B.combo.energyEfficiency },
    handlers: {
      onScreenChange: function (name) {
        screen = name;
        lobbyGuide.stop();
        if (name === 'party') warmBattle();
        else {
          warmAt = -1;
          warmStage = -2;
        }
        if (name !== 'battle') {
          paused = false;
          countdown = 0;
          endDrag();
          keyboard.enabled = false;
          guide.stop();
        }
      },
      // 초기 화면을 누르면: 처음에는 스토리 → 이름 → 튜토리얼, 그다음부터는 로비 (2026-12-29 사용자 결정)
      onTitle: function () {
        if (!save.data.named) cutscene.play(function () { ui.show('name'); });
        else if (!save.data.tutorialDone) startTutorial(); // 이름을 정한 뒤 튜토리얼 도중에 앱을 닫았다
        else ui.show('lobby');
      },
      onNamed: function () { startTutorial(); },
      onStory: function () { cutscene.play(null); },
      onTutorial: function () { startTutorial(); },
      // 메인 화면 안내: 튜토리얼을 마치고 처음 로비에 들어왔을 때 한 번 (설정에서 다시 볼 수 있다)
      onLobby: function () {
        if (save.data.tutorialDone && !save.data.lobbyGuideSeen) lobbyGuide.start();
      },
      onLobbyGuide: function () {
        ui.show('lobby');
        lobbyGuide.start();
      },
      onStartBattle: startBattle,
      onStartEndless: startEndless,
      onRetry: function () {
        if (endless) startEndless();
        else startBattle(currentStage);
      },
      onPause: openPause,
      onResume: function () {
        paused = false;
        startCountdown();
      },
      onAbandon: function () {
        if (inTutorial) {
          leaveTutorial();
          return;
        }
        save.addQuestProgress('kill', battleKills);
        battleKills = 0;
        if (endless) {
          finishEndless(true);
          return;
        }
        ui.showResult({ stageIndex: currentStage, cleared: false, timeSec: combat.elapsed, newBest: false, abandoned: true });
      },
      getKeyLabelMode: function () { return keyLabelMode; },
      onKeyLabelChange: function (mode) {
        keyLabelMode = mode;
        gridRenderer.keyLabels = B.input.keyLabels[mode];
        try {
          window.localStorage.setItem(B.input.keyLabelStorageKey, mode);
        } catch (e) { /* 저장 실패는 무시 */ }
      },
      onSoundChange: applySound,
      onReset: function () { save.reset(); }
    }
  });

  // 시작 컷씬 (처음 한 번. 설정에서 다시 볼 수 있다)
  var cutscene = new POF.Cutscene(uiRoot, POF.Tutorial);
  cutscene.onImpact = function () { sound.play('bossKill'); };

  var guide = new POF.TutorialGuide(uiRoot, V, POF.Tutorial, {
    loading: function () { return sprites.loading(); },
    reveal: function () { fieldRenderer.reveal(); },
    rects: guideRects,
    trace: function () {
      var order = POF.TutorialGuide.traceOrder(combat.currentPattern());
      return order.map(function (n) {
        return { x: inputGrid.x[n], y: inputGrid.y[n], digit: B.input.keyLabels.digit[n], letter: B.input.keyLabels.letter[n] };
      });
    },
    fill: function (ratio) {
      var slot = POF.Tutorial.skillSlot;
      combat.energy[slot] = Math.max(combat.energy[slot], combat.energyCap[slot] * ratio);
      bus.emit(POF.Events.ENERGY, slot, combat.energy[slot]);
    },
    nextReady: function () { return combat.waveIndex > 0; },
    clearStroke: endDrag,
    onBattle: function () {
      combat.ropeHold = false;
      keyboard.enabled = false;
      startCountdown();
    },
    onSkip: leaveTutorial
  });

  var lobbyGuide = new POF.TutorialGuide(uiRoot, V, {
    steps: POF.Tutorial.lobbySteps, tapHint: POF.Tutorial.tapHint, pcTapHint: POF.Tutorial.pcTapHint,
    tapGuardMs: POF.Tutorial.tapGuardMs, handImage: POF.Tutorial.handImage
  }, {
    rects: function (target) { return [ui.lobbyRect(target, V.width)]; },
    onEnd: function () { save.markLobbyGuideSeen(); },
    onSkip: function () {
      lobbyGuide.stop();
      save.markLobbyGuideSeen();
    }
  });

  bus.on(POF.Events.PATTERN_HIT, function () { guide.onHit(); });
  bus.on(POF.Events.PARTNER_SKILL, function () { guide.onSkill(); });

  // 메뉴 버튼·카드 소리 (전투 캔버스는 #ui 밖이라 해당 없음)와 소환 소리.
  // 버튼 동작이 끝난 뒤에 내야 설정에서 바꾼 음량으로 들린다
  uiRoot.addEventListener('click', function (e) {
    if (e.target.closest(POF.Sound.clickSelector)) setTimeout(function () { sound.play('click'); }, 0);
  }, true);
  ui.summonFx.onSound = function (step) {
    if (step === 'gather') {
      sound.play('summonGather');
    } else {
      sound.stop('summonGather');
      sound.play('summonReveal1');
    }
  };

  bus.on(POF.Events.MONSTER_KILLED, function () {
    if (screen === 'battle') battleKills++;
  });

  // 클리어/패배 연출이 끝나면 결과 화면
  // 클리어: 기록 저장, 피로도 소모, Gem 보상, 아티팩트 1개 획득, 퀘스트 진행 / 패배: 처치 수만 퀘스트 반영
  bus.on(POF.Events.STAGE_RESULT, function (stageIndex, cleared, timeSec) {
    if (screen !== 'battle') return;
    if (inTutorial) {
      if (cleared) {
        save.markTutorialDone();
        ui.showTutorialResult();
      } else {
        startTutorial(1); // 실전부터 다시
      }
      return;
    }
    var newBest = false;
    var loot = null;
    var lootFull = false;
    var gem = 0;
    save.addQuestProgress('kill', battleKills);
    battleKills = 0;
    if (cleared) {
      newBest = save.recordClear(stageIndex, timeSec);
      save.spendClearStamina();
      gem = OG.gem.clear;
      save.addGem(gem);
      save.addQuestProgress('clear', 1);
      if (save.inventoryFull()) {
        lootFull = true;
      } else {
        loot = POF.Equipment.rollDrop(EQ, stageIndex, save.newUid(), Math.random);
        save.addItem(loot);
      }
    }
    ui.showResult({ stageIndex: stageIndex, cleared: cleared, timeSec: timeSec, newBest: newBest, abandoned: false, loot: loot, lootFull: lootFull,
      gem: gem, staminaCost: cleared ? OG.stamina.clearCost : 0 });
  });

  // 무한 전투 결과: 보상·피로도 없이 처치 수만 퀘스트에 반영한다 (기획서 6.6)
  bus.on(POF.Events.ENDLESS_RESULT, function (kills, timeSec) {
    if (screen !== 'battle') return;
    save.addQuestProgress('kill', battleKills);
    battleKills = 0;
    finishEndless(false);
  });

  // 기록을 저장하고 결과 화면을 연다 (포기해도 그때까지의 처치 수는 기록한다)
  function finishEndless(abandoned) {
    var rank = save.recordEndless(combat.kills, combat.killsByGrade, combat.elapsed, B.modes.endless.recordMax);
    save.addSeasonKills(combat.kills);
    // 다음 판의 첫 지역을 미리 정하고 배경을 준비한다 (한 번 더를 누를 때 끊기지 않게)
    firstRegion = combat.nextRegion;
    bus.emit(POF.Events.REGION_NEXT, firstRegion);
    ui.showEndlessResult({ kills: combat.kills, grades: combat.killsByGrade, timeSec: combat.elapsed, abandoned: abandoned, rank: rank });
  }

  // 전투 중 Esc = 일시정지, 앱 전환·화면 꺼짐 시 자동 일시정지
  window.addEventListener('keydown', function (e) {
    if (e.code === 'Escape' && screen === 'battle') openPause();
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && screen === 'battle') openPause();
  });

  // 디버그: 현재 스테이지 보스 웨이브로 건너뛰기 (전투 진행 중에만)
  var bossBtn = document.createElement('button');
  bossBtn.type = 'button';
  bossBtn.textContent = 'BOSS';
  bossBtn.addEventListener('click', function () {
    if (drag.active || !battleRunning()) return;
    combat.debugSkipToBoss();
  });
  debugBar.appendChild(bossBtn);

  // 디버그: 동료 시험 편성(다음 전투부터 적용, 저장하지 않음)과 게이지 채우기
  function addPartySelect(slot) {
    var sel = document.createElement('select');
    sel.add(new Option((slot + 1) + '번: 내 편성', ''));
    for (var id in POF.Partners.list) sel.add(new Option(POF.Partners.list[id].name, id));
    sel.addEventListener('change', function () { testParty[slot] = sel.value; });
    debugBar.appendChild(sel);
  }
  addPartySelect(0);
  addPartySelect(1);
  var fillBtn = document.createElement('button');
  fillBtn.type = 'button';
  fillBtn.textContent = '게이지';
  fillBtn.addEventListener('click', function () {
    if (!battleRunning()) return;
    for (var s = 0; s < party.length; s++) {
      combat.energy[s] = combat.energyCap[s];
      bus.emit(POF.Events.ENERGY, s, combat.energy[s]);
    }
  });
  debugBar.appendChild(fillBtn);

  resize();
  ui.show('title');
  loop.start();
})(window.POF = window.POF || {});
