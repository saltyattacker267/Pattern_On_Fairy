// 아웃게임 메뉴 화면 (DOM, 게임 화면 #frame 위에 겹침)
// 흐름 (2026-12-13 사용자 결정): 로비 → 일반 전투 → 스테이지 선택 → 편성 → 전투 → 결과 → (확인) 스테이지 선택 / (한 번 더·재시도) 전투
// - 전투를 제외한 모든 화면에 HOME 버튼 (로비로 바로 복귀). 전투 화면에는 일시정지 버튼 → 진행(카운트다운 후 재개) / 포기
// - 로비 메뉴: 계정 이름, 일반 전투, 무한 전투, 캐릭터(도감), 아티팩트, 소환, 퀘스트, 설정
//   무한 전투는 편성 화면으로 바로 들어간다 (피로도 소모 없음, 시즌 보상만 있음, 기획서 6.6).
// - 재화 표시줄(피로도 + 회복 버튼, Gem): 전투 화면을 제외한 모든 화면 (2026-12-13 사용자 결정)
// - 소환(페어리 + 아티팩트 통합), 퀘스트(일일·주간)
// - 아티팩트 화면(계정 공용 장비): 슬롯 5개 + 능력치 합계 + 인벤토리. 아티팩트를 누르면 능력치 창 → 장착(같은 슬롯 맞교체) / 판매
// - 결과 화면: 클리어 시 획득 아티팩트 아이콘, 누르면 능력치 창
// - 크기 단위: 게임 논리 해상도(540 x 960) 1px = CSS 변수 --u (main.js resize에서 갱신)
// 메뉴는 게임 로직을 직접 건드리지 않고 handlers 콜백으로만 main.js에 알린다.
// 화면 전환 때만 DOM을 다시 만든다 (프레임마다 갱신하지 않음).
(function (POF) {
  'use strict';

  var HERO_ID = 'hero';        // 도감의 주인공 항목 (동료 목록에는 없다)
  var HERO_COLOR = '#7FE7FF';

  var CUTIN_ASPECT = 2400 / 1792;  // 컷인 일러스트 세로/가로 비율 (초상화 크롭 계산용)
  var TOAST_MS = 1600;
  var DEFEAT_LINES = [
    '아티팩트를 바꾸면 더 오래 버틸 수 있어요. 다시 도전해 볼까요?',
    '동료 편성을 바꾸면 새로운 길이 보일지도 몰라요!',
    '조금만 더 강해지면 이길 수 있어요. 아티팩트를 점검해 보세요!'
  ];
  // 무한 전투는 패배가 아니라 기록 도전이다 (2026-12-27 사용자 요청)
  var ENDLESS_LINES = [
    '멋진 도전이었어요! 다음에는 더 멀리 갈 수 있을 거예요.',
    '여기까지 정말 잘 버텼어요. 다음 도전이 벌써 기대돼요!',
    '아티팩트와 동료 편성을 바꾸면 더 오래 버틸 수 있어요.'
  ];
  var GRADE_ORDER = [['normal', '일반'], ['armored', '중갑'], ['assault', '강습'], ['assassin', '암살'], ['boss', '보스']];
  var ENDLESS_ABANDON_LINE = '오늘은 여기까지! 준비되면 언제든 다시 도전하세요.';
  var ABANDON_LINE = '전투를 포기했습니다. 준비를 마치고 다시 도전해 보세요!';

  // opts: { save, stages, bosses, catalog, partnerList, partySlots, progress, assets, equip, baseStats, handlers }
  // opts.uiSkin: 메뉴 UI 부품 이미지 (config/balance.js uiSkin)
  // opts.outgame: 재화·피로도·퀘스트·소환 데이터 (config/outgame.js)
  // opts.help, opts.helpOpts: 도움말 내용(config/help.js)과 키 표시·밸런스 값 (ui/HelpWindow.js)
  // handlers: { onScreenChange(name), onStartBattle(stageIndex), onStartEndless(), onRetry(), onPause(), onResume(), onAbandon(),
  //             getKeyLabelMode(), onKeyLabelChange(mode), onSoundChange(), onReset() }
  function MenuUI(root, opts) {
    this.root = root;
    this.o = opts;
    this.h = opts.handlers;
    this.screen = '';
    this.stageIndex = 0;     // 선택한 스테이지
    this.endless = false;    // 편성 화면을 무한 전투로 들어왔는지
    this.partySel = 0;       // 편성 화면에서 선택한 슬롯
    this.codexSel = 0;       // 도감에서 선택한 캐릭터 (0: 주인공, 1부터 catalog 순서)
    this._toastTimer = 0;
    this._sellMode = false;  // 아티팩트 선택 판매 모드
    this._sellSel = {};      // 선택 판매: 인벤토리 인덱스 -> true
    this._lastSummon = null; // 마지막 소환 결과
    this._revealAnim = false; // 소환 결과 칸 등장 애니메이션 (연출 직후 한 번)
    this._res = null;        // 재화 표시줄 요소 (화면마다 다시 만든다)
    this._catalogById = {};
    for (var i = 0; i < opts.catalog.length; i++) this._catalogById[opts.catalog[i].id] = opts.catalog[i];

    applySkin(root, opts.uiSkin);
    this.layer = el('div', 'ui-layer');
    this.modal = el('div', 'ui-modal hidden');
    this.countdown = el('div', 'ui-countdown hidden');
    this.toast = el('div', 'ui-toast hidden');
    root.appendChild(this.layer);
    root.appendChild(this.countdown);
    this.summonFx = new POF.SummonFx(root);
    this.screenFx = new POF.ScreenFx();
    this.portraitFit = new POF.PortraitFit(opts.assets.portraitFitPx);
    root.appendChild(this.modal);
    root.appendChild(this.toast);

    // 피로도 회복 타이머 표시 갱신 (메뉴 화면 전용, 게임 루프와 무관)
    var self = this;
    setInterval(function () { self._updateRes(); }, 1000);
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) setText(e, text);
    return e;
  }

  // 글자 넣기. ⚡·💎는 아이콘 이미지로 바꿀 수 있게 따로 감싼다 (이미지가 없으면 글자 그대로 보임)
  function setText(e, text) {
    var parts = String(text).split(/(⚡|💎)/);
    if (parts.length === 1) {
      e.textContent = text;
      return;
    }
    for (var i = 0; i < parts.length; i++) {
      if (parts[i] === '⚡' || parts[i] === '💎') {
        var ic = document.createElement('span');
        ic.className = 'ui-ico ' + (parts[i] === '⚡' ? 'ui-ico-stamina' : 'ui-ico-gem');
        ic.textContent = parts[i];
        e.appendChild(ic);
      } else if (parts[i]) {
        e.appendChild(document.createTextNode(parts[i]));
      }
    }
  }

  // UI 부품 이미지 적용: 불러온 부품만 root에 클래스 sk-[부품]을 붙인다 (모양은 css/style.css)
  function applySkin(root, skin) {
    if (!skin) return;
    for (var name in skin.parts) {
      if (skin.parts.hasOwnProperty(name)) loadSkinPart(root, name, skin.parts[name], skin.prefix + name + skin.ext);
    }
  }

  function loadSkinPart(root, name, part, path) {
    var img = new Image();
    img.onload = function () {
      var key = '--sk-' + name;
      root.style.setProperty(key, 'url("' + img.src + '")');
      if (part.slice) {
        root.style.setProperty(key + '-slice', part.slice);
        root.style.setProperty(key + '-w', part.width);
        root.style.setProperty(key + '-ws', part.widthSmall || part.width);
      }
      root.classList.add('sk-' + name);
    };
    img.src = path;
  }

  function button(cls, text, onClick) {
    var b = el('button', 'ui-btn ' + (cls || ''), text);
    b.type = 'button';
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      onClick(e);
    });
    return b;
  }

  // 알림 빨간 점. 요소를 그대로 돌려준다
  function withDot(e, on) {
    if (on) {
      e.classList.add('ui-has-dot');
      e.appendChild(el('span', 'ui-dot'));
    }
    return e;
  }

  function clearDot(e) {
    var d = e.querySelector('.ui-dot');
    if (d) e.removeChild(d);
  }

  function stars(grade) {
    var s = '';
    for (var i = 0; i < grade; i++) s += '★';
    return s;
  }

  function formatTime(sec) {
    return sec.toFixed(1) + '초';
  }

  // 무한 전투 시간: 1분부터는 분·초로 (15분 52초)
  function formatLongTime(sec) {
    if (sec < 60) return formatTime(sec);
    return Math.floor(sec / 60) + '분 ' + Math.floor(sec % 60) + '초';
  }

  // 등급과 속성. 주인공은 등급이 없다
  function gradeText(c) {
    return c.id === HERO_ID ? '주인공' : stars(c.grade) + '  ' + c.element;
  }

  // 컷인 일러스트 얼굴 크롭 초상화 (정사각형 상자, zoom: 상자 폭 대비 이미지 폭 배율)
  MenuUI.prototype._portrait = function (id, cls, zoom) {
    var a = this.o.assets;
    var pd = this.o.partnerList[id];
    var card = id === HERO_ID ? this.o.heroCard : pd && pd.card;
    var cx = card ? card.cx : 0.5;
    var fy = card ? card.faceY : 0.22;
    var z = zoom || 2.6;
    var hz = z * CUTIN_ASPECT;
    var px = Math.max(0, Math.min(100, (cx * z - 0.5) / (z - 1) * 100));
    var py = Math.max(0, Math.min(100, (fy * hz - 0.5) / (hz - 1) * 100));
    var d = el('div', 'ui-portrait ' + (cls || ''));
    var src = a.portraitPrefix + id + a.ext;
    d.style.backgroundImage = 'url("' + src + '")';
    d.style.backgroundSize = (z * 100) + '% auto';
    d.style.backgroundPosition = px + '% ' + py + '%';
    this.portraitFit.add(d, src, z, px, py);
    return d;
  };

  // 전신 일러스트 (자르지 않고 상자 안에 맞춘다). large: 크게 보기는 원본, 나머지는 줄인 그림
  MenuUI.prototype._fullArt = function (id, cls, large) {
    var a = this.o.assets;
    var d = el('div', 'ui-fullart ' + (cls || ''));
    var original = id === HERO_ID ? a.heroCutin : a.partnerCutinPrefix + id + a.ext;
    d.style.backgroundImage = 'url("' + (large ? original : a.portraitPrefix + id + a.ext) + '")';
    return d;
  };

  // 전신 일러스트 크게 보기 (아무 곳이나 누르면 닫힌다)
  MenuUI.prototype._openFullArt = function (c, owned) {
    var self = this;
    var m = this.modal;
    m.textContent = '';
    var view = el('div', 'ui-fullart-view');
    view.appendChild(this._fullArt(c.id, owned ? '' : 'unowned', true));
    var name = el('div', 'ui-fullart-name', c.name);
    name.style.color = c.color;
    view.appendChild(name);
    view.appendChild(el('div', 'ui-grade', gradeText(c)));
    view.appendChild(el('div', 'ui-hint', '화면을 누르면 닫힙니다'));
    view.addEventListener('click', function () { self._closeModal(); });
    m.appendChild(view);
    m.classList.remove('hidden');
  };

  // 공통 머리줄: HOME 버튼 + 제목 (+ 오른쪽 요소)
  MenuUI.prototype._header = function (title, right) {
    var self = this;
    var bar = el('div', 'ui-header');
    bar.appendChild(button('ui-home', 'HOME', function () { self.show('lobby'); }));
    bar.appendChild(el('div', 'ui-title', title));
    bar.appendChild(right || this._resBar());
    return bar;
  };

  MenuUI.prototype.showToast = function (text) {
    var t = this.toast;
    t.textContent = text;
    t.classList.remove('hidden');
    if (this._toastTimer) clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(function () { t.classList.add('hidden'); }, TOAST_MS);
  };

  MenuUI.prototype._closeModal = function () {
    this.modal.classList.add('hidden');
    this.modal.textContent = '';
  };

  // 확인 창 (buttons: [{ text, cls, onClick }])
  MenuUI.prototype._openModal = function (title, message, buttons) {
    var self = this;
    var m = this.modal;
    m.textContent = '';
    var box = el('div', 'ui-modal-box');
    box.appendChild(el('div', 'ui-modal-title', title));
    if (message) box.appendChild(el('div', 'ui-modal-msg', message));
    var row = el('div', 'ui-row');
    for (var i = 0; i < buttons.length; i++) {
      (function (b) {
        row.appendChild(button(b.cls, b.text, function () {
          self._closeModal();
          b.onClick();
        }));
      })(buttons[i]);
    }
    box.appendChild(row);
    m.appendChild(box);
    m.classList.remove('hidden');
  };

  // 도움말 창 (로비·설정 공용): 위에 탭, 가운데 스크롤 내용, 아래 닫기
  // onClose: 닫은 뒤 할 일 (일시정지에서 열었으면 일시정지 창으로 돌아간다)
  MenuUI.prototype.openHelp = function (onClose) {
    var self = this;
    var help = this.o.help;
    var m = this.modal;
    m.textContent = '';
    var box = el('div', 'ui-modal-box ui-help-box');
    box.appendChild(el('div', 'ui-modal-title', '도움말'));
    var tabRow = el('div', 'ui-row');
    var body = el('div', 'ui-scroll');
    var tabs = [];
    function select(index) {
      for (var t = 0; t < tabs.length; t++) tabs[t].classList.toggle('ui-primary', t === index);
      body.textContent = '';
      body.appendChild(POF.HelpWindow.buildTab(help.tabs[index], help, self.o.helpOpts));
      body.scrollTop = 0;
    }
    for (var i = 0; i < help.tabs.length; i++) {
      (function (index) {
        var b = button('', help.tabs[index].name, function () { select(index); });
        tabs.push(b);
        tabRow.appendChild(b);
      })(i);
    }
    box.appendChild(tabRow);
    box.appendChild(body);
    box.appendChild(button('', '닫기', function () {
      self._closeModal();
      if (onClose) onClose();
    }));
    select(POF.HelpWindow.defaultTab(help));
    m.appendChild(box);
    m.classList.remove('hidden');
  };

  // 피버 도움말만 따로 (무한 전투 첫 진입). 닫으면 onClose
  MenuUI.prototype.openFeverHelp = function (onClose) {
    var self = this;
    var help = this.o.help;
    var tab = null;
    for (var i = 0; i < help.tabs.length; i++) if (help.tabs[i].id === help.feverTab) tab = help.tabs[i];
    var m = this.modal;
    m.textContent = '';
    var box = el('div', 'ui-modal-box ui-help-box');
    box.appendChild(el('div', 'ui-modal-title', '무한 전투의 피버'));
    var body = el('div', 'ui-scroll');
    body.appendChild(POF.HelpWindow.buildTab(tab, help, this.o.helpOpts));
    box.appendChild(body);
    box.appendChild(el('div', 'ui-hint', '로비의 도움말에서 다시 볼 수 있습니다.'));
    box.appendChild(button('ui-primary', '전투 시작', function () {
      self._closeModal();
      onClose();
    }));
    m.appendChild(box);
    m.classList.remove('hidden');
  };

  // 아티팩트 아이콘 (부위 그림 + 등급 색 테두리와 바탕). onClick이 있으면 누를 수 있다
  MenuUI.prototype._equipIcon = function (item, cls, onClick) {
    var eq = this.o.equip;
    var grade = eq.grades[item.grade];
    var part = eq.parts[item.part];
    var src = eq.iconPrefix + part.id + '.png';
    var d = el('div', 'ui-equip-icon ' + (cls || ''));
    d.style.borderColor = grade.color;
    d.style.background = 'radial-gradient(circle, ' + grade.bg[0] + ', ' + grade.bg[1] + ' 75%)';
    var pic = el('div', 'ui-equip-pic');
    pic.style.backgroundImage = 'url("' + src + '")';
    pic.style.backgroundSize = part.iconScale * 100 + '% auto';
    this.portraitFit.add(pic, src, part.iconScale, 50, 50);
    d.appendChild(pic);
    if (onClick) d.addEventListener('click', function (e) {
      e.stopPropagation();
      onClick();
    });
    return d;
  };

  // 아티팩트 능력치 줄 목록 (주옵션 + 부옵션)
  MenuUI.prototype._itemStats = function (item) {
    var eq = this.o.equip;
    var box = el('div', 'ui-item-stats');
    var mainStat = eq.parts[item.part].main;
    box.appendChild(el('div', 'ui-item-main', eq.stats[mainStat].name + '  ' + POF.Equipment.formatStat(eq, mainStat, item.main)));
    if (item.subs.length === 0) box.appendChild(el('div', 'ui-item-sub ui-item-none', '부옵션 없음'));
    for (var i = 0; i < item.subs.length; i++) {
      var sb = item.subs[i];
      box.appendChild(el('div', 'ui-item-sub', eq.stats[sb.stat].name + '  ' + POF.Equipment.formatStat(eq, sb.stat, sb.value)));
    }
    return box;
  };

  // 아티팩트 한 개의 카드 (아이콘·이름·능력치). label: 카드 위 꼬리표 (비교할 때만), note: 이름 아래 작은 글
  MenuUI.prototype._itemCard = function (item, label, note, cls) {
    var eq = this.o.equip;
    var card = el('div', 'ui-item-card ' + (cls || ''));
    if (label) card.appendChild(el('div', 'ui-item-label', label));
    var head = el('div', 'ui-item-head');
    head.appendChild(this._equipIcon(item, 'ui-item-icon'));
    var title = el('div', 'ui-item-title');
    var name = el('div', 'ui-item-name', POF.Equipment.name(eq, item));
    name.style.color = eq.grades[item.grade].color;
    title.appendChild(name);
    if (note) title.appendChild(el('div', 'ui-item-sell', note));
    if (label) title.appendChild(this._itemStats(item)); // 비교할 때는 두 장이 들어가게 이름 바로 아래에 붙인다
    head.appendChild(title);
    card.appendChild(head);
    if (!label) card.appendChild(this._itemStats(item));
    return card;
  };

  // 바꿔 장착하면 달라지는 능력치 (오르면 초록 ▲, 내리면 빨강 ▼)
  MenuUI.prototype._itemDiff = function (from, to) {
    var eq = this.o.equip;
    var box = el('div', 'ui-item-diff');
    box.appendChild(el('div', 'ui-item-diff-title', '바꿔 장착하면'));
    var list = POF.Equipment.diff(eq, from, to);
    if (list.length === 0) box.appendChild(el('div', 'ui-item-diff-same', '달라지는 능력치가 없습니다'));
    for (var i = 0; i < list.length; i++) {
      var d = list[i];
      var row = el('div', 'ui-item-diff-row ' + (d.delta > 0 ? 'up' : 'down'));
      row.appendChild(el('span', 'ui-item-diff-name', eq.stats[d.stat].name));
      row.appendChild(el('span', 'ui-item-diff-value', POF.Equipment.formatStat(eq, d.stat, d.from) + ' → ' + POF.Equipment.formatStat(eq, d.stat, d.to)));
      row.appendChild(el('span', 'ui-item-diff-delta', (d.delta > 0 ? '▲ ' : '▼ ') + POF.Equipment.formatStat(eq, d.stat, Math.abs(d.delta)).slice(1)));
      box.appendChild(row);
    }
    return box;
  };

  // 아티팩트 능력치 창 (compare: 장착 중인 아티팩트, buttons: [{ text, cls, onClick }])
  // compare가 있으면 위에 장착 중, 아래에 선택한 아티팩트, 그 밑에 달라지는 능력치 (2026-12-27 사용자 요청)
  MenuUI.prototype._openItemModal = function (item, compare, buttons) {
    var self = this;
    var eq = this.o.equip;
    var m = this.modal;
    m.textContent = '';
    var box = el('div', 'ui-modal-box ui-item-box');
    var price = '판매가 💎 ' + eq.grades[item.grade].sellGem;
    if (compare) {
      box.appendChild(this._itemCard(compare, '장착 중', '', 'equipped'));
      box.appendChild(this._itemCard(item, '선택한 아티팩트', price, 'selected'));
      box.appendChild(this._itemDiff(compare, item));
    } else {
      box.appendChild(this._itemCard(item, '', price));
    }
    var row = el('div', 'ui-row');
    for (var i = 0; i < buttons.length; i++) {
      (function (b) {
        row.appendChild(button(b.cls, b.text, function () {
          self._closeModal();
          b.onClick();
        }));
      })(buttons[i]);
    }
    box.appendChild(row);
    m.appendChild(box);
    m.classList.remove('hidden');
  };

  MenuUI.prototype._buildEquip = function (L) {
    var self = this;
    var o = this.o;
    var eq = o.equip;
    var d = o.save.data;
    L.appendChild(this._header('아티팩트'));

    // 장착 슬롯 (슬롯 순)
    var slots = el('div', 'ui-equip-slots');
    for (var p = 0; p < eq.parts.length; p++) {
      (function (item) {
        var cell = el('div', 'ui-equip-slot');
        cell.appendChild(self._equipIcon(item, '', function () {
          self._openItemModal(item, null, [{ text: '닫기', cls: '', onClick: function () {} }]);
        }));
        cell.appendChild(el('div', 'ui-equip-part', eq.parts[item.part].name));
        slots.appendChild(cell);
      })(d.equipped[p]);
    }
    L.appendChild(slots);

    // 능력치 합계 (기본 + 아티팩트)
    var bonus = POF.Equipment.sum(eq, d.equipped, {});
    var stats = el('div', 'ui-equip-stats');
    for (var k = 0; k < eq.statOrder.length; k++) {
      var st = eq.statOrder[k];
      var total = o.baseStats[st] + bonus[st];
      var text = eq.stats[st].pct ? Math.round(total * 100) + '%' : String(Math.round(total));
      var line = el('div', 'ui-equip-stat');
      line.appendChild(el('span', 'ui-equip-stat-name', eq.stats[st].name));
      line.appendChild(el('span', 'ui-equip-stat-value', text));
      stats.appendChild(line);
    }
    L.appendChild(stats);

    // 인벤토리 머리줄: 개수 + 일괄 판매 / 선택 판매
    var invHead = el('div', 'ui-inv-head');
    invHead.appendChild(el('div', 'ui-set-title', '인벤토리  ' + d.inventory.length + ' / ' + eq.inventoryMax));
    if (!this._sellMode) {
      invHead.appendChild(button('ui-small', '확률', function () { self._openDropRates(); }));
      invHead.appendChild(button('ui-small', '일괄 판매', function () { self._openBulkSell(); }));
      invHead.appendChild(button('ui-small', '선택 판매', function () {
        self._sellMode = true;
        self._sellSel = {};
        self.show('equip');
      }));
    }
    L.appendChild(invHead);

    var grid = el('div', 'ui-scroll ui-equip-grid');
    if (d.inventory.length === 0) grid.appendChild(el('div', 'ui-hint ui-equip-empty', '스테이지 클리어나 소환으로 아티팩트를 얻을 수 있습니다.'));
    for (var i = 0; i < d.inventory.length; i++) {
      (function (idx) {
        var item = d.inventory[idx];
        var picked = self._sellMode && self._sellSel[idx];
        var icon = self._equipIcon(item, picked ? 'picked' : '', function () {
          if (self._sellMode) {
            if (self._sellSel[idx]) delete self._sellSel[idx];
            else self._sellSel[idx] = true;
            self.show('equip');
            return;
          }
          o.save.seeItem(item);
          clearDot(icon);
          self._openItemModal(item, d.equipped[item.part], [
            { text: '판매 +' + eq.grades[item.grade].sellGem + '💎', cls: 'ui-danger', onClick: function () {
              var g = o.save.sell(idx);
              self.show('equip');
              self.showToast(g + ' Gem을 받았습니다');
            } },
            { text: '닫기', cls: '', onClick: function () {} },
            { text: '장착', cls: 'ui-primary', onClick: function () {
              o.save.equip(idx);
              self.show('equip');
              self.showToast(POF.Equipment.name(eq, item) + ' 장착');
            } }
          ]);
        });
        grid.appendChild(withDot(icon, item.isNew));
      })(i);
    }
    L.appendChild(grid);

    // 선택 판매 모드 아래줄
    if (this._sellMode) {
      var sel = this._selectedIndices();
      var foot = el('div', 'ui-row ui-footer');
      foot.appendChild(button('', '취소', function () {
        self._sellMode = false;
        self._sellSel = {};
        self.show('equip');
      }));
      foot.appendChild(button('ui-danger', sel.length + '개 판매 +' + o.save.sellValue(sel) + '💎', function () {
        if (sel.length === 0) {
          self.showToast('판매할 아티팩트를 고르세요');
          return;
        }
        self._confirmSell(sel);
      }));
      L.appendChild(foot);
    }
  };

  MenuUI.prototype._selectedIndices = function () {
    var out = [];
    for (var k in this._sellSel) {
      if (this._sellSel.hasOwnProperty(k)) out.push(parseInt(k, 10));
    }
    return out;
  };

  // 판매 확인 창 (영웅 이상이 섞여 있으면 문구로 알린다)
  MenuUI.prototype._confirmSell = function (indices) {
    var self = this;
    var save = this.o.save;
    var rare = 0;
    for (var i = 0; i < indices.length; i++) {
      if (save.data.inventory[indices[i]].grade >= 2) rare++;
    }
    var msg = indices.length + '개를 판매하고 ' + save.sellValue(indices) + ' Gem을 받습니다.' + (rare > 0 ? ' (영웅 이상 ' + rare + '개 포함)' : '');
    this._openModal('판매', msg, [
      { text: '취소', cls: '', onClick: function () {} },
      { text: '판매', cls: 'ui-danger', onClick: function () {
        var g = save.sellMany(indices);
        self._sellMode = false;
        self._sellSel = {};
        self.show('equip');
        self.showToast(g + ' Gem을 받았습니다');
      } }
    ]);
  };

  // 등급 이하 일괄 판매 (희귀 이하 / 영웅 이하)
  MenuUI.prototype._openBulkSell = function () {
    var self = this;
    var save = this.o.save;
    var eq = this.o.equip;
    var btns = [];
    for (var g = 1; g <= 2; g++) {
      (function (grade) {
        var idx = save.indicesAtOrBelow(grade);
        btns.push({ text: eq.grades[grade].name + ' 이하 ' + idx.length + '개', cls: 'ui-danger', onClick: function () {
          if (idx.length === 0) {
            self.showToast('판매할 아티팩트가 없습니다');
            return;
          }
          self._confirmSell(idx);
        } });
      })(g);
    }
    btns.push({ text: '취소', cls: '', onClick: function () {} });
    this._openModal('일괄 판매', '선택한 등급 이하의 인벤토리 아티팩트를 모두 판매합니다. (장착 중인 아티팩트 제외)', btns);
  };

  // 표 만들기. head: 머리글 목록, rows: 줄마다 칸 목록 (글자 또는 { text, color })
  function tableOf(cls, head, rows) {
    function line(tag, cells) {
      var tr = el('tr', '');
      for (var c = 0; c < cells.length; c++) {
        var isObj = typeof cells[c] === 'object';
        var td = el(tag, '', isObj ? cells[c].text : cells[c]);
        if (isObj && cells[c].color) td.style.color = cells[c].color;
        tr.appendChild(td);
      }
      return tr;
    }
    var t = el('table', 'ui-table ' + cls);
    var th = el('thead', '');
    th.appendChild(line('th', head));
    t.appendChild(th);
    var tb = el('tbody', '');
    for (var r = 0; r < rows.length; r++) tb.appendChild(line('td', rows[r]));
    t.appendChild(tb);
    return t;
  }

  // 표를 담은 창 (제목, 안내 문구, 표, 아래 버튼 줄). foot이 없으면 닫기만 둔다
  MenuUI.prototype._openTableModal = function (title, notes, table, foot) {
    var self = this;
    var m = this.modal;
    m.textContent = '';
    var box = el('div', 'ui-modal-box ui-table-box');
    box.appendChild(el('div', 'ui-modal-title', title));
    for (var i = 0; i < notes.length; i++) box.appendChild(el('div', 'ui-hint', notes[i]));
    var body = el('div', 'ui-scroll');
    body.appendChild(table);
    box.appendChild(body);
    if (foot) box.appendChild(foot);
    var row = el('div', 'ui-row');
    row.appendChild(button('ui-primary', '닫기', function () { self._closeModal(); }));
    box.appendChild(row);
    m.appendChild(box);
    m.classList.remove('hidden');
  };

  // 확률 표시 (소수점 둘째 자리까지, 0은 '없음')
  function rateText(v) {
    return v > 0 ? Math.round(v * 100) / 100 + '%' : '없음';
  }

  // 아티팩트 확률 창: 스테이지별 등급 확률 + 소환 1회 확률
  MenuUI.prototype._openDropRates = function () {
    var eq = this.o.equip;
    var table = POF.Equipment.dropTable(eq);
    var head = ['획득처'];
    var rows = [];
    var g;
    for (g = 1; g < eq.grades.length; g++) head.push({ text: eq.grades[g].name, color: eq.grades[g].color });
    for (var s = 0; s < table.length; s++) {
      var row = [(s + 1) + '스테이지'];
      for (g = 1; g < eq.grades.length; g++) row.push(rateText(table[s][g]));
      rows.push(row);
    }
    var sum = ['소환 1회'];
    var st = POF.Summon.table(this.o.outgame.summon);
    for (g = 1; g < eq.grades.length; g++) {
      var w = 0;
      for (var i = 0; i < st.length; i++) if (st[i].kind === 'artifact' && st[i].grade === g) w += st[i].weight;
      sum.push(rateText(w));
    }
    rows.push(sum);
    this._openTableModal('아티팩트 획득 확률', ['스테이지를 클리어할 때마다 아티팩트 1개를 얻습니다.', '부위는 모두 같은 확률이며, 소환의 나머지는 동료입니다.'],
      tableOf('ui-table-rates', head, rows));
  };

  // 소환 확률 창: 등급별 합계와 하나하나의 확률
  MenuUI.prototype._openSummonRates = function () {
    var o = this.o;
    var sc = o.outgame.summon;
    var st = POF.Summon.table(sc);
    var rows = [];
    for (var i = 0; i < st.length; i++) {
      var t = st[i];
      var names = [];
      var k;
      var color = '';
      if (t.kind === 'partner') {
        for (k = 0; k < o.catalog.length; k++) if (o.catalog[k].grade === t.grade) names.push(o.catalog[k].name);
        color = t.grade === 5 ? '#FFD86B' : '#D9B8FF';
      } else {
        for (k = 0; k < o.equip.parts.length; k++) names.push(o.equip.parts[k].name);
        color = o.equip.grades[t.grade].color;
      }
      rows.push([{ text: t.kind === 'partner' ? t.grade + '성 동료' : o.equip.grades[t.grade].name + ' 아티팩트', color: color },
        names.join(', '), rateText(t.weight), rateText(t.weight / names.length)]);
    }
    this._openTableModal('소환 확률', ['10회 소환 시 4성 이상 동료 1명 확정', sc.pity + '회 안에 5성 동료 1명 확정'],
      tableOf('ui-table-summon', ['등급', '나오는 것', '확률', '하나당'], rows));
  };

  // 소환 기록 창 (최신 순, 한 쪽에 logPerPage개). 좌우 화살표로 넘긴다
  MenuUI.prototype._openSummonLog = function (page) {
    var self = this;
    var o = this.o;
    var log = o.save.data.summonLog;
    var per = o.outgame.summon.logPerPage;
    var pages = Math.max(1, Math.ceil(log.length / per));
    var rows = [];
    for (var i = page * per; i < log.length && i < (page + 1) * per; i++) {
      var r = log[i];
      var c = r.k === 'partner' ? this._catalogById[r.id] : null;
      var name = r.k === 'partner' ? { text: r.g + '성 ' + (c ? c.name : r.id), color: r.g === 5 ? '#FFD86B' : '#D9B8FF' } :
        { text: o.equip.grades[r.g].name + ' ' + o.equip.parts[r.id].name, color: o.equip.grades[r.g].color };
      rows.push([r.k === 'partner' ? '동료' : '아티팩트', name, formatDate(r.t)]);
    }
    // 마지막 쪽도 같은 크기로 두어 화살표 자리가 움직이지 않게 한다
    while (pages > 1 && rows.length < per) rows.push(['', '', '']);
    var foot = el('div', 'ui-pager');
    var prev = button('ui-small ui-page-btn ui-page-prev', '‹', function () { self._openSummonLog(page - 1); });
    var next = button('ui-small ui-page-btn', '›', function () { self._openSummonLog(page + 1); });
    prev.disabled = page <= 0;
    next.disabled = page >= pages - 1;
    prev.setAttribute('aria-label', '이전 쪽');
    next.setAttribute('aria-label', '다음 쪽');
    foot.appendChild(prev);
    foot.appendChild(el('span', 'ui-page-num', (page + 1) + ' / ' + pages));
    foot.appendChild(next);
    this._openTableModal('소환 기록', [rows.length ? '최근 ' + o.outgame.summon.logMax + '개까지 보관합니다.' : '아직 소환 기록이 없습니다.'],
      tableOf('ui-table-log', ['유형', '이름', '시간'], rows), foot);
  };

  // ----- 소환 (페어리 + 아티팩트 통합, 기획서 2.2) -----
  MenuUI.prototype._buildSummon = function (L) {
    var self = this;
    var o = this.o;
    var sc = o.outgame.summon;
    L.appendChild(this._header('소환'));

    var tools = el('div', 'ui-summon-tools');
    tools.appendChild(button('ui-small', '확률', function () { self._openSummonRates(); }));
    tools.appendChild(button('ui-small', '소환 기록', function () { self._openSummonLog(0); }));
    L.appendChild(tools);

    // 소환 배너: 동료 컷인을 나란히 세운다 (틀 이미지가 있을 때만 보인다)
    // 상반신이 보이게 확대해서 옆 동료와 조금 겹친다 (2027-01-01 사용자 결정)
    var banner = el('div', 'ui-summon-banner');
    var figs = el('div', 'ui-summon-figs');
    var sf = o.uiSkin.summonFace;
    for (var b = 0; b < o.uiSkin.summonBanner.length; b++) {
      var figId = o.uiSkin.summonBanner[b];
      var figSrc = o.assets.portraitPrefix + figId + o.assets.ext;
      var fig = el('div', 'ui-summon-fig');
      var art = el('div', 'ui-summon-art');
      // 얼굴 크기와 높이를 모두 같게 맞춘다 (2027-01-01 사용자 요청). 위치는 모두 칸 폭의 비율, top만 칸 높이의 비율
      var face = o.partnerList[figId].face;
      var artZoom = sf.zoom[figId] || 1.5;
      art.style.width = artZoom * 100 + '%';
      art.style.height = 'auto';
      art.style.aspectRatio = '1 / ' + CUTIN_ASPECT;
      art.style.left = (0.5 + (sf.shiftX[figId] || 0) - face.x * artZoom) * 100 + '%';
      art.style.top = sf.y * 100 + '%';
      art.style.marginTop = -face.y * CUTIN_ASPECT * artZoom * 100 + '%';
      art.style.backgroundImage = 'url("' + figSrc + '")';
      this.portraitFit.add(art, figSrc, 1, 50, 0, o.uiSkin.summonSharpen);
      fig.appendChild(art);
      var figName = el('div', 'ui-summon-name', this._catalogById[figId].name);
      figName.style.color = this._catalogById[figId].color;
      fig.appendChild(figName);
      figs.appendChild(fig);
    }
    banner.appendChild(figs);
    L.appendChild(banner);

    var info = el('div', 'ui-summon-info');
    info.appendChild(el('div', 'ui-summon-pity', '5성 동료 확정까지 ' + (sc.pity - o.save.data.pity) + '회'));
    info.appendChild(el('div', 'ui-hint', '10회 소환 시 4성 이상 동료 1명 확정'));
    L.appendChild(info);

    var res = el('div', 'ui-scroll ui-summon-results');
    var list = this._lastSummon;
    if (!list) res.appendChild(el('div', 'ui-hint ui-equip-empty', '소환 결과가 여기에 표시됩니다.'));
    else {
      for (var r = 0; r < list.length; r++) {
        var tile = this._summonTile(list[r]);
        if (this._revealAnim) {
          tile.classList.add('reveal');
          tile.style.animationDelay = (r * 0.06) + 's';
        }
        res.appendChild(tile);
      }
    }
    this._revealAnim = false;
    L.appendChild(res);

    var foot = el('div', 'ui-row ui-footer');
    foot.appendChild(button('ui-big', '1회 소환\n💎 ' + sc.cost1, function () { self._doSummon(1); }));
    foot.appendChild(button('ui-big ui-primary', '10회 소환\n💎 ' + sc.cost10, function () { self._doSummon(10); }));
    L.appendChild(foot);
  };

  MenuUI.prototype._doSummon = function (n) {
    var r = this.o.save.summon(n, this.o.catalog);
    if (r === 'gem') {
      this.showToast('Gem이 부족합니다');
      return;
    }
    if (r === 'space') {
      this.showToast('인벤토리 공간이 부족합니다');
      return;
    }
    // 결과는 이미 확정·저장된 상태. 연출은 보여주기만 한다 (SaveData.summon 주석)
    this._lastSummon = r;
    this._revealAnim = true;
    var self = this;
    this.summonFx.play(summonTier(r), function () { self.show('summon'); });
  };

  // 연출 등급: 2 = 5성 페어리 포함, 1 = 고급 결과 포함, 0 = 그 외
  function summonTier(list) {
    var tier = 0;
    for (var i = 0; i < list.length; i++) {
      if (list[i].kind === 'partner' && list[i].grade === 5) return 2;
      if (list[i].high) tier = 1;
    }
    return tier;
  }

  // 소환 결과 칸 (페어리: 초상화 + NEW/중복, 아티팩트: 아이콘)
  MenuUI.prototype._summonTile = function (r) {
    var self = this;
    var tile = el('div', 'ui-summon-tile' + (r.high ? ' high' : '') + (r.grade === 5 && r.kind === 'partner' ? ' top' : ''));
    if (r.kind === 'partner') {
      var c = this._catalogById[r.id];
      var p = this._portrait(r.id, 'ui-tile-portrait');
      p.style.borderColor = c.color;
      tile.appendChild(p);
      tile.appendChild(el('div', 'ui-tile-name', c.name));
      tile.appendChild(el('div', 'ui-grade ui-tile-grade', stars(c.grade)));
      tile.appendChild(el('div', 'ui-tile-badge' + (r.isNew ? ' new' : ''), r.isNew ? 'NEW' : r.refund ? '+' + r.refund + ' Gem' : '영혼석 +1'));
    } else {
      tile.appendChild(this._equipIcon(r.item, 'ui-summon-icon', function () {
        self._openItemModal(r.item, null, [{ text: '닫기', cls: '', onClick: function () {} }]);
      }));
      var nm = el('div', 'ui-tile-name', this.o.equip.parts[r.item.part].name);
      nm.style.color = this.o.equip.grades[r.item.grade].color;
      tile.appendChild(nm);
    }
    return tile;
  };

  // ----- 퀘스트 (일일·주간, 기획서 2.3) -----
  MenuUI.prototype._buildQuests = function (L) {
    var self = this;
    var o = this.o;
    var qc = o.outgame.quests;
    var q = o.save.data.quests;
    L.appendChild(this._header('퀘스트'));
    if (o.outgame.build === 'proto') L.appendChild(el('div', 'ui-quest-banner', '[프로토타입 전용: 무한 반복 가능]'));
    var scroll = el('div', 'ui-scroll ui-quest-list');

    scroll.appendChild(el('div', 'ui-set-title', '일일 퀘스트 · 매일 자정 초기화'));
    for (var i = 0; i < qc.daily.length; i++) scroll.appendChild(this._questRow('daily', q.daily, qc.daily[i]));
    var bonus = el('div', 'ui-quest-row ui-quest-bonus');
    var bi = el('div', 'ui-quest-info');
    bi.appendChild(el('div', 'ui-quest-name', '일일 퀘스트 모두 완료 보너스'));
    bi.appendChild(el('div', 'ui-quest-reward', '💎 ' + qc.dailyBonusGem));
    bonus.appendChild(bi);
    bonus.appendChild(this._claimButton(q.daily.bonus, POF.Quests.canClaimBonus(q, qc), function () {
      var g = o.save.claimDailyBonus();
      self.show('quests');
      self.showToast(g + ' Gem을 받았습니다');
    }));
    scroll.appendChild(bonus);

    scroll.appendChild(el('div', 'ui-set-title', '주간 퀘스트 · 매주 월요일 초기화'));
    for (var w = 0; w < qc.weekly.length; w++) scroll.appendChild(this._questRow('weekly', q.weekly, qc.weekly[w]));
    L.appendChild(scroll);

    var can = o.save.hasQuestReward();
    var foot = el('div', 'ui-row ui-footer');
    var all = button(can ? 'ui-primary' : '', '모두 받기', function () {
      var g = o.save.claimAllQuests();
      self.show('quests');
      self.showToast(g + ' Gem을 받았습니다');
    });
    if (!can) all.disabled = true;
    foot.appendChild(all);
    L.appendChild(foot);
  };

  MenuUI.prototype._claimButton = function (claimed, can, onClaim) {
    if (claimed) {
      var done = button('ui-small ui-quest-btn', '완료', function () {});
      done.disabled = true;
      return done;
    }
    var b = button('ui-small ui-quest-btn' + (can ? ' ui-primary' : ''), '받기', function () {
      if (can) onClaim();
    });
    if (!can) b.disabled = true;
    return b;
  };

  MenuUI.prototype._questRow = function (period, st, qd) {
    var self = this;
    var o = this.o;
    var prog = POF.Quests.progress(st, qd);
    var row = el('div', 'ui-quest-row');
    var info = el('div', 'ui-quest-info');
    info.appendChild(el('div', 'ui-quest-name', qd.name));
    var bar = el('div', 'ui-quest-bar');
    var fill = el('div', 'ui-quest-fill');
    var pct = Math.round(prog / qd.goal * 100) + '%';
    fill.style.width = pct;
    fill.style.setProperty('--p', pct); // 채움 이미지는 늘리지 않고 이 비율만큼 잘라 보인다
    bar.appendChild(fill);
    info.appendChild(bar);
    info.appendChild(el('div', 'ui-quest-reward', prog + ' / ' + qd.goal + '   💎 ' + qd.gem));
    row.appendChild(info);
    row.appendChild(this._claimButton(!!st.c[qd.id], POF.Quests.canClaim(st, qd), function () {
      var g = o.save.claimQuest(period, qd.id);
      self.show('quests');
      self.showToast(g + ' Gem을 받았습니다');
    }));
    return row;
  };

  // ----- 재화 표시줄 (피로도 + 회복 버튼, Gem). 전투 화면 제외 모든 화면 -----
  MenuUI.prototype._resBar = function () {
    var self = this;
    var bar = el('div', 'ui-res');
    var sta = el('div', 'ui-res-stamina');
    var staText = el('span', 'ui-res-value', '');
    var staNext = el('span', 'ui-res-next', '');
    sta.appendChild(el('span', 'ui-res-icon', '⚡'));
    sta.appendChild(staText);
    sta.appendChild(staNext);
    sta.appendChild(button('ui-res-plus', '+', function () {
      var before = self.o.save.stamina();
      self.o.save.refillStamina();
      self._updateRes();
      self.showToast(before >= self.o.outgame.stamina.max ? '피로도가 이미 최대치 이상입니다' : '피로도를 회복했습니다 (프로토타입 무료)');
    }));
    bar.appendChild(sta);
    var gem = el('div', 'ui-res-gem');
    gem.appendChild(el('span', 'ui-res-icon', '💎'));
    var gemText = el('span', 'ui-res-value', '');
    gem.appendChild(gemText);
    bar.appendChild(gem);
    this._res = { sta: staText, next: staNext, gem: gemText, last: '' };
    this._updateRes();
    return bar;
  };

  function mmss(sec) {
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }

  // 1초마다 호출 (값이 바뀔 때만 DOM 갱신)
  MenuUI.prototype._updateRes = function () {
    var r = this._res;
    if (!r || this.screen === 'battle') return;
    var save = this.o.save;
    var v = save.stamina();
    var next = save.staminaNextSec();
    var key = v + '|' + next + '|' + save.data.gem;
    if (key === r.last) return;
    r.last = key;
    r.sta.textContent = v + '/' + this.o.outgame.stamina.max;
    r.next.textContent = next > 0 ? '+1 ' + mmss(next) : '';
    r.gem.textContent = String(save.data.gem);
  };

  // 화면 전환 (name: title / name / lobby / stages / party / codex / equip / summon / quests / settings / battle). 결과는 showResult
  MenuUI.prototype.show = function (name) {
    if (name !== 'equip') {
      this._sellMode = false;
      this._sellSel = {};
    }
    if (name !== 'summon') this._lastSummon = null;
    // 화면을 나가면 새로 얻은 것 알림을 지운다
    if (this.screen === 'equip' && name !== 'equip') this.o.save.seeAllItems();
    if (this.screen === 'codex' && name !== 'codex') this.o.save.seeAllPartners();
    this._res = null;
    this.o.save.refreshQuests();
    this.screen = name;
    this.screenFx.stop();
    if (this.h.onScreenChange) this.h.onScreenChange(name);
    this._closeModal();
    this.countdown.classList.add('hidden');
    var L = this.layer;
    L.textContent = '';
    L.className = 'ui-layer ui-' + name;
    L.onclick = null;
    if (name === 'title') this._buildTitle(L);
    else if (name === 'name') this._buildName(L);
    else if (name === 'lobby') {
      this._buildLobby(L);
      if (this.h.onLobby) this.h.onLobby();
    }
    else if (name === 'stages') this._buildStages(L);
    else if (name === 'party') this._buildParty(L);
    else if (name === 'codex') this._buildCodex(L);
    else if (name === 'equip') this._buildEquip(L);
    else if (name === 'summon') this._buildSummon(L);
    else if (name === 'quests') this._buildQuests(L);
    else if (name === 'settings') this._buildSettings(L);
    else if (name === 'battle') this._buildBattle(L);
  };

  // 배경 그림과 떠다니는 빛 (초기 화면·로비)
  MenuUI.prototype._buildBackdrop = function (L, cfg) {
    var bg = el('div', 'ui-backdrop');
    var img = el('img', '');
    img.src = cfg.bg;
    img.alt = '';
    img.draggable = false;
    bg.appendChild(img);
    bg.appendChild(el('div', 'ui-backdrop-glow'));
    this.screenFx.start(bg, cfg);
    L.appendChild(bg);
  };

  // 초기 화면: 게임을 켤 때마다 처음 나온다. 아무 곳이나 누르면 시작 (2026-12-29 사용자 요청)
  MenuUI.prototype._buildTitle = function (L) {
    var self = this;
    var sc = this.o.screens;
    this._buildBackdrop(L, sc.title);
    var logo = el('div', 'ui-title-logo');
    var img = el('img', '');
    img.src = sc.logo;
    img.alt = 'Pattern on Fairy';
    img.draggable = false;
    logo.appendChild(img);
    L.appendChild(logo);
    var press = el('img', 'ui-title-press');
    press.src = sc.pressStart;
    press.alt = 'PRESS START';
    press.draggable = false;
    L.appendChild(press);
    var left = false;
    function start() {
      if (left || self.screen !== 'title') return;
      left = true;
      window.removeEventListener('keydown', onKey);
      L.classList.add('leaving');
      setTimeout(function () { self.h.onTitle(); }, sc.leaveSec * 1000);
    }
    function onKey(e) {
      if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
      start();
    }
    window.addEventListener('keydown', onKey);
    L.onclick = start;
  };

  // 처음 이름 정하기 (첫 실행·데이터 초기화 뒤 한 번). 주인공 이름이자 랭킹에 남을 이름 (2026-12-27 사용자 요청)
  MenuUI.prototype._buildName = function (L) {
    var self = this;
    var save = this.o.save;
    var box = el('div', 'ui-name-box');
    box.appendChild(el('div', 'ui-name-title', '이름을 정해 주세요'));
    box.appendChild(el('div', 'ui-hint', '주인공의 이름이며 랭킹에 표시됩니다. 나중에 설정에서 바꿀 수 있습니다.'));
    var row = el('div', 'ui-row');
    var input = el('input', 'ui-input ui-name-input');
    input.type = 'text';
    input.maxLength = POF.SaveData.NAME_MAX;
    input.placeholder = '최대 ' + POF.SaveData.NAME_MAX + '글자';
    function submit() {
      if (input.value.trim().length === 0) {
        self.showToast('이름을 입력해 주세요');
        return;
      }
      save.setAccountName(input.value);
      input.blur(); // 휴대폰 키보드를 닫는다
      self.h.onNamed();
    }
    input.addEventListener('keydown', function (e) {
      // 한글 조합을 끝내는 Enter는 넘긴다
      if (e.key === 'Enter' && !e.isComposing) submit();
    });
    row.appendChild(input);
    row.appendChild(button('ui-primary', '시작', submit));
    box.appendChild(row);
    L.appendChild(box);
    var hero = el('img', 'ui-lobby-hero');
    hero.src = this.o.assets.heroCutin;
    hero.alt = '';
    hero.draggable = false;
    L.appendChild(hero);
  };

  MenuUI.prototype._buildLobby = function (L) {
    var self = this;
    this._buildBackdrop(L, this.o.screens.lobby);
    var top = el('div', 'ui-lobby-top');
    var acct = el('div', 'ui-account');
    acct.appendChild(el('div', 'ui-account-label', 'ACCOUNT'));
    acct.appendChild(el('div', 'ui-account-name' + (this.o.save.data.accountName.length > 6 ? ' long' : ''), this.o.save.data.accountName));
    top.appendChild(acct);
    var topRight = el('div', 'ui-lobby-right');
    topRight.appendChild(this._resBar());
    var topBtns = el('div', 'ui-lobby-btns');
    topBtns.appendChild(button('ui-small', '도움말', function () { self.openHelp(); }));
    topBtns.appendChild(button('ui-small', '설정', function () { self.show('settings'); }));
    topRight.appendChild(topBtns);
    top.appendChild(topRight);
    L.appendChild(top);

    var hero = el('img', 'ui-lobby-hero');
    hero.src = this.o.assets.heroCutin;
    hero.alt = '';
    hero.draggable = false;
    L.appendChild(hero);

    var menu = el('div', 'ui-lobby-menu');
    var row1 = el('div', 'ui-row');
    this._lobbyBtns = {}; // 메인 화면 안내가 가리킬 버튼
    row1.appendChild(this._lobbyBtns.stages = button('ui-big ui-primary', '일반 전투', function () { self.show('stages'); }));
    var best = this.o.save.endlessBest();
    var endlessBtn = button('ui-big', '무한 전투', function () {
      self.endless = true;
      self.show('party');
    });
    if (best > 0) {
      endlessBtn.classList.add('has-sub');
      endlessBtn.appendChild(el('span', 'ui-btn-sub', '최고 기록 처치 ' + best));
    }
    row1.appendChild(this._lobbyBtns.endless = withDot(endlessBtn, this.o.save.hasSeasonReward()));
    menu.appendChild(row1);
    var row2 = el('div', 'ui-row');
    var save = this.o.save;
    row2.appendChild(this._lobbyBtns.codex = withDot(button('', '동료', function () { self.show('codex'); }), save.data.newPartners.length > 0 || save.hasBreakable()));
    row2.appendChild(this._lobbyBtns.equip = withDot(button('', '아티팩트', function () { self.show('equip'); }), save.hasNewItem()));
    row2.appendChild(this._lobbyBtns.summon = button('', '소환', function () { self.show('summon'); }));
    row2.appendChild(this._lobbyBtns.quests = withDot(button('', '퀘스트', function () { self.show('quests'); }), save.hasQuestReward()));
    menu.appendChild(row2);
    L.appendChild(menu);
  };

  // 로비 버튼의 자리 (논리 좌표, 메인 화면 안내용)
  MenuUI.prototype.lobbyRect = function (name, viewWidth) {
    var root = this.layer.getBoundingClientRect();
    var r = this._lobbyBtns[name].getBoundingClientRect();
    var k = viewWidth / root.width;
    return { x: (r.left - root.left) * k - 4, y: (r.top - root.top) * k - 4, w: r.width * k + 8, h: r.height * k + 8 };
  };

  MenuUI.prototype._buildStages = function (L) {
    var self = this;
    var o = this.o;
    L.appendChild(this._header('일반 전투'));
    var list = el('div', 'ui-scroll ui-stage-list');
    for (var i = 0; i < o.stages.length; i++) {
      (function (idx) {
        var st = o.stages[idx];
        var boss = o.bosses[idx];
        var open = o.save.isUnlocked(idx, o.progress.unlockAll);
        var card = el('div', 'ui-stage-card' + (open ? '' : ' locked'));
        // 카드 틀 안에 보이는 스테이지 하늘 (틀 이미지가 있을 때만 보인다)
        var sky = el('div', 'ui-stage-sky');
        sky.style.backgroundImage = 'linear-gradient(90deg, rgba(10,14,28,0.78), rgba(10,14,28,0.15)), url("' + o.uiSkin.stageSkyPrefix + st.stage + '_sky.png")';
        if (o.uiSkin.stageSkyY[st.stage]) sky.style.backgroundPositionY = o.uiSkin.stageSkyY[st.stage];
        card.appendChild(sky);
        card.appendChild(el('div', 'ui-stage-no', 'STAGE ' + st.stage));
        card.appendChild(el('div', 'ui-stage-region', st.region));
        card.appendChild(el('div', 'ui-stage-boss', 'BOSS  ' + boss.title + ' ' + boss.name));
        var status;
        if (!open) status = '잠김 · 이전 스테이지를 클리어하세요';
        else if (o.save.isCleared(idx)) status = o.save.bestTime(idx) >= 0 ? '클리어 · 최고 기록 ' + formatTime(o.save.bestTime(idx)) : '클리어';
        else status = '미클리어';
        card.appendChild(el('div', 'ui-stage-status', status));
        card.addEventListener('click', function () {
          if (!open) {
            self.showToast('이전 스테이지를 먼저 클리어하세요');
            return;
          }
          self.stageIndex = idx;
          self.endless = false;
          self.show('party');
        });
        list.appendChild(card);
      })(i);
    }
    L.appendChild(list);
  };

  // 편성 가능: 보유 + 스킬 구현(전투 데이터 있음)
  MenuUI.prototype._canSelect = function (id) {
    return this.o.save.isOwned(id) && !!this.o.partnerList[id];
  };

  MenuUI.prototype._buildParty = function (L) {
    var self = this;
    var o = this.o;
    var party = o.save.data.party;
    var st = o.stages[this.stageIndex];
    L.appendChild(this._header('편성'));
    if (this.endless) {
      var head = el('div', 'ui-endless-head');
      head.appendChild(this._topThree(0));
      head.appendChild(this._recordButton());
      L.appendChild(head);
    } else {
      L.appendChild(el('div', 'ui-party-stage', 'STAGE ' + st.stage + '  ' + st.region));
    }

    // 슬롯 (선택한 슬롯에 아래 목록의 동료가 들어간다)
    var slots = el('div', 'ui-row ui-party-slots');
    for (var s = 0; s < o.partySlots; s++) {
      (function (slot) {
        var id = party[slot];
        var card = el('div', 'ui-slot' + (slot === self.partySel ? ' selected' : ''));
        card.appendChild(el('div', 'ui-slot-label', (slot === 0 ? '왼쪽' : '오른쪽') + ' 슬롯 ' + (slot + 1)));
        if (id) {
          var c = self._catalogById[id];
          var p = self._portrait(id, 'ui-slot-portrait', 2.2);
          p.style.borderColor = c.color;
          card.appendChild(p);
          card.appendChild(el('div', 'ui-slot-name', c.name));
          card.appendChild(el('div', 'ui-grade', stars(c.grade)));
          card.appendChild(button('ui-small ui-slot-remove', '빼기', function () {
            o.save.setParty(slot, null);
            self.partySel = slot;
            self.show('party');
          }));
        } else {
          card.appendChild(el('div', 'ui-slot-empty', '비어 있음'));
        }
        card.addEventListener('click', function () {
          self.partySel = slot;
          self.show('party');
        });
        slots.appendChild(card);
      })(s);
    }
    L.appendChild(slots);
    L.appendChild(el('div', 'ui-hint', this.endless ? '슬롯을 고른 뒤 동료를 누르세요. 피로도 없이 기록에 도전합니다.'
      : '슬롯을 고른 뒤 동료를 누르세요. 빈 슬롯으로 출전할 수 있습니다. 피로도는 클리어 시에만 소모됩니다.'));

    var grid = el('div', 'ui-scroll ui-grid');
    for (var i = 0; i < o.catalog.length; i++) {
      (function (c) {
        var inSlot = party.indexOf(c.id);
        var owned = o.save.isOwned(c.id);
        var ready = !!o.partnerList[c.id];
        var tile = el('div', 'ui-tile' + (self._canSelect(c.id) ? '' : ' disabled') + (inSlot >= 0 ? ' in-party' : ''));
        var p = self._portrait(c.id, 'ui-tile-portrait');
        p.style.borderColor = c.color;
        tile.appendChild(p);
        tile.appendChild(el('div', 'ui-tile-name', c.name));
        var badge = '';
        if (inSlot >= 0) badge = '편성 ' + (inSlot + 1);
        else if (!owned) badge = '미보유';
        else if (!ready) badge = '준비 중';
        if (badge) tile.appendChild(el('div', 'ui-tile-badge', badge));
        tile.addEventListener('click', function () {
          if (!owned) {
            self.showToast('보유하지 않은 동료입니다');
            return;
          }
          if (!ready) {
            self.showToast('스킬 준비 중인 동료입니다');
            return;
          }
          var sel = self.partySel;
          // 다른 슬롯에 있으면 맞바꾼다
          if (inSlot >= 0 && inSlot !== sel) o.save.setParty(inSlot, party[sel]);
          o.save.setParty(sel, c.id);
          self.show('party');
        });
        grid.appendChild(tile);
      })(o.catalog[i]);
    }
    L.appendChild(grid);

    var foot = el('div', 'ui-row ui-footer');
    foot.appendChild(button('', '뒤로', function () { self.show(self.endless ? 'lobby' : 'stages'); }));
    if (this.endless) foot.appendChild(button('ui-primary', '출전', function () { self.h.onStartEndless(); }));
    else foot.appendChild(button('ui-primary', '출전  ⚡' + o.outgame.stamina.clearCost, function () { self.h.onStartBattle(self.stageIndex); }));
    L.appendChild(foot);
  };

  // 돌파 단계 표시 (채워진 칸 = 돌파 단계). popIdx: 방금 채워진 칸 (-1: 없음)
  function breakPips(level, max, color, popIdx) {
    var row = el('div', 'ui-pips');
    for (var i = 0; i < max; i++) {
      var pip = el('span', 'ui-pip' + (i < level ? ' on' : '') + (i === popIdx ? ' pop' : ''));
      pip.style.color = color;
      if (i === popIdx) {
        // 요정 가루가 모였다가 칸이 채워진다
        for (var k = 0; k < 12; k++) {
          var dust = el('i', 'ui-dust');
          var a = k / 12 * Math.PI * 2;
          dust.style.setProperty('--dx', (Math.cos(a) * 46).toFixed(1));
          dust.style.setProperty('--dy', (Math.sin(a) * 46).toFixed(1));
          pip.appendChild(dust);
        }
      }
      row.appendChild(pip);
    }
    return row;
  }

  // 목록 초상화 구석의 돌파 표시: 로마자 (0돌파는 그리지 않는다, 2026-12-30 사용자 요청)
  var ROMAN = ['', 'I', 'II', 'III', 'IV', 'V'];

  function stoneText(count, color) {
    var e = el('div', 'ui-stone');
    var icon = el('span', 'ui-stone-icon');
    icon.style.background = color;
    e.appendChild(icon);
    e.appendChild(el('span', '', '영혼석 ' + count));
    return e;
  }

  // 캐릭터 상세 아래: 돌파 단계, 영혼석, 돌파 버튼
  MenuUI.prototype._breakArea = function (c) {
    var self = this;
    var save = this.o.save;
    var area = el('div', 'ui-break-area');
    area.appendChild(breakPips(save.breakLevel(c.id), POF.Partners.breakthrough.max, c.color, -1));
    var row = el('div', 'ui-break-row');
    row.appendChild(stoneText(save.stoneCount(c.id), c.color));
    if (this.o.partnerList[c.id]) {
      row.appendChild(withDot(button('ui-small', '돌파', function () { self._openBreak(c, false); }), save.canBreak(c.id)));
    } else {
      row.appendChild(el('span', 'ui-break-wait', '스킬 구현 후 돌파 가능'));
    }
    area.appendChild(row);
    return area;
  };

  // 돌파 창 (기획서 2.4): 현재 → 다음 수치. played: 방금 돌파했는지 (연출은 저장이 끝난 뒤 보여 준다)
  MenuUI.prototype._openBreak = function (c, played) {
    var self = this;
    var save = this.o.save;
    var bc = POF.Partners.breakthrough;
    var level = save.breakLevel(c.id);
    var isMax = level >= bc.max;
    var m = this.modal;
    m.textContent = '';
    var box = el('div', 'ui-modal-box ui-break-box');
    box.appendChild(el('div', 'ui-modal-title', c.name + (isMax ? '  최대 돌파' : '  ' + level + '돌파')));
    box.appendChild(breakPips(level, bc.max, c.color, played ? level - 1 : -1));
    var rows = POF.Breakthrough.rows(this.o.partnerList[c.id], level);
    var list = el('div', 'ui-break-list' + (played ? ' flash' : ''));
    for (var i = 0; i < rows.length; i++) {
      var r = el('div', 'ui-break-stat');
      r.appendChild(el('span', 'ui-break-label', rows[i].label));
      r.appendChild(el('span', 'ui-break-now', rows[i].now));
      if (rows[i].next !== null) r.appendChild(el('span', 'ui-break-next', '→ ' + rows[i].next));
      list.appendChild(r);
    }
    box.appendChild(list);
    if (!isMax) box.appendChild(stoneText(save.stoneCount(c.id) + ' / ' + bc.cost, c.color));
    var foot = el('div', 'ui-row');
    foot.appendChild(button('', '닫기', function () { self.show('codex'); }));
    if (!isMax) {
      var go = button('ui-primary', '돌파', function () {
        if (save.breakThrough(c.id)) self._openBreak(c, true);
      });
      go.disabled = !save.canBreak(c.id);
      foot.appendChild(go);
    }
    box.appendChild(foot);
    m.appendChild(box);
    m.classList.remove('hidden');
  };

  MenuUI.prototype._buildCodex = function (L) {
    var self = this;
    var o = this.o;
    L.appendChild(this._header('동료'));
    // 맨 앞은 주인공 (이름은 계정 이름, 2026-12-27 사용자 요청)
    var list = [{ id: HERO_ID, name: o.save.data.accountName, color: HERO_COLOR }].concat(o.catalog);
    var c = list[this.codexSel];
    var isHero = c.id === HERO_ID;
    var owned = isHero || o.save.isOwned(c.id);

    var detail = el('div', 'ui-codex-detail');
    // 전신 일러스트, 누르면 크게 보기 (2026-12-27 사용자 요청)
    var p = this._fullArt(c.id, 'ui-codex-art' + (owned ? '' : ' unowned'));
    p.style.borderColor = c.color;
    p.appendChild(el('div', 'ui-codex-zoom', '크게 보기'));
    p.addEventListener('click', function () { self._openFullArt(c, owned); });
    detail.appendChild(p);
    var info = el('div', 'ui-codex-info');
    var nameRow = el('div', 'ui-codex-name', c.name);
    nameRow.style.color = c.color;
    info.appendChild(nameRow);
    info.appendChild(el('div', 'ui-grade', gradeText(c)));
    if (!isHero) {
      var def = o.partnerList[c.id];
      info.appendChild(el('div', 'ui-codex-own' + (owned ? ' owned' : ''), owned ? '보유' : '미보유'));
      info.appendChild(el('div', 'ui-codex-skill-title', '액티브' + (def ? ' · ' + def.active.label : '')));
      info.appendChild(el('div', 'ui-codex-skill', POF.Breakthrough.describe(c.active, o.partnerList[c.id], owned ? o.save.breakLevel(c.id) : 0)));
      info.appendChild(el('div', 'ui-codex-skill-title', '패시브' + (def ? ' · ' + def.passive.label : '')));
      info.appendChild(el('div', 'ui-codex-skill', POF.Breakthrough.describe(c.passive, o.partnerList[c.id], owned ? o.save.breakLevel(c.id) : 0)));
    }
    if (!isHero && !o.partnerList[c.id]) info.appendChild(el('div', 'ui-codex-note', '스킬 구현 준비 중 (편성 불가)'));
    if (!isHero && owned) info.appendChild(this._breakArea(c));
    detail.appendChild(info);
    L.appendChild(detail);

    var grid = el('div', 'ui-scroll ui-grid');
    for (var i = 0; i < list.length; i++) {
      (function (idx) {
        var cc = list[idx];
        var own = cc.id === HERO_ID || o.save.isOwned(cc.id);
        var tile = el('div', 'ui-tile' + (own ? '' : ' unowned') + (idx === self.codexSel ? ' selected' : ''));
        var pp = self._portrait(cc.id, 'ui-tile-portrait');
        pp.style.borderColor = cc.color;
        tile.appendChild(pp);
        tile.appendChild(el('div', 'ui-tile-name', cc.name));
        tile.appendChild(el('div', 'ui-grade ui-tile-grade', cc.id === HERO_ID ? '주인공' : stars(cc.grade)));
        if (!own) tile.appendChild(el('div', 'ui-tile-badge', '미보유'));
        if (own && cc.id !== HERO_ID && o.save.breakLevel(cc.id) > 0) pp.appendChild(el('div', 'ui-roman', ROMAN[o.save.breakLevel(cc.id)]));
        withDot(tile, o.save.isNewPartner(cc.id) || o.save.canBreak(cc.id));
        tile.addEventListener('click', function () {
          o.save.seePartner(cc.id);
          self.codexSel = idx;
          self.show('codex');
        });
        grid.appendChild(tile);
      })(i);
    }
    L.appendChild(grid);
  };

  // 설정과 일시정지 창의 음량 한 줄 (음량 -, 값, +, 끄기). kind: 'music' / 'sound'
  MenuUI.prototype._addVolumeRow = function (box, title, kind) {
    var self = this;
    var save = this.o.save;
    var state = save.data[kind];
    var step = POF.Sound.volumeStep;
    box.appendChild(el('div', 'ui-set-title', title));
    var row = el('div', 'ui-row');
    var volText = el('div', 'ui-set-volume');
    function apply(volume, muted) {
      save.setVolume(kind, volume, muted);
      self.h.onSoundChange();
      refresh();
    }
    var muteBtn = button('', '', function () { apply(state.volume, !state.muted); });
    function refresh() {
      volText.textContent = Math.round(state.volume * 100) + '%';
      volText.style.opacity = state.muted ? 0.4 : 1;
      muteBtn.textContent = state.muted ? '소리 켜기' : '소리 끄기';
    }
    // 음량을 바꾸면 음소거도 풀린다
    var downBtn = button('', '−', function () { apply(state.volume - step, false); });
    var upBtn = button('', '+', function () { apply(state.volume + step, false); });
    downBtn.setAttribute('aria-label', title + ' 작게');
    upBtn.setAttribute('aria-label', title + ' 크게');
    row.appendChild(downBtn);
    row.appendChild(volText);
    row.appendChild(upBtn);
    row.appendChild(muteBtn);
    refresh();
    box.appendChild(row);
  };

  MenuUI.prototype._buildSettings = function (L) {
    var self = this;
    var o = this.o;
    L.appendChild(this._header('설정'));
    var box = el('div', 'ui-settings');

    box.appendChild(el('div', 'ui-set-title', '계정 이름'));
    var nameRow = el('div', 'ui-row');
    var input = el('input', 'ui-input');
    input.type = 'text';
    input.maxLength = POF.SaveData.NAME_MAX;
    input.value = o.save.data.accountName;
    nameRow.appendChild(input);
    nameRow.appendChild(button('ui-small', '저장', function () {
      input.value = o.save.setAccountName(input.value);
      self.showToast('계정 이름을 저장했습니다');
    }));
    box.appendChild(nameRow);

    // 고치던 이름이 지워지지 않게 화면을 다시 만들지 않고 글자만 바꾼다
    this._addVolumeRow(box, '배경 음악', 'music');
    this._addVolumeRow(box, '효과음', 'sound');

    box.appendChild(el('div', 'ui-set-title', '키 표시 (PC)'));
    var keyRow = el('div', 'ui-row');
    var mode = this.h.getKeyLabelMode();
    keyRow.appendChild(button(mode === 'digit' ? 'ui-primary' : '', '숫자패드 (7 8 9)', function () {
      self.h.onKeyLabelChange('digit');
      self.show('settings');
    }));
    keyRow.appendChild(button(mode === 'letter' ? 'ui-primary' : '', '글자 (Q W E)', function () {
      self.h.onKeyLabelChange('letter');
      self.show('settings');
    }));
    box.appendChild(keyRow);

    box.appendChild(el('div', 'ui-set-title', '도움말'));
    box.appendChild(button('', '조작법 보기', function () { self.openHelp(); }));
    var introRow = el('div', 'ui-row');
    introRow.appendChild(button('', '스토리 보기', function () { self.h.onStory(); }));
    introRow.appendChild(button('', '튜토리얼 하기', function () { self.h.onTutorial(); }));
    introRow.appendChild(button('', '메인 화면 안내', function () { self.h.onLobbyGuide(); }));
    box.appendChild(introRow);

    if (o.outgame.build === 'test') {
      box.appendChild(el('div', 'ui-set-title', '테스트'));
      box.appendChild(button('', '퀘스트 초기화 (일일·주간)', function () {
        o.save.resetQuests();
        self.showToast('퀘스트를 초기화했습니다');
      }));
      box.appendChild(button('', '보유 동료 영혼석 +1', function () {
        o.save.grantTestStones();
        self.showToast('보유 동료에게 영혼석을 1개씩 지급했습니다');
      }));
    }

    box.appendChild(el('div', 'ui-set-title', '데이터'));
    box.appendChild(button('ui-danger', '데이터 초기화', function () {
      self._openModal('데이터 초기화', '계정 이름, 편성, 클리어 기록, Gem, 아티팩트, 동료 돌파, 퀘스트가 모두 지워집니다.', [
        { text: '취소', cls: '', onClick: function () {} },
        { text: '초기화', cls: 'ui-danger', onClick: function () {
          self.h.onReset();
          self.show('title');
          self.showToast('데이터를 초기화했습니다');
        } }
      ]);
    }));
    L.appendChild(box);

    // 확인: 고쳐 쓰고 저장을 누르지 않은 이름도 저장하고 로비로 돌아간다
    var foot = el('div', 'ui-row ui-footer ui-footer-bottom');
    foot.appendChild(button('ui-primary', '확인', function () {
      if (input.value.trim().length > 0 && input.value !== o.save.data.accountName) o.save.setAccountName(input.value);
      self.show('lobby');
    }));
    L.appendChild(foot);
  };

  // 전투 화면: 일시정지 버튼만 (HOME 없음)
  MenuUI.prototype._buildBattle = function (L) {
    var self = this;
    L.appendChild(button('ui-pause', 'II', function () { self.h.onPause(); }));
  };

  // 일시정지 창: 위에 음량, 떨어뜨려서 진행(카운트다운 후 재개), 맨 아래에 도움말 / 포기.
  // 음량을 누르다 다른 버튼을 잘못 누르지 않게 나눴다 (2027-01-01 사용자 요청)
  MenuUI.prototype.openPause = function () {
    var self = this;
    this._openModal('일시정지', '', [
      { text: '도움말', cls: '', onClick: function () { self.openHelp(function () { self.openPause(); }); } }, // 2026-12-29 사용자 요청
      { text: '포기', cls: 'ui-danger', onClick: function () { self._confirmAbandon(); } }
    ]);
    var box = this.modal.firstChild;
    box.classList.add('ui-pause-box');
    var buttonRow = box.lastChild;
    var volumes = el('div', 'ui-settings ui-pause-volume');
    this._addVolumeRow(volumes, '배경 음악', 'music');
    this._addVolumeRow(volumes, '효과음', 'sound');
    box.insertBefore(volumes, buttonRow);
    box.insertBefore(button('ui-big ui-primary ui-pause-resume', '진행', function () {
      self._closeModal();
      self.h.onResume();
    }), buttonRow);
  };

  // 포기는 되돌릴 수 없으므로 한 번 더 묻는다. 포기 버튼은 앞 창과 반대쪽에 두어 연달아 눌러도 지나가지 않게 한다
  MenuUI.prototype._confirmAbandon = function () {
    var self = this;
    this._openModal('전투 포기', '지금 전투를 그만둘까요?', [
      { text: '포기', cls: 'ui-danger', onClick: function () { self.h.onAbandon(); } },
      { text: '돌아가기', cls: 'ui-primary', onClick: function () { self.openPause(); } }
    ]);
  };

  // 재개 카운트다운 표시 (n: 남은 초, 0 이하면 숨김)
  MenuUI.prototype.setCountdown = function (n) {
    if (n <= 0) {
      this.countdown.classList.add('hidden');
      return;
    }
    this.countdown.textContent = String(n);
    this.countdown.classList.remove('hidden');
  };

  MenuUI.prototype.setPauseVisible = function (visible) {
    var b = this.layer.querySelector('.ui-pause');
    if (b) b.style.visibility = visible ? 'visible' : 'hidden';
  };

  // 결과 화면 (r: { stageIndex, cleared, timeSec, newBest, abandoned, loot: 획득 아티팩트 또는 null, lootFull: 인벤토리 가득 참 })
  MenuUI.prototype.showResult = function (r) {
    var self = this;
    this.screen = 'result';
    if (this.h.onScreenChange) this.h.onScreenChange('result');
    this._closeModal();
    this.countdown.classList.add('hidden');
    var L = this.layer;
    L.textContent = '';
    L.className = 'ui-layer ui-result';
    L.appendChild(this._header('결과'));
    var st = this.o.stages[r.stageIndex];
    var box = el('div', 'ui-result-box' + (r.cleared ? ' clear' : ' defeat'));
    box.appendChild(el('div', 'ui-result-stage', 'STAGE ' + st.stage + '  ' + st.region));
    var title = el('div', 'ui-result-title', r.cleared ? '' : '패배');
    if (r.cleared) {
      title.appendChild(el('div', 'ui-clear-stage', 'STAGE'));
      title.appendChild(el('div', 'ui-clear-word', 'CLEAR'));
    }
    box.appendChild(title);
    if (r.cleared) {
      box.appendChild(el('div', 'ui-result-time', '클리어 시간 ' + formatTime(r.timeSec) + (r.newBest ? '  (최고 기록!)' : '')));
      if (r.gem) box.appendChild(el('div', 'ui-result-reward', '💎 +' + r.gem + '    ⚡ -' + r.staminaCost));
      // 획득 아티팩트 아이콘 (누르면 능력치 창)
      var loot = el('div', 'ui-result-loot');
      if (r.loot) {
        var item = r.loot;
        loot.appendChild(el('div', 'ui-result-loot-title', '획득 아티팩트'));
        loot.appendChild(this._equipIcon(item, 'ui-result-loot-icon', function () {
          self._openItemModal(item, null, [{ text: '닫기', cls: '', onClick: function () {} }]);
        }));
        loot.appendChild(el('div', 'ui-hint', '아이콘을 눌러 능력치를 확인하세요'));
      } else if (r.lootFull) {
        loot.appendChild(el('div', 'ui-result-msg', '인벤토리가 가득 차 아티팩트를 받지 못했습니다. 판매해 공간을 비워 주세요.'));
      }
      box.appendChild(loot);
    } else {
      var line = r.abandoned ? ABANDON_LINE : DEFEAT_LINES[(Math.random() * DEFEAT_LINES.length) | 0];
      box.appendChild(el('div', 'ui-result-msg', line));
    }
    L.appendChild(box);
    var foot = el('div', 'ui-row ui-footer');
    foot.appendChild(button('', r.cleared ? '한 번 더' : '재시도', function () { self.h.onRetry(); }));
    foot.appendChild(button('ui-primary', '확인', function () { self.show('stages'); }));
    L.appendChild(foot);
  };

  // 튜토리얼 결과: 보상과 기록 없이 로비로 간다
  MenuUI.prototype.showTutorialResult = function () {
    var self = this;
    this.screen = 'result';
    if (this.h.onScreenChange) this.h.onScreenChange('result');
    this._closeModal();
    this.countdown.classList.add('hidden');
    var L = this.layer;
    L.textContent = '';
    L.className = 'ui-layer ui-result';
    L.appendChild(this._header('결과'));
    var box = el('div', 'ui-result-box clear');
    var title = el('div', 'ui-result-title');
    title.appendChild(el('div', 'ui-clear-stage', 'TUTORIAL'));
    title.appendChild(el('div', 'ui-clear-word', 'CLEAR'));
    box.appendChild(title);
    box.appendChild(el('div', 'ui-result-msg', '이제 스테이지에 도전할 수 있습니다.'));
    L.appendChild(box);
    var foot = el('div', 'ui-row ui-footer');
    foot.appendChild(button('ui-primary', '로비로', function () { self.show('lobby'); }));
    L.appendChild(foot);
  };

  // 등급별 처치 수 한 줄 (일반·중갑·강습·암살·보스)
  function gradeRow(grades) {
    var row = el('div', 'ui-kill-grades');
    for (var i = 0; i < GRADE_ORDER.length; i++) {
      var cell = el('div', 'ui-kill-grade');
      cell.appendChild(el('span', 'ui-kill-label', GRADE_ORDER[i][1]));
      cell.appendChild(el('span', 'ui-kill-num', String(grades[GRADE_ORDER[i][0]] || 0)));
      row.appendChild(cell);
    }
    return row;
  }

  function pad2(n) {
    return (n < 10 ? '0' : '') + n;
  }

  function formatDate(ms) {
    var d = new Date(ms);
    return d.getFullYear() + '.' + pad2(d.getMonth() + 1) + '.' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  // 기록 보기 버튼 (편성·결과 화면). 받을 시즌 보상이 있으면 빨간 점
  MenuUI.prototype._recordButton = function () {
    var self = this;
    this._recordBtn = withDot(button('ui-small', '기록 보기', function () { self.openRecords(); }), this.o.save.hasSeasonReward());
    return this._recordBtn;
  };

  // 시즌 보상 단계 (기록 창). 받을 수 있는 단계는 빛나고, 누르면 받는다
  MenuUI.prototype._seasonRow = function () {
    var self = this;
    var save = this.o.save;
    var cfg = this.o.outgame.season;
    var s = save.season();
    var box = el('div', 'ui-season');
    box.appendChild(el('div', 'ui-season-title', Number(s.key.slice(5)) + '월 시즌 보상'));
    var row = el('div', 'ui-season-row');
    for (var i = 1; i <= cfg.steps; i++) {
      (function (step) {
        var got = !!s.got[step];
        var can = save.canClaimSeason(step);
        var cell = el('div', 'ui-season-cell' + (got ? ' got' : can ? ' can' : ''));
        cell.appendChild(el('span', 'ui-season-kills', '처치 ' + step * cfg.every));
        cell.appendChild(el('span', 'ui-season-mark', got ? '✓ 완료' : '💎 ' + cfg.gem));
        if (can) {
          withDot(cell, true);
          cell.addEventListener('click', function () {
            var g = save.claimSeason(step);
            if (g <= 0) return;
            if (self._recordBtn && !save.hasSeasonReward()) clearDot(self._recordBtn);
            self._updateRes();
            self.openRecords();
            self.showToast(g + ' Gem을 받았습니다');
          });
        }
        row.appendChild(cell);
      })(i);
    }
    box.appendChild(row);
    return box;
  };

  // 3위까지의 처치 수와 시간 (편성·결과 화면). mark: 강조할 순위 (0: 없음)
  MenuUI.prototype._topThree = function (mark) {
    var top = this.o.save.data.endlessTop;
    var box = el('div', 'ui-top3');
    if (top.length === 0) box.appendChild(el('div', 'ui-hint', '아직 기록이 없습니다'));
    for (var i = 0; i < 3 && i < top.length; i++) {
      var cell = el('div', 'ui-top3-cell' + (i + 1 === mark ? ' mark' : ''));
      cell.appendChild(el('span', 'ui-top3-rank', (i + 1) + '위'));
      cell.appendChild(el('span', 'ui-top3-kills', '처치 ' + top[i].kills));
      cell.appendChild(el('span', 'ui-top3-time', formatLongTime(top[i].timeSec)));
      box.appendChild(cell);
    }
    return box;
  };

  // 무한 전투 기록 Top 5 창 (기획서 6.6)
  MenuUI.prototype.openRecords = function () {
    var self = this;
    var top = this.o.save.data.endlessTop;
    var m = this.modal;
    m.textContent = '';
    var box = el('div', 'ui-modal-box ui-record-box');
    box.appendChild(el('div', 'ui-modal-title', '무한 전투 기록'));
    box.appendChild(this._seasonRow());
    var list = el('div', 'ui-scroll ui-record-list');
    if (top.length === 0) list.appendChild(el('div', 'ui-hint', '아직 기록이 없습니다.'));
    for (var i = 0; i < top.length; i++) {
      var r = top[i];
      var row = el('div', 'ui-record-row' + (i === 0 ? ' first' : ''));
      var head = el('div', 'ui-record-head');
      head.appendChild(el('span', 'ui-record-rank', (i + 1) + '위'));
      head.appendChild(el('span', 'ui-record-kills', '처치 ' + r.kills));
      for (var p = 0; p < r.party.length; p++) {
        if (r.party[p]) head.appendChild(this._portrait(r.party[p], 'ui-record-portrait'));
      }
      row.appendChild(head);
      row.appendChild(gradeRow(r.grades));
      row.appendChild(el('div', 'ui-record-info', r.name + '  ·  ' + formatLongTime(r.timeSec) + '  ·  ' + formatDate(r.date)));
      list.appendChild(row);
    }
    box.appendChild(list);
    var foot = el('div', 'ui-row');
    foot.appendChild(button('ui-primary', '닫기', function () { self._closeModal(); }));
    box.appendChild(foot);
    m.appendChild(box);
    m.classList.remove('hidden');
  };

  // 무한 전투 결과 (r: { kills, grades, timeSec, abandoned, rank })
  MenuUI.prototype.showEndlessResult = function (r) {
    var self = this;
    this.screen = 'result';
    if (this.h.onScreenChange) this.h.onScreenChange('result');
    this._closeModal();
    this.countdown.classList.add('hidden');
    var L = this.layer;
    L.textContent = '';
    L.className = 'ui-layer ui-result';
    L.appendChild(this._header('결과'));
    var box = el('div', 'ui-result-box endless');
    box.appendChild(el('div', 'ui-result-stage', '무한 전투'));
    box.appendChild(el('div', 'ui-result-title', '처치 ' + r.kills));
    if (r.rank === 1) box.appendChild(el('div', 'ui-result-record', '최고 기록!'));
    else if (r.rank > 0) box.appendChild(el('div', 'ui-result-record', '역대 ' + r.rank + '위 기록'));
    box.appendChild(gradeRow(r.grades));
    box.appendChild(el('div', 'ui-result-time', '버틴 시간 ' + formatLongTime(r.timeSec)));
    box.appendChild(this._topThree(r.rank));
    box.appendChild(el('div', 'ui-result-msg', r.abandoned ? ENDLESS_ABANDON_LINE : ENDLESS_LINES[(Math.random() * ENDLESS_LINES.length) | 0]));
    box.appendChild(this._recordButton());
    L.appendChild(box);
    var foot = el('div', 'ui-row ui-footer');
    foot.appendChild(button('', '한 번 더', function () { self.h.onRetry(); }));
    foot.appendChild(button('ui-primary', '확인', function () { self.show('lobby'); }));
    L.appendChild(foot);
  };

  POF.MenuUI = MenuUI;
})(window.POF = window.POF || {});
