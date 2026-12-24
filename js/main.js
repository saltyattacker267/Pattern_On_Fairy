// 초기화 및 모듈 연결
// 화면 흐름 (2026-12-13): 로비(MenuUI) → 스테이지 선택 → 편성 → 전투(캔버스) → 결과 → 편성 / 재시도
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
  var fieldRenderer = new POF.FieldRenderer(V, combat, mirrorGrid, bus, B.stage.moveSec, {
    ropeWarnSec: B.combat.ropeWarnSec,
    formation: B.stage.formation,
    sprites: sprites,
    skin: hudSkin,
    path: path,
    strikeSec: B.combat.strikeSec,
    strikeDashRatio: B.combat.strikeDashRatio,
    strikeReturnSec: B.combat.strikeReturnSec,
    boss: B.boss
  });
  var gridRenderer = new POF.GridRenderer(inputGrid, mirrorGrid, path, drag, combat);

  // 계정 저장 데이터 (계정 이름, 편성, 클리어 기록, 보유 동료)
  var EQ = POF.EquipmentData;
  var OG = POF.Outgame;
  var save = new POF.SaveData(B.combo.partySlots, POF.Partners.party, POF.Partners.ownedDefault, EQ, OG);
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
  // 동료 스킬 연출: 중단 필드 동료 백뷰·버프 오오라·즉사 참격·치명타 / 액티브 컷인 (기획서 4.4)
  var skillFx = new POF.SkillFx(V, combat, bus, sprites, party, B.skill, mirrorGrid);
  // 열정 게이지·피버 연출 (기획서 4.5)
  var feverFx = new POF.FeverFx(V, combat, bus, sprites, party, B.fever, mirrorGrid);

  // 저장된 편성을 전투에 적용 (보유 + 스킬 구현된 동료만, 아니면 빈 슬롯)
  function applyParty() {
    for (var s = 0; s < party.length; s++) {
      var id = save.data.party[s];
      var def = id && save.isOwned(id) ? POF.Partners.list[id] || null : null;
      party[s] = def;
      combat.setPartner(s, def);
    }
    partyHud.refresh();
    skillFx.refresh();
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

  function onPatternChanged() {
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
  var paused = false;      // 일시정지 창이 열려 있음
  var countdown = 0;       // 재개 카운트다운 남은 초 (0이면 없음)
  var shownCount = 0;      // 화면에 표시 중인 카운트 숫자 (바뀔 때만 DOM 갱신)
  var keyboard = null;

  function battleRunning() {
    return screen === 'battle' && !paused && countdown <= 0;
  }

  var loop = new POF.GameLoop(
    function update(scaledDt) {
      if (screen !== 'battle' || paused) return;
      if (countdown > 0) {
        countdown -= scaledDt;
        var n = countdown > 0 ? Math.ceil(countdown) : 0;
        if (n !== shownCount) {
          shownCount = n;
          ui.setCountdown(n);
        }
        if (countdown <= 0) {
          countdown = 0;
          ui.setPauseVisible(true);
          keyboard.enabled = true;
        }
        return;
      }
      combat.update(scaledDt);
      // 판정 기준 궤적이 바뀌었으면 입력 중이던 궤적을 비운다 (참조 비교, 할당 없음)
      var cur = combat.currentPattern();
      if (cur !== lastPattern) {
        lastPattern = cur;
        onPatternChanged();
      }
    },
    function render(realDt) {
      if (screen !== 'battle' && screen !== 'result') return; // 메뉴 화면에서는 캔버스를 그리지 않는다
      ctx.setTransform(renderScale, 0, 0, renderScale, 0, 0);
      fieldRenderer.render(ctx, realDt);
      fieldRenderer.renderHero(ctx, realDt);
      skillFx.renderField(ctx, realDt);
      fieldRenderer.renderFront(ctx, realDt);
      feverFx.renderField(ctx, realDt);
      gridRenderer.render(ctx);
      partyHud.render(ctx, realDt);
      skillFx.renderOverlay(ctx, realDt);
      feverFx.renderOverlay(ctx);
    },
    B.time.maxDeltaSec
  );

  // 노드 1개를 궤적에 반영하고 즉시 판정한다 (터치/키보드 공용). 궤적 변화가 없으면 STROKE_PROGRESS.
  function feedNode(node) {
    path.allowClose = combat.allowsClose(); // 닫힌 궤적은 보스 전용 (기획서 4.1)
    if (!path.tryAdd(node)) return POF.StageCombat.STROKE_PROGRESS;
    var result = combat.judgeStroke(path.nodes, path.length);
    if (result === POF.StageCombat.STROKE_PROGRESS) return result;
    strokeLocked = true;
    // 정타는 홀딩 중 궤적을 유지해 보여주고, 그 외에는 즉시 지운다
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
    flickSlot = -1;
    flickDone = false;
    combat.cancelHold();
    path.reset();
  }

  // 동료 스킬 상향 플릭 (기획서 4.4): 7번(1번 동료)·9번(2번 동료) 노드에서 시작한 터치는 바로 판정하지 않고 보류한다.
  // 위로 flickMinPx 이상 밀어 올리면 플릭(궤적 판정·Miss 없음), 옆·아래로 노드를 벗어나거나 그대로 떼면 일반 드로잉으로 처리한다.
  var flickSlot = -1;      // 보류 중인 플릭의 동료 슬롯 (-1: 보류 없음)
  var flickDone = false;   // 플릭 처리 후 릴리즈까지 입력 무시
  var flickX = 0;
  var flickY = 0;

  function flickSlotAt(x, y) {
    var nodes = B.input.skillNodes;
    var r = inputGrid.hitRadius;
    for (var s = 0; s < nodes.length && s < party.length; s++) {
      if (!party[s]) continue; // 빈 슬롯은 플릭 없음 (일반 드로잉)
      var dx = x - inputGrid.x[nodes[s]];
      var dy = y - inputGrid.y[nodes[s]];
      if (dx * dx + dy * dy <= r * r) return s;
    }
    return -1;
  }

  // 보류 중 이동 판정: 플릭이면 true (스킬 발동 시도), 일반 드로잉으로 넘기면 보류 해제 후 시작점부터 궤적 반영
  function updateFlick(x, y) {
    var up = flickY - y;
    var side = x - flickX;
    if (side < 0) side = -side;
    if (up >= B.skill.flickMinPx && up > side) {
      combat.useSkill(flickSlot);
      flickSlot = -1;
      flickDone = true;
      return;
    }
    var node = B.input.skillNodes[flickSlot];
    var dx = x - inputGrid.x[node];
    var dy = y - inputGrid.y[node];
    var r = inputGrid.hitRadius;
    // 위쪽(그리드 바깥)으로 아직 덜 밀어 올린 상태는 계속 보류
    if (dx * dx + dy * dy > r * r && !(up > side)) {
      flickSlot = -1;
      feedSegment(flickX, flickY, x, y);
    }
  }

  var input = new POF.PointerInput(canvas, {
    onDown: function (x, y) {
      if (y < botTop) return false; // 컨트롤 존에서만 드로잉 시작
      // 피버 중: 컨트롤 존 탭은 난타 1회 (드래그를 시작하지 않으므로 여러 손가락 연타 가능)
      if (combat.isFever()) {
        combat.feverTap();
        return false;
      }
      if (path.length > 0) return false; // 키보드 입력 중에는 터치/마우스 무시
      path.reset();
      strokeLocked = false;
      combat.cancelHold();
      drag.active = true;
      drag.x = x;
      drag.y = y;
      flickDone = false;
      flickSlot = flickSlotAt(x, y);
      if (flickSlot >= 0) {
        flickX = x;
        flickY = y;
      } else {
        feedSegment(x, y, x, y);
      }
      return true;
    },
    onMove: function (x, y) {
      if (!drag.active) return;
      if (flickDone) return;
      if (flickSlot >= 0) {
        updateFlick(x, y);
        drag.x = x;
        drag.y = y;
        return;
      }
      feedSegment(drag.x, drag.y, x, y);
      checkHoldLeave(x, y);
      drag.x = x;
      drag.y = y;
    },
    onUp: function (x, y) {
      if (!drag.active) return;
      if (flickDone) {
        endDrag();
        return;
      }
      if (flickSlot >= 0) {
        // 플릭 없이 뗌: 시작점부터 일반 드로잉으로 처리
        flickSlot = -1;
        feedSegment(flickX, flickY, x, y);
      } else {
        feedSegment(drag.x, drag.y, x, y);
      }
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
  var keyLockUntil = 0;

  keyboard = new POF.KeyboardInput(window, {
    onNodeDown: function (node, timeStamp, code) {
      updateKeyLabelMode(code);
      // 피버 중: 노드 키 아무거나 = 탭 1회
      if (combat.isFever()) {
        combat.feverTap();
        return;
      }
      if (drag.active) return; // 터치/마우스 드로잉 중에는 무시
      if (timeStamp < keyLockUntil) return;
      if (strokeLocked) endDrag(); // 직전 판정이 끝난 상태면 홀딩을 취소하고 새 궤적 시작
      if (feedNode(node) === POF.StageCombat.STROKE_MISS) {
        keyLockUntil = timeStamp + B.input.keyMissLockMs;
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
      if (slot >= party.length || !party[slot]) return;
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

  // 전투 시작 (편성 화면 출전 / 결과 화면 재시도)
  // 피로도가 클리어 소모량보다 적으면 출전하지 않는다 (MenuUI가 안내)
  function startBattle(stageIndex) {
    if (!save.canStartStage()) {
      ui.showToast('피로도가 부족합니다. + 버튼으로 회복하세요');
      return;
    }
    endDrag();
    battleKills = 0;
    applyParty();
    combat.setEquipStats(POF.Equipment.sum(EQ, save.data.equipped, equipStats));
    currentStage = stageIndex;
    paused = false;
    countdown = 0;
    shownCount = 0;
    lastPattern = null;
    combat.startStage(stageIndex);
    ui.show('battle');
    keyboard.enabled = true;
  }

  function openPause() {
    if (screen !== 'battle' || paused) return;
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
    equip: EQ,
    outgame: OG,
    baseStats: { maxHp: B.combat.playerMaxHp, attack: B.combat.baseAttack, crit: B.combat.critChance, energyEff: B.combo.energyEfficiency },
    handlers: {
      onScreenChange: function (name) {
        screen = name;
        if (name !== 'battle') {
          paused = false;
          countdown = 0;
          endDrag();
          keyboard.enabled = false;
        }
      },
      onStartBattle: startBattle,
      onRetry: function () { startBattle(currentStage); },
      onPause: openPause,
      onResume: function () {
        paused = false;
        countdown = B.ui.resumeCountdownSec;
        shownCount = 0;
        ui.setPauseVisible(false);
      },
      onAbandon: function () {
        save.addQuestProgress('kill', battleKills);
        battleKills = 0;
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
      onReset: function () { save.reset(); }
    }
  });

  bus.on(POF.Events.MONSTER_KILLED, function () {
    if (screen === 'battle') battleKills++;
  });

  // 클리어/패배 연출이 끝나면 결과 화면
  // 클리어: 기록 저장, 피로도 소모, Gem 보상, 아티팩트 1개 획득, 퀘스트 진행 / 패배: 처치 수만 퀘스트 반영
  bus.on(POF.Events.STAGE_RESULT, function (stageIndex, cleared, timeSec) {
    if (screen !== 'battle') return;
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
        loot = POF.Equipment.rollDrop(EQ, save.newUid(), Math.random);
        save.addItem(loot);
      }
    }
    ui.showResult({ stageIndex: stageIndex, cleared: cleared, timeSec: timeSec, newBest: newBest, abandoned: false, loot: loot, lootFull: lootFull,
      gem: gem, staminaCost: cleared ? OG.stamina.clearCost : 0 });
  });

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

  resize();
  ui.show('lobby');
  loop.start();
})(window.POF = window.POF || {});
