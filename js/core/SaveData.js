// 계정 저장 데이터 (localStorage, 기획서 1.1 데이터 영속성)
// - 계정 이름, 편성(슬롯별 동료 아이디, 빈 슬롯은 null), 스테이지 클리어 기록·최고 기록, 보유 동료
// - 저장소를 쓸 수 없으면(사생활 보호 모드 등) 메모리에만 두고 계속 진행한다.
// - 구조가 바뀌면 KEY의 버전을 올리고, 읽을 때 빠진 항목은 기본값으로 채운다.
(function (POF) {
  'use strict';

  var KEY = 'pof_save_v1';
  var DEFAULT_NAME = '요정 기사';
  var NAME_MAX = 12;

  function SaveData(partySlots, defaultParty, ownedDefault) {
    this.partySlots = partySlots;
    this._defaultParty = defaultParty;
    this._ownedDefault = ownedDefault;
    this.data = null;
    this.load();
  }

  SaveData.NAME_MAX = NAME_MAX;

  SaveData.prototype._defaults = function () {
    var party = [];
    for (var i = 0; i < this.partySlots; i++) party.push(this._defaultParty[i] || null);
    return {
      accountName: DEFAULT_NAME,
      party: party,
      cleared: {},   // 스테이지 인덱스 -> true
      best: {},      // 스테이지 인덱스 -> 최고 클리어 시간 (초)
      owned: this._ownedDefault.slice()
    };
  };

  SaveData.prototype.load = function () {
    var d = this._defaults();
    try {
      var raw = window.localStorage.getItem(KEY);
      if (raw) {
        var saved = JSON.parse(raw);
        if (typeof saved.accountName === 'string' && saved.accountName.length > 0) d.accountName = saved.accountName;
        if (saved.party && saved.party.length) {
          for (var i = 0; i < this.partySlots; i++) d.party[i] = saved.party[i] || null;
        }
        if (saved.cleared) d.cleared = saved.cleared;
        if (saved.best) d.best = saved.best;
        if (saved.owned && saved.owned.length) d.owned = saved.owned;
      }
    } catch (e) { /* 손상되었거나 저장소 사용 불가: 기본값 */ }
    this.data = d;
  };

  SaveData.prototype.save = function () {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(this.data));
    } catch (e) { /* 저장 실패는 무시 (메모리 값으로 계속) */ }
  };

  // 데이터 초기화 (설정 화면)
  SaveData.prototype.reset = function () {
    this.data = this._defaults();
    this.save();
  };

  SaveData.prototype.setAccountName = function (name) {
    var n = String(name).replace(/^\s+|\s+$/g, '');
    if (n.length === 0) n = DEFAULT_NAME;
    if (n.length > NAME_MAX) n = n.substring(0, NAME_MAX);
    this.data.accountName = n;
    this.save();
    return n;
  };

  SaveData.prototype.setParty = function (slot, id) {
    this.data.party[slot] = id || null;
    this.save();
  };

  SaveData.prototype.isOwned = function (id) {
    return this.data.owned.indexOf(id) >= 0;
  };

  SaveData.prototype.isCleared = function (stageIndex) {
    return this.data.cleared[stageIndex] === true;
  };

  SaveData.prototype.bestTime = function (stageIndex) {
    var t = this.data.best[stageIndex];
    return typeof t === 'number' ? t : -1;
  };

  // 클리어 기록. 최고 기록을 갱신했으면 true
  SaveData.prototype.recordClear = function (stageIndex, timeSec) {
    this.data.cleared[stageIndex] = true;
    var prev = this.bestTime(stageIndex);
    var better = prev < 0 || timeSec < prev;
    if (better) this.data.best[stageIndex] = timeSec;
    this.save();
    return better;
  };

  // 해금 규칙: 1스테이지는 처음부터, 나머지는 이전 스테이지 클리어 시 (unlockAll이면 전부 열림)
  SaveData.prototype.isUnlocked = function (stageIndex, unlockAll) {
    if (unlockAll || stageIndex === 0) return true;
    return this.isCleared(stageIndex - 1);
  };

  POF.SaveData = SaveData;
})(window.POF = window.POF || {});
