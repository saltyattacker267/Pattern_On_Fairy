// 몬스터 / 보스 스프라이트 로더
// - 경로는 Balance.assets에서 조합하며, 스테이지 시작 시 1회만 문자열을 만든다 (프레임 내 결합 없음).
// - 파일이 없거나 로드 전이면 null을 반환하고, 그리는 쪽이 임시 벡터 그림으로 대체한다.
//   assets/ 폴더에 규격 파일명으로 이미지를 넣으면 코드 수정 없이 교체된다.
(function (POF) {
  'use strict';

  function SpriteCache(assetsCfg) {
    this.cfg = assetsCfg;
    this._monsters = {};  // 아이디 -> 항목
    this._bosses = {};    // 스테이지번호 -> [페이즈별 항목]
    this._hero = null;    // 주인공 백뷰 (최초 요청 시 로드)
    this._heroCutin = null; // 주인공 기본 일러스트 (피버 컷인 크롭, 최초 요청 시 로드)
    this._partners = {};  // 동료 아이디 -> 컷인 일러스트 항목 (초상화·컷인 크롭용)
    this._partnerBacks = {}; // 동료 아이디 -> { left, right } 전투 백뷰 항목 (중단 플레이어 필드, 이미지가 바라보는 방향별)
  }

  function load(path) {
    var entry = { img: null, ok: false };
    if (typeof Image === 'undefined') return entry;
    var img = new Image();
    img.onload = function () { entry.ok = img.naturalWidth > 0; };
    img.onerror = function () { entry.ok = false; };
    img.src = path;
    entry.img = img;
    return entry;
  }

  // 스테이지에 등장하는 몬스터 3종과 보스 페이즈 이미지를 미리 요청한다 (이미 요청한 것은 건너뜀)
  SpriteCache.prototype.preloadStage = function (stage, boss) {
    var c = this.cfg;
    var keys = ['normal', 'elite', 'assault'];
    for (var i = 0; i < keys.length; i++) {
      var id = stage[keys[i]].id;
      if (!this._monsters[id]) this._monsters[id] = load(c.monsterPrefix + id + c.ext);
    }
    if (!this._bosses[boss.stage]) {
      var list = [];
      for (var p = 0; p < boss.phases.length; p++) {
        list.push(load(c.bossPrefix + boss.stage + '_phase_' + (p + 1) + c.ext));
      }
      this._bosses[boss.stage] = list;
    }
  };

  SpriteCache.prototype.hero = function () {
    if (!this._hero) this._hero = load(this.cfg.hero);
    return this._hero.ok ? this._hero.img : null;
  };

  SpriteCache.prototype.heroCutin = function () {
    if (!this._heroCutin) this._heroCutin = load(this.cfg.heroCutin);
    return this._heroCutin.ok ? this._heroCutin.img : null;
  };

  // 동료 컷인 일러스트 미리 요청 (편성 시 1회)
  SpriteCache.prototype.preloadPartner = function (id) {
    if (!this._partners[id]) this._partners[id] = load(this.cfg.partnerCutinPrefix + id + this.cfg.ext);
  };

  SpriteCache.prototype.partner = function (id) {
    var e = this._partners[id];
    return e && e.ok ? e.img : null;
  };

  // 동료 전투 백뷰 미리 요청 (편성 시 1회). 고개 방향별 두 장: battle_back_[id]_left / _right
  SpriteCache.prototype.preloadPartnerBack = function (id) {
    if (this._partnerBacks[id]) return;
    var c = this.cfg;
    this._partnerBacks[id] = {
      left: load(c.partnerBackPrefix + id + '_left' + c.ext),
      right: load(c.partnerBackPrefix + id + '_right' + c.ext)
    };
  };

  // facing: 'left' / 'right' (이미지 속 캐릭터가 바라보는 방향)
  SpriteCache.prototype.partnerBack = function (id, facing) {
    var pair = this._partnerBacks[id];
    if (!pair) return null;
    var e = facing === 'right' ? pair.right : pair.left;
    return e.ok ? e.img : null;
  };

  SpriteCache.prototype.monster = function (id) {
    var e = this._monsters[id];
    return e && e.ok ? e.img : null;
  };

  SpriteCache.prototype.boss = function (stageNo, phaseIndex) {
    var list = this._bosses[stageNo];
    if (!list) return null;
    var e = list[phaseIndex];
    return e && e.ok ? e.img : null;
  };

  POF.SpriteCache = SpriteCache;
})(window.POF = window.POF || {});
