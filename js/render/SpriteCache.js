// 몬스터 / 보스 스프라이트 로더
// - 경로는 Balance.assets에서 조합하며, 스테이지 시작 시 1회만 문자열을 만든다 (프레임 내 결합 없음).
// - 파일이 없거나 로드 전이면 null을 반환한다. 파일이 없으면 그리는 쪽이 임시 벡터 그림으로 대체하고,
//   불러오는 중(loading)이면 아무것도 그리지 않는다.
//   assets/ 폴더에 규격 파일명으로 이미지를 넣으면 코드 수정 없이 교체된다.
(function (POF) {
  'use strict';

  function SpriteCache(assetsCfg) {
    this.cfg = assetsCfg;
    this._monsters = {};  // 아이디 -> 항목
    this._bosses = {};    // 스테이지번호 -> { idle, joint, segment, segmentV(골렘만) }
    this._dizzy = null;   // 그로기 헤롱거림 표시 (보스 공용)
    this._hero = null;    // 주인공 백뷰 (최초 요청 시 로드)
    this._heroCutin = null; // 주인공 기본 일러스트 (피버 컷인 크롭, 최초 요청 시 로드)
    this._whites = new WeakMap(); // 그림 -> 하얀 윤곽 (white)
    this._fxShades = {};  // 효과 그림 이름 -> 단색 잔상 (fxShade)
    this._fx = null;      // 노드·기믹 효과 그림 이름 -> 줄여 둔 캔버스 (첫 스테이지에서 로드)
    this._partners = {};  // 동료 아이디 -> 컷인 일러스트 항목 (초상화·컷인 크롭용)
    this._skillTexts = {}; // 동료 아이디 -> 컷인의 스킬 이름 그림 항목
    this._partnerWings = {}; // 동료 아이디 -> { ok, body, left, right } 날갯짓용으로 나눈 뒷모습
    this._partnerBacks = {}; // 동료 아이디 -> { left, right } 전투 백뷰 항목 (중단 플레이어 필드, 이미지가 바라보는 방향별)
  }

  var pending = 0; // 아직 불러오는 중인 이미지 수

  function load(path) {
    var entry = { img: null, ok: false };
    if (typeof Image === 'undefined') return entry;
    pending++;
    var img = new Image();
    img.onload = function () { pending--; entry.ok = img.naturalWidth > 0; };
    img.onerror = function () { pending--; entry.ok = false; };
    img.src = path;
    entry.img = img;
    return entry;
  }

  // 불러오는 중인 이미지가 있는지. 그동안에는 임시 그림도 그리지 않는다 (임시 그림은 파일이 없을 때만)
  SpriteCache.prototype.loading = function () {
    return pending > 0;
  };

  // 효과 그림: 불러오면 쓸 부분만 잘라 작은 캔버스에 구워 둔다 (매 프레임 큰 그림을 줄이지 않도록)
  function loadFx(store, name, def) {
    store[name] = null;
    if (typeof Image === 'undefined') return;
    var img = new Image();
    img.onload = function () {
      var b = def.box;
      var cv = document.createElement('canvas');
      cv.width = def.bake;
      cv.height = Math.round(def.bake * b[3] / b[2]);
      var c = cv.getContext('2d');
      c.imageSmoothingEnabled = true;
      c.imageSmoothingQuality = 'high';
      c.drawImage(img, b[0], b[1], b[2], b[3], 0, 0, cv.width, cv.height);
      store[name] = cv;
    };
    img.src = def.path;
  }

  // 노드·기믹 효과 그림 (Balance.assets.fx의 이름). 아직 없으면 null (그리는 쪽이 Canvas 그림으로 대신한다)
  SpriteCache.prototype.fx = function (name) {
    return this._fx ? this._fx[name] : null;
  };

  // 연출 그림의 윤곽을 한 가지 색으로 채우고 빛을 번지게 한 그림 (록사나의 마법 화살). 처음 쓸 때 한 번만 굽는다.
  // 그림보다 사방으로 pad만큼 크다. 아직 불러오는 중이면 null
  SpriteCache.prototype.fxShade = function (name, color, glow) {
    var img = this.fx(name);
    if (!img) return null;
    var s = this._fxShades[name];
    if (s && s.src === img && s.color === color) return s;
    var pad = glow * 2;
    var body = document.createElement('canvas');
    body.width = img.width;
    body.height = img.height;
    var g = body.getContext('2d');
    g.drawImage(img, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = color;
    g.fillRect(0, 0, img.width, img.height);
    var out = document.createElement('canvas');
    out.width = img.width + pad * 2;
    out.height = img.height + pad * 2;
    g = out.getContext('2d');
    g.shadowColor = color;
    g.shadowBlur = glow;
    g.drawImage(body, pad, pad);
    s = { src: img, color: color, canvas: out, pad: pad, w: img.width, h: img.height };
    this._fxShades[name] = s;
    return s;
  };

  // 화살 잔상 그리기: 오른쪽을 보는 그림의 끝(화살촉)을 (tipX, 0)에 맞춘다. len은 빛을 뺀 길이, thin은 폭 배율
  SpriteCache.prototype.drawFxShade = function (ctx, s, tipX, len, thin) {
    var k = len / s.w;
    ctx.drawImage(s.canvas, tipX - len - s.pad * k, -(s.h / 2 + s.pad) * k * thin, s.canvas.width * k, s.canvas.height * k * thin);
  };

  // 스테이지에 등장하는 몬스터 3종과 보스·구조물 이미지를 미리 요청한다 (이미 요청한 것은 건너뜀)
  SpriteCache.prototype.preloadStage = function (stage, boss) {
    var c = this.cfg;
    if (!this._fx) {
      this._fx = {};
      for (var name in c.fx) if (c.fx.hasOwnProperty(name)) loadFx(this._fx, name, c.fx[name]);
    }
    var keys = ['normal', 'elite', 'assault'];
    for (var i = 0; i < keys.length; i++) {
      var id = stage[keys[i]].id;
      if (!this._monsters[id]) this._monsters[id] = load(c.monsterPrefix + id + c.ext);
    }
    if (!this._bosses[boss.stage]) {
      var pre = c.bossPrefix + boss.stage;
      var hv = !!boss.structHV; // 골렘은 가로·세로 선분이 따로 있다
      this._bosses[boss.stage] = {
        idle: load(pre + (boss.idleImage || '_idle') + c.ext),
        groggy: load(pre + '_groggy' + c.ext),
        joint: load(pre + '_struct_joint' + c.ext),
        segment: load(pre + (hv ? '_struct_segment_h' : '_struct_segment') + c.ext),
        segmentV: hv ? load(pre + '_struct_segment_v' + c.ext) : null,
        struct: { joint: null, segment: null, segmentV: null } // 모두 불러오면 채운다 (bossStruct)
      };
      // 키메라 쌍두 공격의 뱀 구조물. bossStruct('snake')로 꺼낸다
      if (boss.dualStruct) {
        this._bosses.snake = {
          joint: load(pre + '_snake_joint' + c.ext),
          segment: load(pre + '_snake_segment' + c.ext),
          segmentV: null,
          struct: { joint: null, segment: null, segmentV: null }
        };
      }
      if (!this._dizzy) this._dizzy = load(c.groggyDizzy);
    }
  };

  // 무한 전투: 모든 스테이지의 몬스터가 섞여 나오므로 전부 미리 요청한다
  SpriteCache.prototype.preloadMonsters = function (stages) {
    for (var i = 0; i < stages.length; i++) {
      var ids = [stages[i].normal.id, stages[i].elite.id, stages[i].assault.id];
      for (var k = 0; k < ids.length; k++) {
        if (!this._monsters[ids[k]]) this._monsters[ids[k]] = load(this.cfg.monsterPrefix + ids[k] + this.cfg.ext);
      }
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
    if (!this._skillTexts[id]) this._skillTexts[id] = load(this.cfg.skillTextPrefix + id + this.cfg.ext);
  };

  SpriteCache.prototype.skillText = function (id) {
    var e = this._skillTexts[id];
    return e && e.ok ? e.img : null;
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

  // 날갯짓용으로 나눈 뒷모습 미리 요청 (partners.js에 wings가 있는 동료만)
  // front: 날개보다 앞에 그리는 조각이 있는지
  SpriteCache.prototype.preloadPartnerWings = function (id, front) {
    if (this._partnerWings[id]) return;
    var p = this.cfg.partnerWingPrefix + id;
    this._partnerWings[id] = {
      entries: [load(p + '_body' + this.cfg.ext), load(p + '_left' + this.cfg.ext), load(p + '_right' + this.cfg.ext), front ? load(p + '_front' + this.cfg.ext) : null],
      parts: null // 모두 불러오면 채운다
    };
  };

  // { body, left, right, front }. 하나라도 없으면 null (정지 그림으로 대신한다)
  SpriteCache.prototype.partnerWings = function (id) {
    var w = this._partnerWings[id];
    if (!w) return null;
    var e = w.entries;
    if (!w.parts && e[0].ok && e[1].ok && e[2].ok && (!e[3] || e[3].ok)) {
      w.parts = { body: e[0].img, left: e[1].img, right: e[2].img, front: e[3] ? e[3].img : null };
    }
    return w.parts;
  };

  // px: 화면에 그려질 크기 (실제 픽셀) x Balance.monsterFit. 그 크기로 미리 줄여 둔 그림을 돌려준다 (크기가 바뀔 때만 다시 만든다)
  SpriteCache.prototype.monster = function (id, px) {
    var e = this._monsters[id];
    if (!e || !e.ok) return null;
    var w = Math.max(1, Math.min(e.img.naturalWidth, Math.round(px)));
    if (e.fitPx !== w) {
      e.fitPx = w;
      e.fit = POF.WingFlap.shrink(e.img, w, Math.round(w * e.img.naturalHeight / e.img.naturalWidth));
    }
    return e.fit;
  };

  // 그림의 윤곽을 하얗게 채운 것 (맞는 순간의 번쩍임). 그림마다 처음 한 번만 만든다. max: 긴 쪽 최대 크기
  SpriteCache.prototype.white = function (img, max) {
    var cv = this._whites.get(img);
    if (cv) return cv;
    var k = Math.min(1, max / Math.max(img.width, img.height));
    cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(img.width * k));
    cv.height = Math.max(1, Math.round(img.height * k));
    var c = cv.getContext('2d');
    c.imageSmoothingQuality = 'high';
    c.drawImage(img, 0, 0, cv.width, cv.height);
    c.globalCompositeOperation = 'source-in';
    c.fillStyle = '#FFFFFF';
    c.fillRect(0, 0, cv.width, cv.height);
    this._whites.set(img, cv);
    return cv;
  };

  SpriteCache.prototype.bossIdle = function (stageNo) {
    var b = this._bosses[stageNo];
    return b && b.idle.ok ? b.idle.img : null;
  };

  // 그로기 그림. 없으면 기본 모습으로 대신한다
  SpriteCache.prototype.bossGroggy = function (stageNo) {
    var b = this._bosses[stageNo];
    return b && b.groggy.ok ? b.groggy.img : this.bossIdle(stageNo);
  };

  SpriteCache.prototype.groggyDizzy = function () {
    return this._dizzy && this._dizzy.ok ? this._dizzy.img : null;
  };

  // 구조물 조각 묶음 { joint, segment, segmentV }. 하나라도 없으면 null (임시 궤적 선으로 대체)
  SpriteCache.prototype.bossStruct = function (stageNo) {
    var b = this._bosses[stageNo];
    if (!b || !b.joint.ok || !b.segment.ok || (b.segmentV && !b.segmentV.ok)) return null;
    if (!b.struct.joint) {
      b.struct.joint = b.joint.img;
      b.struct.segment = b.segment.img;
      b.struct.segmentV = b.segmentV ? b.segmentV.img : null;
    }
    return b.struct;
  };

  POF.SpriteCache = SpriteCache;
})(window.POF = window.POF || {});
