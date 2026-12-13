// 아웃게임 메뉴 화면 (DOM, 게임 화면 #frame 위에 겹침)
// 흐름 (2026-12-13 사용자 결정): 로비 → 일반 전투 → 스테이지 선택 → 편성 → 전투 → 결과 → (확인) 편성 / (재시도) 전투
// - 전투를 제외한 모든 화면에 HOME 버튼 (로비로 바로 복귀). 전투 화면에는 일시정지 버튼 → 진행(5초 카운트 후 재개) / 포기
// - 로비 메뉴: 계정 이름, 일반 전투, 무한 전투, 캐릭터(도감), 장비, 소환, 설정
//   무한 전투·소환·장비는 아직 시스템이 없어 "준비 중" 안내만 띄운다.
// - 크기 단위: 게임 논리 해상도(540 x 960) 1px = CSS 변수 --u (main.js resize에서 갱신)
// 메뉴는 게임 로직을 직접 건드리지 않고 handlers 콜백으로만 main.js에 알린다.
// 화면 전환 때만 DOM을 다시 만든다 (프레임마다 갱신하지 않음).
(function (POF) {
  'use strict';

  var CUTIN_ASPECT = 2400 / 1792;  // 컷인 일러스트 세로/가로 비율 (초상화 크롭 계산용)
  var TOAST_MS = 1600;
  var DEFEAT_LINES = [
    '장비를 강화하면 더 오래 버틸 수 있어요. 다시 도전해 볼까요?',
    '동료 편성을 바꾸면 새로운 길이 보일지도 몰라요!',
    '조금만 더 강해지면 이길 수 있어요. 장비를 점검해 보세요!'
  ];
  var ABANDON_LINE = '전투를 포기했습니다. 준비를 마치고 다시 도전해 보세요!';

  // opts: { save, stages, bosses, catalog, partnerList, partySlots, progress, assets, handlers }
  // handlers: { onScreenChange(name), onStartBattle(stageIndex), onRetry(), onPause(), onResume(), onAbandon(),
  //             getKeyLabelMode(), onKeyLabelChange(mode), onReset() }
  function MenuUI(root, opts) {
    this.root = root;
    this.o = opts;
    this.h = opts.handlers;
    this.screen = '';
    this.stageIndex = 0;     // 선택한 스테이지
    this.partySel = 0;       // 편성 화면에서 선택한 슬롯
    this.codexSel = 0;       // 도감에서 선택한 동료 (catalog 인덱스)
    this._toastTimer = 0;
    this._catalogById = {};
    for (var i = 0; i < opts.catalog.length; i++) this._catalogById[opts.catalog[i].id] = opts.catalog[i];

    this.layer = el('div', 'ui-layer');
    this.modal = el('div', 'ui-modal hidden');
    this.countdown = el('div', 'ui-countdown hidden');
    this.toast = el('div', 'ui-toast hidden');
    root.appendChild(this.layer);
    root.appendChild(this.countdown);
    root.appendChild(this.modal);
    root.appendChild(this.toast);
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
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

  function stars(grade) {
    var s = '';
    for (var i = 0; i < grade; i++) s += '★';
    return s;
  }

  function formatTime(sec) {
    return sec.toFixed(1) + '초';
  }

  // 컷인 일러스트 얼굴 크롭 초상화 (정사각형 상자, zoom: 상자 폭 대비 이미지 폭 배율)
  MenuUI.prototype._portrait = function (id, cls, zoom) {
    var a = this.o.assets;
    var pd = this.o.partnerList[id];
    var cx = pd && pd.card ? pd.card.cx : 0.5;
    var fy = pd && pd.card ? pd.card.faceY : 0.22;
    var z = zoom || 2.6;
    var hz = z * CUTIN_ASPECT;
    var px = Math.max(0, Math.min(100, (cx * z - 0.5) / (z - 1) * 100));
    var py = Math.max(0, Math.min(100, (fy * hz - 0.5) / (hz - 1) * 100));
    var d = el('div', 'ui-portrait ' + (cls || ''));
    d.style.backgroundImage = 'url("' + a.partnerCutinPrefix + id + a.ext + '")';
    d.style.backgroundSize = (z * 100) + '% auto';
    d.style.backgroundPosition = px + '% ' + py + '%';
    return d;
  };

  // 공통 머리줄: HOME 버튼 + 제목 (+ 오른쪽 요소)
  MenuUI.prototype._header = function (title, right) {
    var self = this;
    var bar = el('div', 'ui-header');
    bar.appendChild(button('ui-home', 'HOME', function () { self.show('lobby'); }));
    bar.appendChild(el('div', 'ui-title', title));
    if (right) bar.appendChild(right);
    else bar.appendChild(el('div', 'ui-header-pad'));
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

  // 화면 전환 (name: lobby / stages / party / codex / settings / battle). 결과는 showResult
  MenuUI.prototype.show = function (name) {
    this.screen = name;
    if (this.h.onScreenChange) this.h.onScreenChange(name);
    this._closeModal();
    this.countdown.classList.add('hidden');
    var L = this.layer;
    L.textContent = '';
    L.className = 'ui-layer ui-' + name;
    if (name === 'lobby') this._buildLobby(L);
    else if (name === 'stages') this._buildStages(L);
    else if (name === 'party') this._buildParty(L);
    else if (name === 'codex') this._buildCodex(L);
    else if (name === 'settings') this._buildSettings(L);
    else if (name === 'battle') this._buildBattle(L);
  };

  MenuUI.prototype._buildLobby = function (L) {
    var self = this;
    var top = el('div', 'ui-lobby-top');
    var acct = el('div', 'ui-account');
    acct.appendChild(el('div', 'ui-account-label', 'ACCOUNT'));
    acct.appendChild(el('div', 'ui-account-name', this.o.save.data.accountName));
    top.appendChild(acct);
    top.appendChild(button('ui-small', '설정', function () { self.show('settings'); }));
    L.appendChild(top);

    var hero = el('img', 'ui-lobby-hero');
    hero.src = this.o.assets.heroCutin;
    hero.alt = '';
    hero.draggable = false;
    L.appendChild(hero);

    var menu = el('div', 'ui-lobby-menu');
    var row1 = el('div', 'ui-row');
    row1.appendChild(button('ui-big ui-primary', '일반 전투', function () { self.show('stages'); }));
    row1.appendChild(button('ui-big', '무한 전투', function () { self.showToast('무한 전투는 준비 중입니다'); }));
    menu.appendChild(row1);
    var row2 = el('div', 'ui-row');
    row2.appendChild(button('', '캐릭터', function () { self.show('codex'); }));
    row2.appendChild(button('', '장비', function () { self.showToast('장비는 준비 중입니다'); }));
    row2.appendChild(button('', '소환', function () { self.showToast('소환은 준비 중입니다'); }));
    menu.appendChild(row2);
    L.appendChild(menu);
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
        card.appendChild(el('div', 'ui-stage-no', 'STAGE ' + st.stage));
        card.appendChild(el('div', 'ui-stage-region', st.region));
        card.appendChild(el('div', 'ui-stage-boss', 'BOSS  ' + boss.title + ' ' + boss.name));
        var status;
        if (!open) status = '잠김 · 이전 스테이지를 클리어하세요';
        else if (o.save.isCleared(idx)) status = '클리어 · 최고 기록 ' + formatTime(o.save.bestTime(idx));
        else status = '미클리어';
        card.appendChild(el('div', 'ui-stage-status', status));
        card.addEventListener('click', function () {
          if (!open) {
            self.showToast('이전 스테이지를 먼저 클리어하세요');
            return;
          }
          self.stageIndex = idx;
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
    L.appendChild(el('div', 'ui-party-stage', 'STAGE ' + st.stage + '  ' + st.region));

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
    L.appendChild(el('div', 'ui-hint', '슬롯을 고른 뒤 동료를 누르세요. 빈 슬롯으로 출전할 수 있습니다.'));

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
    foot.appendChild(button('', '뒤로', function () { self.show('stages'); }));
    foot.appendChild(button('ui-primary', '출전', function () { self.h.onStartBattle(self.stageIndex); }));
    L.appendChild(foot);
  };

  MenuUI.prototype._buildCodex = function (L) {
    var self = this;
    var o = this.o;
    L.appendChild(this._header('캐릭터'));
    var c = o.catalog[this.codexSel];
    var owned = o.save.isOwned(c.id);

    var detail = el('div', 'ui-codex-detail');
    var p = this._portrait(c.id, 'ui-codex-portrait' + (owned ? '' : ' unowned'), 2.0);
    p.style.borderColor = c.color;
    detail.appendChild(p);
    var info = el('div', 'ui-codex-info');
    var nameRow = el('div', 'ui-codex-name', c.name);
    nameRow.style.color = c.color;
    info.appendChild(nameRow);
    info.appendChild(el('div', 'ui-grade', stars(c.grade) + '  ' + c.element));
    info.appendChild(el('div', 'ui-codex-own' + (owned ? ' owned' : ''), owned ? '보유' : '미보유'));
    info.appendChild(el('div', 'ui-codex-skill-title', '액티브'));
    info.appendChild(el('div', 'ui-codex-skill', c.active));
    info.appendChild(el('div', 'ui-codex-skill-title', '패시브'));
    info.appendChild(el('div', 'ui-codex-skill', c.passive));
    if (!o.partnerList[c.id]) info.appendChild(el('div', 'ui-codex-note', '스킬 구현 준비 중 (편성 불가)'));
    detail.appendChild(info);
    L.appendChild(detail);

    var grid = el('div', 'ui-scroll ui-grid');
    for (var i = 0; i < o.catalog.length; i++) {
      (function (idx) {
        var cc = o.catalog[idx];
        var own = o.save.isOwned(cc.id);
        var tile = el('div', 'ui-tile' + (own ? '' : ' unowned') + (idx === self.codexSel ? ' selected' : ''));
        var pp = self._portrait(cc.id, 'ui-tile-portrait');
        pp.style.borderColor = cc.color;
        tile.appendChild(pp);
        tile.appendChild(el('div', 'ui-tile-name', cc.name));
        tile.appendChild(el('div', 'ui-grade ui-tile-grade', stars(cc.grade)));
        if (!own) tile.appendChild(el('div', 'ui-tile-badge', '미보유'));
        tile.addEventListener('click', function () {
          self.codexSel = idx;
          self.show('codex');
        });
        grid.appendChild(tile);
      })(i);
    }
    L.appendChild(grid);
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

    box.appendChild(el('div', 'ui-set-title', '데이터'));
    box.appendChild(button('ui-danger', '데이터 초기화', function () {
      self._openModal('데이터 초기화', '계정 이름, 편성, 클리어 기록이 모두 지워집니다.', [
        { text: '취소', cls: '', onClick: function () {} },
        { text: '초기화', cls: 'ui-danger', onClick: function () {
          self.h.onReset();
          self.show('settings');
          self.showToast('데이터를 초기화했습니다');
        } }
      ]);
    }));
    L.appendChild(box);
  };

  // 전투 화면: 일시정지 버튼만 (HOME 없음)
  MenuUI.prototype._buildBattle = function (L) {
    var self = this;
    L.appendChild(button('ui-pause', 'II', function () { self.h.onPause(); }));
  };

  // 일시정지 창: 진행(5초 카운트 후 재개) / 포기
  MenuUI.prototype.openPause = function () {
    var self = this;
    this._openModal('일시정지', '', [
      { text: '포기', cls: 'ui-danger', onClick: function () { self.h.onAbandon(); } },
      { text: '진행', cls: 'ui-primary', onClick: function () { self.h.onResume(); } }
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

  // 결과 화면 (r: { stageIndex, cleared, timeSec, newBest, abandoned })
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
    box.appendChild(el('div', 'ui-result-title', r.cleared ? 'STAGE CLEAR' : '패배'));
    if (r.cleared) {
      box.appendChild(el('div', 'ui-result-time', '클리어 시간 ' + formatTime(r.timeSec) + (r.newBest ? '  (최고 기록!)' : '')));
      // 획득 장비 아이콘 (장비 시스템 2단계에서 표시)
      box.appendChild(el('div', 'ui-result-loot'));
    } else {
      var line = r.abandoned ? ABANDON_LINE : DEFEAT_LINES[(Math.random() * DEFEAT_LINES.length) | 0];
      box.appendChild(el('div', 'ui-result-msg', line));
    }
    L.appendChild(box);
    var foot = el('div', 'ui-row ui-footer');
    foot.appendChild(button('', '재시도', function () { self.h.onRetry(); }));
    foot.appendChild(button('ui-primary', '확인', function () { self.show('party'); }));
    L.appendChild(foot);
  };

  POF.MenuUI = MenuUI;
})(window.POF = window.POF || {});
