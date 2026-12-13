// 계정 저장 데이터 (localStorage, 기획서 1.1 데이터 영속성)
// - 계정 이름, 편성(슬롯별 동료 아이디, 빈 슬롯은 null), 스테이지 클리어 기록·최고 기록, 보유 동료
// - 장착 아티팩트(슬롯 인덱스 순 배열), 인벤토리(장착 제외, 최대 inventoryMax칸), 아티팩트 고유 번호 (기획서 2.1)
// - Gem(유일한 재화, 골드 폐지 2026-12-13), 피로도, 일일·주간 퀘스트, 소환 천장 카운트, 동료 중복 획득 횟수
// - 저장소를 쓸 수 없으면(사생활 보호 모드 등) 메모리에만 두고 계속 진행한다.
// - 구조가 바뀌면 KEY의 버전을 올리고, 읽을 때 빠진 항목은 기본값으로 채운다.
(function (POF) {
  'use strict';

  var KEY = 'pof_save_v2'; // v2 (2026-12-13): 주인공 장비 → 계정 아티팩트로 장착 데이터 구조 변경
  var DEFAULT_NAME = '요정 기사';
  var NAME_MAX = 12;

  // now: 현재 시각 함수 (테스트 시 주입, 기본 Date.now)
  function SaveData(partySlots, defaultParty, ownedDefault, equipCfg, outCfg, now) {
    this.partySlots = partySlots;
    this._defaultParty = defaultParty;
    this._ownedDefault = ownedDefault;
    this.equipCfg = equipCfg;
    this.outCfg = outCfg;
    this.now = now || Date.now;
    this.data = null;
    this.load();
  }

  SaveData.NAME_MAX = NAME_MAX;

  SaveData.prototype._defaults = function () {
    var party = [];
    for (var i = 0; i < this.partySlots; i++) party.push(this._defaultParty[i] || null);
    // 계정 생성 시 전 슬롯 일반 등급 기본 아티팩트 장착 (기획서 2.1)
    var equipped = [];
    for (var p = 0; p < this.equipCfg.parts.length; p++) equipped.push(POF.Equipment.createBase(this.equipCfg, p, p + 1));
    return {
      accountName: DEFAULT_NAME,
      party: party,
      cleared: {},   // 스테이지 인덱스 -> true
      best: {},      // 스테이지 인덱스 -> 최고 클리어 시간 (초)
      owned: this._ownedDefault.slice(),
      equipped: equipped,
      inventory: [],
      nextUid: equipped.length + 1,
      gem: this.outCfg.gem.start,
      stamina: { value: this.outCfg.stamina.start, lastTs: this.now() },
      quests: POF.Quests.create(),
      pity: 0,       // 마지막 5성 페어리 이후 소환 횟수 (천장)
      dupes: {}      // 동료 아이디 -> 중복 획득 횟수 (돌파 구현 전까지 기록만)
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
        if (saved.equipped && saved.equipped.length === d.equipped.length) d.equipped = saved.equipped;
        if (saved.inventory) d.inventory = saved.inventory;
        if (typeof saved.nextUid === 'number') d.nextUid = saved.nextUid;
        if (typeof saved.gem === 'number') d.gem = saved.gem;
        if (saved.stamina && typeof saved.stamina.value === 'number') d.stamina = saved.stamina;
        if (saved.quests && saved.quests.daily && saved.quests.weekly) d.quests = saved.quests;
        if (typeof saved.pity === 'number') d.pity = saved.pity;
        if (saved.dupes) d.dupes = saved.dupes;
      }
    } catch (e) { /* 손상되었거나 저장소 사용 불가: 기본값 */ }
    this.data = d;
    this._sortInventory();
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

  SaveData.prototype.newUid = function () {
    return this.data.nextUid++;
  };

  // 인벤토리 기본 정렬 (2026-12-13 사용자 요청, 정렬 옵션 없음): 종류(부위 순서) → 등급 높은 순 → 획득 순
  // 실제 배열을 정렬해 화면 칸 번호와 인벤토리 인덱스를 같게 유지한다 (획득·장착 교체 때만 호출)
  SaveData.prototype._sortInventory = function () {
    this.data.inventory.sort(function (a, b) {
      if (a.part !== b.part) return a.part - b.part;
      if (a.grade !== b.grade) return b.grade - a.grade;
      return a.uid - b.uid;
    });
  };

  SaveData.prototype.inventoryFull = function () {
    return this.data.inventory.length >= this.equipCfg.inventoryMax;
  };

  // 획득 장비를 인벤토리에 넣는다. 가득 차 있으면 false
  SaveData.prototype.addItem = function (item) {
    if (this.inventoryFull()) return false;
    this.data.inventory.push(item);
    this._sortInventory();
    this.save();
    return true;
  };

  // 인벤토리 장비 장착: 같은 부위의 장착 장비와 1:1 맞교체 (기존 장비는 같은 칸으로)
  SaveData.prototype.equip = function (invIndex) {
    var inv = this.data.inventory;
    var item = inv[invIndex];
    if (!item) return;
    inv[invIndex] = this.data.equipped[item.part];
    this.data.equipped[item.part] = item;
    this._sortInventory();
    this.save();
  };

  // 인벤토리 아티팩트 판매 (장착 중인 아티팩트는 판매 불가). 받은 Gem을 돌려준다
  SaveData.prototype.sell = function (invIndex) {
    return this.sellMany([invIndex]);
  };

  // 여러 개 판매 (인벤토리 인덱스 목록). 받은 Gem 합계
  SaveData.prototype.sellMany = function (indices) {
    var inv = this.data.inventory;
    var sorted = indices.slice().sort(function (a, b) { return b - a; });
    var total = 0;
    for (var i = 0; i < sorted.length; i++) {
      if (i > 0 && sorted[i] === sorted[i - 1]) continue;
      var item = inv[sorted[i]];
      if (!item) continue;
      total += this.equipCfg.grades[item.grade].sellGem;
      inv.splice(sorted[i], 1);
    }
    this.data.gem += total;
    this.save();
    return total;
  };

  // 지정 등급 이하 인벤토리 인덱스 목록 (일괄 판매용)
  SaveData.prototype.indicesAtOrBelow = function (maxGrade) {
    var out = [];
    for (var i = 0; i < this.data.inventory.length; i++) {
      if (this.data.inventory[i].grade <= maxGrade) out.push(i);
    }
    return out;
  };

  // 판매가 합계 (인벤토리 인덱스 목록)
  SaveData.prototype.sellValue = function (indices) {
    var total = 0;
    for (var i = 0; i < indices.length; i++) {
      var item = this.data.inventory[indices[i]];
      if (item) total += this.equipCfg.grades[item.grade].sellGem;
    }
    return total;
  };

  SaveData.prototype.addGem = function (n) {
    this.data.gem += n;
    this.save();
  };

  // ----- 피로도 -----
  SaveData.prototype.stamina = function () {
    POF.Stamina.update(this.data.stamina, this.outCfg.stamina, this.now());
    return this.data.stamina.value;
  };

  SaveData.prototype.staminaNextSec = function () {
    POF.Stamina.update(this.data.stamina, this.outCfg.stamina, this.now());
    return POF.Stamina.nextSec(this.data.stamina, this.outCfg.stamina, this.now());
  };

  // 출전 가능 (클리어 시 소모량 이상 남음)
  SaveData.prototype.canStartStage = function () {
    return this.stamina() >= this.outCfg.stamina.clearCost;
  };

  SaveData.prototype.spendClearStamina = function () {
    var ok = POF.Stamina.spend(this.data.stamina, this.outCfg.stamina, this.outCfg.stamina.clearCost, this.now());
    this.save();
    return ok;
  };

  SaveData.prototype.refillStamina = function () {
    POF.Stamina.refill(this.data.stamina, this.outCfg.stamina, this.now());
    this.save();
  };

  // ----- 퀘스트 -----
  SaveData.prototype._questLoop = function () {
    return this.outCfg.build === 'proto';
  };

  // 날짜·주 변경 확인 (화면 진입 시)
  SaveData.prototype.refreshQuests = function () {
    if (POF.Quests.refresh(this.data.quests, this.outCfg.quests, this.now())) this.save();
  };

  SaveData.prototype.addQuestProgress = function (type, n) {
    if (n <= 0) return;
    this.refreshQuests();
    POF.Quests.add(this.data.quests, this.outCfg.quests, type, n);
    this.save();
  };

  SaveData.prototype.claimQuest = function (period, id) {
    var gem = POF.Quests.claim(this.data.quests, this.outCfg.quests, period, id, this._questLoop());
    this.data.gem += gem;
    this.save();
    return gem;
  };

  SaveData.prototype.claimDailyBonus = function () {
    var gem = POF.Quests.claimBonus(this.data.quests, this.outCfg.quests, this._questLoop());
    this.data.gem += gem;
    this.save();
    return gem;
  };

  // 테스트 빌드: 일일·주간 퀘스트 즉시 초기화
  SaveData.prototype.resetQuests = function () {
    POF.Quests.resetDaily(this.data.quests, this.outCfg.quests);
    POF.Quests.resetWeekly(this.data.quests);
    this.save();
  };

  // ----- 소환 -----
  // n회 소환. Gem 부족이면 'gem', 인벤토리 공간 부족이면 'space', 성공이면 결과 배열
  // 어뷰징 방지 원칙 (2026-12-13 사용자 요청): Gem 차감·천장·결과 지급을 한 번에 확정·저장한 뒤 결과를 돌려주고,
  // 연출(SummonFx)은 그 뒤에 보여주기만 한다. 연출 도중 게임을 꺼도 소환은 무효화되지 않는다.
  // 서버 저장 전환 시: 뽑기·차감·지급은 서버가 한 트랜잭션으로 처리하고, 클라이언트는 응답(확정 결과)을 받은 뒤에만 연출한다.
  SaveData.prototype.summon = function (n, catalog, random) {
    var sc = this.outCfg.summon;
    var cost = n >= 10 ? sc.cost10 : sc.cost1 * n;
    if (this.data.gem < cost) return 'gem';
    if (this.data.inventory.length + n > this.equipCfg.inventoryMax) return 'space';
    var self = this;
    var st = { pity: this.data.pity };
    var results = POF.Summon.roll(st, {
      cfg: sc,
      catalog: catalog,
      equip: this.equipCfg,
      newUid: function () { return self.data.nextUid++; },
      random: random || Math.random
    }, n);
    this.data.pity = st.pity;
    this.data.gem -= cost;
    for (var i = 0; i < results.length; i++) {
      var r = results[i];
      if (r.kind === 'artifact') {
        this.data.inventory.push(r.item);
      } else if (this.isOwned(r.id)) {
        r.dupe = true;
        this.data.dupes[r.id] = (this.data.dupes[r.id] || 0) + 1;
      } else {
        r.isNew = true;
        this.data.owned.push(r.id);
      }
    }
    this._sortInventory();
    this.refreshQuests();
    POF.Quests.add(this.data.quests, this.outCfg.quests, 'summon', n);
    this.save();
    return results;
  };

  // 해금 규칙: 1스테이지는 처음부터, 나머지는 이전 스테이지 클리어 시 (unlockAll이면 전부 열림)
  SaveData.prototype.isUnlocked = function (stageIndex, unlockAll) {
    if (unlockAll || stageIndex === 0) return true;
    return this.isCleared(stageIndex - 1);
  };

  POF.SaveData = SaveData;
})(window.POF = window.POF || {});
