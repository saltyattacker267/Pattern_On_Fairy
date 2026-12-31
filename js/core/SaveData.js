// 계정 저장 데이터 (localStorage, 기획서 1.1 데이터 영속성)
// - 계정 이름, 편성(슬롯별 동료 아이디, 빈 슬롯은 null), 스테이지 클리어 기록·최고 기록, 보유 동료
// - 장착 아티팩트(슬롯 인덱스 순 배열), 인벤토리(장착 제외, 최대 inventoryMax칸), 아티팩트 고유 번호 (기획서 2.1)
// - Gem(유일한 재화, 골드 폐지 2026-12-13), 피로도, 일일·주간 퀘스트, 소환 천장 카운트, 동료 중복 획득 횟수
// - 저장소를 쓸 수 없으면(사생활 보호 모드 등) 메모리에만 두고 계속 진행한다.
// - 구조가 바뀌면 KEY의 버전을 올리고, 읽을 때 빠진 항목은 기본값으로 채운다.
(function (POF) {
  'use strict';

  var KEY = 'pof_save_v2'; // v2 (2026-12-13): 주인공 장비 → 계정 아티팩트로 장착 데이터 구조 변경
  var STAT_UNIT = 10; // 피해·체력 단위. 예전 저장(하트 0.5 단위)의 아티팩트는 불러올 때 한 번 바꾼다 (2026-12-27)
  var ENERGY_REV = 1; // 아티팩트 에너지 효율 하향 단계. 하향 전 저장은 불러올 때 한 번 절반으로 바꾼다 (2026-12-31)
  var ENERGY_BACKUP_KEY = 'pof_save_v2_before_energy'; // 바꾸기 전 저장 사본 (밸런스를 되돌릴 때 쓴다)
  var GRADE_REV = 1; // 아티팩트 등급 개편 단계 (일반/고급/희귀 → 일반/희귀/영웅/전설). 이전 저장은 불러올 때 한 번 옮긴다 (2026-12-31)
  var GRADE_BACKUP_KEY = 'pof_save_v2_before_grades'; // 옮기기 전 저장 사본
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

  // 중복 획득 1회: 영혼석 +1. 최대 돌파까지 필요한 만큼 이미 있으면 Gem 환급. 반환: 환급 Gem (영혼석이면 0)
  function addDupe(data, id) {
    var bc = POF.Partners.breakthrough;
    var have = (data.breaks[id] || 0) * bc.cost + (data.stones[id] || 0);
    if (have < bc.max * bc.cost) {
      data.stones[id] = (data.stones[id] || 0) + 1;
      return 0;
    }
    var gem = POF.Breakthrough.refundGem(id);
    data.gem += gem;
    return gem;
  }

  SaveData.prototype._defaults = function () {
    var party = [];
    for (var i = 0; i < this.partySlots; i++) party.push(this._defaultParty[i] || null);
    // 계정 생성 시 전 슬롯 일반 등급 기본 아티팩트 장착 (기획서 2.1)
    var equipped = [];
    for (var p = 0; p < this.equipCfg.parts.length; p++) equipped.push(POF.Equipment.createBase(this.equipCfg, p, p + 1));
    return {
      accountName: DEFAULT_NAME,
      named: false,  // 처음 이름을 정했는지 (아니면 첫 화면에서 묻는다)
      tutorialDone: false,  // 시작 컷씬과 튜토리얼을 마쳤는지 (건너뛰어도 true)
      lobbyGuideSeen: false, // 메인 화면 안내를 봤는지 (건너뛰어도 true)
      feverHelpSeen: false, // 무한 전투 첫 진입 때 피버 도움말을 봤는지
      sound: { volume: POF.Sound.volumeDefault, muted: false }, // 효과음 음량 (0 ~ 1), 음소거
      music: { volume: POF.Sound.music.volumeDefault, muted: false }, // 배경 음악 음량, 음소거
      party: party,
      cleared: {},   // 스테이지 인덱스 -> true
      best: {},      // 스테이지 인덱스 -> 최고 클리어 시간 (초)
      endlessTop: [], // 무한 전투 처치 수 상위 기록 [{ kills, grades, timeSec, name, party, date }]
      season: { key: '', best: 0, got: {} }, // 무한 전투 시즌 보상: 시즌(연-월), 이번 시즌 최고 처치 수, 받은 단계 { 단계: true }
      owned: this._ownedDefault.slice(),
      newPartners: [], // 새로 얻고 아직 캐릭터 화면에서 보지 않은 동료 (알림 점). 아티팩트는 item.isNew
      equipped: equipped,
      inventory: [],
      statUnit: STAT_UNIT,
      energyRev: ENERGY_REV,
      gradeRev: GRADE_REV,
      nextUid: equipped.length + 1,
      gem: this.outCfg.gem.start,
      stamina: { value: this.outCfg.stamina.start, lastTs: this.now() },
      quests: POF.Quests.create(),
      summonLog: [], // 소환 기록 (최신 순) [{ t: 시각, k: 'partner' / 'artifact', id: 동료 아이디 또는 부위 인덱스, g: 등급 }]
      pity: 0,       // 마지막 5성 페어리 이후 소환 횟수 (천장)
      stones: {},    // 동료 아이디 -> 영혼석 (중복 획득 1회 = 1개)
      breaks: {}     // 동료 아이디 -> 돌파 단계 (없으면 0)
    };
  };

  SaveData.prototype.load = function () {
    var d = this._defaults();
    try {
      var raw = window.localStorage.getItem(KEY);
      if (raw) {
        var saved = JSON.parse(raw);
        if (typeof saved.accountName === 'string' && saved.accountName.length > 0) d.accountName = saved.accountName;
        // 이 항목이 생기기 전 저장은 기본 이름이 아니면 이미 정한 것으로 본다
        d.named = saved.named === true || d.accountName !== DEFAULT_NAME;
        d.feverHelpSeen = saved.feverHelpSeen === true;
        d.tutorialDone = saved.tutorialDone !== false; // 튜토리얼이 생기기 전 저장은 마친 것으로 본다
        d.lobbyGuideSeen = saved.lobbyGuideSeen === undefined ? d.tutorialDone : saved.lobbyGuideSeen === true; // 안내가 생기기 전부터 하던 저장은 본 것으로 본다
        if (saved.sound && saved.sound.volume >= 0 && saved.sound.volume <= 1) {
          d.sound = { volume: saved.sound.volume, muted: saved.sound.muted === true };
        }
        if (saved.music && saved.music.volume >= 0 && saved.music.volume <= 1) {
          d.music = { volume: saved.music.volume, muted: saved.music.muted === true };
        }
        if (saved.party && saved.party.length) {
          for (var i = 0; i < this.partySlots; i++) d.party[i] = saved.party[i] || null;
        }
        if (saved.cleared) d.cleared = saved.cleared;
        if (saved.best) d.best = saved.best;
        if (Array.isArray(saved.endlessTop)) d.endlessTop = saved.endlessTop;
        if (saved.season && saved.season.got) d.season = saved.season;
        if (saved.owned && saved.owned.length) d.owned = saved.owned;
        if (saved.newPartners) d.newPartners = saved.newPartners;
        if (saved.equipped && saved.equipped.length === d.equipped.length) d.equipped = saved.equipped;
        if (saved.inventory) d.inventory = saved.inventory;
        var oldGrades = saved.gradeRev !== GRADE_REV;
        if (oldGrades) {
          if (window.localStorage.getItem(GRADE_BACKUP_KEY) == null) window.localStorage.setItem(GRADE_BACKUP_KEY, raw);
          if (saved.equipped && d.equipped === saved.equipped) this._moveGrades(d.equipped);
          this._moveGrades(d.inventory);
        }
        if (saved.statUnit !== STAT_UNIT) {
          if (saved.equipped && d.equipped === saved.equipped) this._convertUnits(d.equipped);
          this._convertUnits(d.inventory);
        }
        if (saved.energyRev !== ENERGY_REV) {
          if (window.localStorage.getItem(ENERGY_BACKUP_KEY) == null) window.localStorage.setItem(ENERGY_BACKUP_KEY, raw);
          if (saved.equipped && d.equipped === saved.equipped) this._halveEnergy(d.equipped);
          this._halveEnergy(d.inventory);
        }
        if (oldGrades) { // 수치 단위를 맞춘 뒤에 새 등급의 최소 주옵션까지 올린다
          this._raiseToMin(d.equipped);
          this._raiseToMin(d.inventory);
        }
        if (typeof saved.nextUid === 'number') d.nextUid = saved.nextUid;
        if (typeof saved.gem === 'number') d.gem = saved.gem;
        if (saved.stamina && typeof saved.stamina.value === 'number') d.stamina = saved.stamina;
        if (saved.quests && saved.quests.daily && saved.quests.weekly) d.quests = saved.quests;
        if (Array.isArray(saved.summonLog)) d.summonLog = saved.summonLog;
        if (typeof saved.pity === 'number') d.pity = saved.pity;
        if (saved.stones) d.stones = saved.stones;
        if (saved.breaks) d.breaks = saved.breaks;
        // 돌파가 생기기 전 저장: 중복 획득 횟수를 같은 수의 영혼석으로 옮긴다 (넘치면 Gem 환급)
        if (saved.dupes) {
          for (var id in saved.dupes) {
            for (var n = 0; n < saved.dupes[id]; n++) addDupe(d, id);
          }
        }
      }
    } catch (e) { /* 손상되었거나 저장소 사용 불가: 기본값 */ }
    this.data = d;
    this._sortInventory();
  };

  // 예전 단위 아티팩트 변환: 최대 HP는 10배, 공격력은 그 등급의 새 최고값 (의장검은 10배보다 낮게 조정했다)
  SaveData.prototype._convertUnits = function (items) {
    var cfg = this.equipCfg;
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (!it) continue;
      var stat = cfg.parts[it.part].main;
      if (stat === 'maxHp') it.main = Math.round(it.main * STAT_UNIT);
      else if (stat === 'attack') it.main = cfg.grades[it.grade].main.attack[1];
      for (var s = 0; s < it.subs.length; s++) {
        if (it.subs[s].stat === 'maxHp') it.subs[s].value = Math.round(it.subs[s].value * STAT_UNIT);
      }
    }
  };

  // 등급 개편 전 아티팩트 변환: 이전 희귀(2) → 전설(3). 이전 고급(1)은 같은 칸의 희귀(1)가 된다. 능력치는 그대로 둔다
  SaveData.prototype._moveGrades = function (items) {
    for (var i = 0; i < items.length; i++) {
      if (items[i] && items[i].grade === 2) items[i].grade = 3;
    }
  };

  // 새 등급의 최소 주옵션보다 낮으면 최소값으로 올린다 (내리지는 않는다)
  SaveData.prototype._raiseToMin = function (items) {
    var cfg = this.equipCfg;
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (!it) continue;
      it.main = Math.max(it.main, cfg.grades[it.grade].main[cfg.parts[it.part].main][0]);
    }
  };

  // 하향 전 아티팩트 변환: 에너지 획득 효율을 절반으로 (1% 단위 반올림)
  SaveData.prototype._halveEnergy = function (items) {
    var cfg = this.equipCfg;
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (!it) continue;
      if (cfg.parts[it.part].main === 'energyEff') it.main = Math.round(it.main * 50) / 100;
      for (var s = 0; s < it.subs.length; s++) {
        if (it.subs[s].stat === 'energyEff') it.subs[s].value = Math.round(it.subs[s].value * 50) / 100;
      }
    }
  };

  SaveData.prototype.save = function () {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(this.data));
    } catch (e) { /* 저장 실패는 무시 (메모리 값으로 계속) */ }
  };

  // 데이터 초기화 (설정 화면). 소리 설정은 게임 진행이 아니므로 그대로 둔다
  SaveData.prototype.reset = function () {
    var sound = this.data.sound;
    var music = this.data.music;
    this.data = this._defaults();
    this.data.sound = sound;
    this.data.music = music;
    this.save();
  };

  // kind: 'sound' 효과음 / 'music' 배경 음악
  SaveData.prototype.setVolume = function (kind, volume, muted) {
    this.data[kind].volume = Math.round(Math.min(1, Math.max(0, volume)) * 100) / 100;
    this.data[kind].muted = muted;
    this.save();
  };

  SaveData.prototype.setAccountName = function (name) {
    var n = String(name).replace(/^\s+|\s+$/g, '');
    if (n.length === 0) n = DEFAULT_NAME;
    if (n.length > NAME_MAX) n = n.substring(0, NAME_MAX);
    this.data.accountName = n;
    this.data.named = true;
    this.save();
    return n;
  };

  SaveData.prototype.markTutorialDone = function () {
    this.data.tutorialDone = true;
    this.save();
  };

  SaveData.prototype.markLobbyGuideSeen = function () {
    this.data.lobbyGuideSeen = true;
    this.save();
  };

  SaveData.prototype.markFeverHelpSeen = function () {
    this.data.feverHelpSeen = true;
    this.save();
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
  // 무한 전투 최고 처치 수 (기록이 없으면 0)
  SaveData.prototype.endlessBest = function () {
    return this.data.endlessTop.length > 0 ? this.data.endlessTop[0].kills : 0;
  };

  // 무한 전투 기록 저장: 처치 수가 많은 순으로 max개만 남긴다. 같은 처치 수는 버틴 시간이 짧은(더 빨리 잡은) 기록이 위.
  // 반환: 순위 (1부터, 순위에 들지 못했거나 처치가 없으면 0)
  SaveData.prototype.recordEndless = function (kills, grades, timeSec, max) {
    if (kills <= 0) return 0;
    var top = this.data.endlessTop;
    var pos = 0;
    while (pos < top.length && (top[pos].kills > kills || (top[pos].kills === kills && top[pos].timeSec <= timeSec))) pos++;
    if (pos >= max) return 0;
    var g = {};
    for (var k in grades) g[k] = grades[k];
    top.splice(pos, 0, { kills: kills, grades: g, timeSec: timeSec, name: this.data.accountName, party: this.data.party.slice(), date: this.now() });
    if (top.length > max) top.length = max;
    this.save();
    return pos + 1;
  };

  function monthKey(ms) {
    return POF.Quests.dayKey(ms).slice(0, 7);
  }

  // 이번 시즌 상태. 달이 바뀌었으면 처음부터 (기기 날짜를 되돌려도 다시 받지 못하게 뒤로는 가지 않는다)
  SaveData.prototype.season = function () {
    var key = monthKey(this.now());
    if (key > this.data.season.key) {
      var best = 0;
      var top = this.data.endlessTop; // 시즌 보상이 생기기 전에 세운 이번 달 기록도 인정한다
      for (var i = 0; i < top.length; i++) if (monthKey(top[i].date) === key && top[i].kills > best) best = top[i].kills;
      this.data.season = { key: key, best: best, got: {} };
    }
    return this.data.season;
  };

  // 한 판이 끝났을 때: 시즌 최고 처치 수를 올린다
  SaveData.prototype.addSeasonKills = function (kills) {
    var s = this.season();
    if (kills <= s.best) return;
    s.best = kills;
    this.save();
  };

  SaveData.prototype.canClaimSeason = function (step) {
    var s = this.season();
    var cfg = this.outCfg.season;
    return step >= 1 && step <= cfg.steps && !s.got[step] && s.best >= step * cfg.every;
  };

  // 받을 수 있는 시즌 보상이 있는지 (빨간 점)
  SaveData.prototype.hasSeasonReward = function () {
    for (var i = 1; i <= this.outCfg.season.steps; i++) if (this.canClaimSeason(i)) return true;
    return false;
  };

  // 한 단계의 보상을 받는다. 반환: 받은 Gem (받을 수 없으면 0)
  SaveData.prototype.claimSeason = function (step) {
    if (!this.canClaimSeason(step)) return 0;
    this.data.season.got[step] = true;
    this.data.gem += this.outCfg.season.gem;
    this.save();
    return this.outCfg.season.gem;
  };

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

  // 획득 장비를 인벤토리에 넣는다 (퀘스트 '아티팩트 획득'에 반영). 가득 차 있으면 false
  SaveData.prototype.addItem = function (item) {
    if (this.inventoryFull()) return false;
    item.isNew = true;
    this.data.inventory.push(item);
    this._sortInventory();
    this.addQuestProgress('item', 1);
    this.save();
    return true;
  };

  // 인벤토리 장비 장착: 같은 부위의 장착 장비와 1:1 맞교체 (기존 장비는 같은 칸으로)
  SaveData.prototype.equip = function (invIndex) {
    var inv = this.data.inventory;
    var item = inv[invIndex];
    if (!item) return;
    delete item.isNew;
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

  // 받을 수 있는 퀘스트 보상을 모두 받는다. 받은 Gem 합계
  SaveData.prototype.claimAllQuests = function () {
    var gem = POF.Quests.claimAll(this.data.quests, this.outCfg.quests, this._questLoop());
    this.data.gem += gem;
    this.save();
    return gem;
  };

  SaveData.prototype.hasQuestReward = function () {
    return POF.Quests.anyClaimable(this.data.quests, this.outCfg.quests);
  };

  // ----- 동료 돌파 (기획서 2.4) -----
  SaveData.prototype.breakLevel = function (id) {
    return this.data.breaks[id] || 0;
  };

  SaveData.prototype.stoneCount = function (id) {
    return this.data.stones[id] || 0;
  };

  // 보유 + 스킬이 구현된 동료 + 최대 돌파 전 + 영혼석 충분
  SaveData.prototype.canBreak = function (id) {
    var bc = POF.Partners.breakthrough;
    return this.isOwned(id) && !!POF.Partners.list[id] && this.breakLevel(id) < bc.max && this.stoneCount(id) >= bc.cost;
  };

  SaveData.prototype.hasBreakable = function () {
    for (var i = 0; i < this.data.owned.length; i++) if (this.canBreak(this.data.owned[i])) return true;
    return false;
  };

  // 돌파 1회. 영혼석 차감과 단계 상승을 먼저 저장하고, 연출은 화면이 나중에 보여 준다
  SaveData.prototype.breakThrough = function (id) {
    if (!this.canBreak(id)) return false;
    this.data.stones[id] -= POF.Partners.breakthrough.cost;
    this.data.breaks[id] = this.breakLevel(id) + 1;
    this.save();
    return true;
  };

  // 테스트 빌드: 보유 동료 전원에게 영혼석 1개씩 (최대 돌파분까지만)
  SaveData.prototype.grantTestStones = function () {
    var bc = POF.Partners.breakthrough;
    for (var i = 0; i < this.data.owned.length; i++) {
      var id = this.data.owned[i];
      if (this.breakLevel(id) * bc.cost + this.stoneCount(id) < bc.max * bc.cost) addDupe(this.data, id);
    }
    this.save();
  };

  // ----- 새로 얻은 것 알림 -----
  SaveData.prototype.hasNewItem = function () {
    for (var i = 0; i < this.data.inventory.length; i++) if (this.data.inventory[i].isNew) return true;
    return false;
  };

  SaveData.prototype.isNewPartner = function (id) {
    return this.data.newPartners.indexOf(id) >= 0;
  };

  SaveData.prototype.seeItem = function (item) {
    if (!item.isNew) return;
    delete item.isNew;
    this.save();
  };

  SaveData.prototype.seePartner = function (id) {
    var i = this.data.newPartners.indexOf(id);
    if (i < 0) return;
    this.data.newPartners.splice(i, 1);
    this.save();
  };

  // 화면을 나갈 때 남은 알림을 모두 지운다
  SaveData.prototype.seeAllItems = function () {
    for (var i = 0; i < this.data.inventory.length; i++) delete this.data.inventory[i].isNew;
    this.save();
  };

  SaveData.prototype.seeAllPartners = function () {
    this.data.newPartners = [];
    this.save();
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
    var items = 0;
    var log = this.data.summonLog;
    var logTime = this.now();
    for (var i = 0; i < results.length; i++) {
      var r = results[i];
      log.unshift({ t: logTime, k: r.kind, id: r.kind === 'artifact' ? r.item.part : r.id, g: r.grade });
      if (r.kind === 'artifact') {
        r.item.isNew = true;
        this.data.inventory.push(r.item);
        items++;
      } else if (this.isOwned(r.id)) {
        r.dupe = true;
        r.refund = addDupe(this.data, r.id);
      } else {
        r.isNew = true;
        this.data.owned.push(r.id);
        this.data.newPartners.push(r.id);
      }
    }
    if (log.length > sc.logMax) log.length = sc.logMax;
    this._sortInventory();
    this.refreshQuests();
    POF.Quests.add(this.data.quests, this.outCfg.quests, 'item', items); // 소환으로 얻은 아티팩트도 획득으로 센다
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
