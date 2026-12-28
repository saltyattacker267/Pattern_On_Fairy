// 동료 스킬 화면 테두리 연출 (2026-12-28 사용자 요청: 스킬 효과가 이어지는 동안 화면 테두리에 동료 고유 효과를 보여 준다)
// - 종류는 partners.js의 edge: fire 불꽃(비요른 참격 강화) / wind 바람(카탈리나 밧줄 늦추기) / steel 강철 빛(아이아스 무적·기절)
//   gear 톱니바퀴(에이다 시간 되감기) / page 책장(셰헤라자드) / blood 핏빛 안개(카밀라)
//   leaf 나뭇잎(에이린 회복) / ice 살얼음(알렉세이 결빙) / prism 무지개빛(다온 에너지 주입)
// - 지속 효과가 있는 동안 켜지고, 지속 시간이 없는 스킬(회복, 에너지 주입)은 cfg.pulseSec 동안만 보인다
// - 두 동료의 효과가 겹치면 화면을 좌우로 나눠 자기 쪽만 그린다 (1번 왼쪽, 2번 오른쪽)
// - 패턴을 가리지 않게 가장자리에만 그리고, 드로잉 노드와 동료 패널보다 먼저 그린다
// 무거운 그림(살얼음, 강철 무늬, 빛 번짐)은 편성이 바뀔 때 한 번만 만들어 두고 전투 중에는 복사만 한다.
// 전투 모델(StageCombat)은 읽기 전용으로만 참조한다.
(function (POF) {
  'use strict';

  var E = POF.Events;
  var BAKE = 1.5;          // 살얼음·강철 무늬 해상도 배율
  var FLAMES = 54;         // 불꽃 수 (앞 절반은 아래쪽, 나머지는 양옆)
  var EMBERS = 14;
  var STREAKS = 16;        // 바람 줄기 수
  var LEAVES = 16;
  var GEMS = 14;
  var GEARS = 10;
  var PAGES = 14;
  var MISTS = 18;
  var TWINKLES = 12;       // 살얼음 반짝임
  var SHARDS = 14;         // 얼음이 풀릴 때 떨어지는 조각
  var PRISM = ['#FF9EC8', '#FFD98A', '#A8F0B0', '#8FD8FF', '#C7A8FF'];

  function clamp01(v) {
    return v < 0 ? 0 : (v > 1 ? 1 : v);
  }

  // 0~1 사이 고정 무작위 값 (번호마다 항상 같은 값)
  function seed(i, k) {
    var s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
    return s - Math.floor(s);
  }

  function makeCanvas(w, h) {
    if (typeof document === 'undefined') return null;
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
  }

  // view: Balance.view, cfg: Balance.edgeFx, partners: 편성 배열 (main.js와 공유)
  function EdgeFx(view, combat, bus, partners, cfg) {
    this.view = view;
    this.combat = combat;
    this.partners = partners;
    this.cfg = cfg;
    this._time = 0;
    this._level = [];     // 슬롯별 표시 세기 (0 ~ 1)
    this._hold = [];      // 슬롯별 순간 연출 남은 시간
    this._glow = [];      // 슬롯별 테두리 빛 번짐 그림
    this._tex = [];       // 슬롯별 테두리 무늬 그림 (살얼음, 강철)
    this._baked = [];     // 그림을 만든 동료 id
    for (var i = 0; i < partners.length; i++) {
      this._level.push(0);
      this._hold.push(0);
      this._glow.push(null);
      this._tex.push(null);
      this._baked.push('');
    }
    this._flameHot = flameSprite('255,214,110', '255,120,30');
    this._flameRed = flameSprite('255,120,40', '200,30,10');
    this._leaf = leafSprite();
    this._gear = gearSprite();
    this._page = pageSprite();
    this._mist = mistSprite();
    this.refresh();

    var self = this;
    bus.on(E.SKILL_APPLIED, function (slot) {
      self._hold[slot] = cfg.pulseSec;
    });
    bus.on(E.STAGE_STARTED, function () {
      for (var s = 0; s < self._level.length; s++) {
        self._level[s] = 0;
        self._hold[s] = 0;
      }
    });
  }

  // 편성이 바뀐 뒤 호출: 동료가 바뀐 슬롯만 테두리 그림을 다시 만든다
  EdgeFx.prototype.refresh = function () {
    for (var s = 0; s < this.partners.length; s++) {
      var pd = this.partners[s];
      var id = pd && pd.edge ? pd.id : '';
      if (this._baked[s] === id) continue;
      this._baked[s] = id;
      this._glow[s] = id ? glowTexture(this.view, pd.edge === 'prism' ? PRISM : [pd.color], this.cfg.glowW) : null;
      this._tex[s] = null;
      if (id && pd.edge === 'ice') this._tex[s] = frostTexture(this.view);
      if (id && pd.edge === 'steel') this._tex[s] = steelTexture(this.view);
    }
  };

  // 슬롯 동료의 효과가 지금 이어지고 있는지
  EdgeFx.prototype._active = function (slot, pd) {
    var c = this.combat;
    if (c.feverPhase > 0) return false; // 피버 화면 연출과 겹치지 않게
    if (pd.edge === 'fire') return pd.active.type === 'slashBuff' && c.slashBuffTimer > 0;
    if (pd.edge === 'gear') return c.timeSlowTimer > 0 && c.timeSlowSlot === slot;
    if (pd.edge === 'ice') return c.freezeTimer > 0 && c.freezeSlot === slot;
    if (pd.edge === 'wind') return c.ropeMult > 1 && c.ropeSlot === slot;
    if (pd.edge === 'steel' && (c.defBuffTimer > 0 || (c.invulnTimer > 0 && c.invulnSlot === slot))) return true;
    return this._hold[slot] > 0;
  };

  EdgeFx.prototype.render = function (ctx, realDt) {
    this._time += realDt;
    var cfg = this.cfg;
    var v = this.view;
    var s;
    for (s = 0; s < this.partners.length; s++) {
      if (this._hold[s] > 0) this._hold[s] -= realDt;
      var pd = this.partners[s];
      var on = pd && pd.edge ? this._active(s, pd) : false;
      this._level[s] = clamp01(this._level[s] + (on ? realDt / cfg.inSec : -realDt / cfg.outSec));
    }
    for (s = 0; s < this.partners.length; s++) {
      if (this._level[s] <= 0 || !this.partners[s] || !this.partners[s].edge) continue;
      // 다른 슬롯도 켜져 있으면 자기 쪽 절반만 (켜지는 정도에 따라 경계가 밀려 들어온다)
      var other = this._level.length > 1 ? this._level[1 - s] : 0;
      var w = v.width * (1 - 0.5 * other);
      ctx.save();
      ctx.beginPath();
      ctx.rect(s === 0 ? 0 : v.width - w, 0, w, v.height);
      ctx.clip();
      this._draw(ctx, s, this.partners[s], this._level[s]);
      ctx.restore();
    }
  };

  EdgeFx.prototype._draw = function (ctx, slot, pd, level) {
    var t = this._time;
    var v = this.view;
    var a = level;
    // 참격 강화는 끝나기 1초 전부터 깜빡여 알린다
    if (pd.edge === 'fire' && this.combat.slashBuffTimer > 0 && this.combat.slashBuffTimer < 1) a *= 0.6 + 0.4 * Math.sin(t * 22);

    if (this._glow[slot]) {
      ctx.globalAlpha = a * this.cfg.glowAlpha * (0.85 + 0.15 * Math.sin(t * 5)); // 밝은 배경에서도 색이 남게 일반 합성
      ctx.drawImage(this._glow[slot], 0, 0, v.width, v.height);
    }
    if (pd.edge === 'fire') this._drawFire(ctx, a);
    else if (pd.edge === 'ice') this._drawIce(ctx, slot, level);
    else if (pd.edge === 'wind') this._drawWind(ctx, a);
    else if (pd.edge === 'steel') this._drawSteel(ctx, slot, a);
    else if (pd.edge === 'leaf') this._drawLeaves(ctx, a);
    else if (pd.edge === 'prism') this._drawGems(ctx, a);
    else if (pd.edge === 'gear') this._drawGears(ctx, a);
    else if (pd.edge === 'page') this._drawPages(ctx, a);
    else if (pd.edge === 'blood') this._drawBlood(ctx, a);
    ctx.globalAlpha = 1;
  };

  // 톱니바퀴: 양옆 가장자리에 반쯤 걸쳐 서로 맞물려 거꾸로 돈다. 끝나기 1초 전부터 흔들린다
  EdgeFx.prototype._drawGears = function (ctx, a) {
    if (!this._gear) return;
    var v = this.view;
    var left = this.combat.timeSlowTimer;
    for (var i = 0; i < GEARS; i++) {
      var side = i % 2;
      var row = i >> 1;
      var size = 74 + 34 * seed(i, 61);
      var x = side ? v.width + 4 : -4;
      var y = v.height * (0.17 + 0.19 * row) + 22 * side;
      if (left > 0 && left < 1) x += Math.sin(this._time * 40 + i) * 2;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(this._time * (row % 2 ? 1.1 : -1.1) * 90 / size);
      ctx.globalAlpha = a * 0.9;
      ctx.drawImage(this._gear, -size / 2, -size / 2, size, size);
      ctx.restore();
    }
  };

  // 책장: 뒤집히며 양옆에서 날아오른다
  EdgeFx.prototype._drawPages = function (ctx, a) {
    if (!this._page) return;
    var v = this.view;
    var t = this._time;
    for (var i = 0; i < PAGES; i++) {
      var k = (t * (0.4 + 0.3 * seed(i, 71)) + seed(i, 72)) % 1;
      var x = 10 + 30 * seed(i, 73) + Math.sin(t * 2 + i) * 8;
      if (i % 2 === 0) x = v.width - x;
      var w = 24 + 10 * seed(i, 74);
      var flip = Math.cos(t * 4 + i * 1.3);
      ctx.save();
      ctx.translate(x, v.height * (1.05 - 1.1 * k));
      ctx.rotate(Math.sin(t * 1.7 + i) * 0.6);
      ctx.scale(Math.abs(flip) < 0.12 ? 0.12 : flip, 1);
      ctx.globalAlpha = a * 0.95;
      ctx.drawImage(this._page, -w / 2, -w * 0.65, w, w * 1.3);
      ctx.restore();
    }
  };

  // 핏빛 안개: 가장자리에서 부풀며 천천히 올라간다
  EdgeFx.prototype._drawBlood = function (ctx, a) {
    if (!this._mist) return;
    var v = this.view;
    var t = this._time;
    for (var i = 0; i < MISTS; i++) {
      var k = (t * (0.25 + 0.2 * seed(i, 81)) + seed(i, 82)) % 1;
      var size = 70 + 70 * k;
      var x = 6 + 16 * seed(i, 83) + Math.sin(t + i) * 6;
      if (i % 2 === 0) x = v.width - x;
      var y = v.height * seed(i, 84) + 60 - 120 * k;
      ctx.globalAlpha = a * 0.75 * Math.sin(k * Math.PI);
      ctx.drawImage(this._mist, x - size / 2, y - size / 2, size, size);
    }
  };

  // 불꽃: 아래쪽은 위로 타오르고, 양옆은 벽을 타고 올라간다. 불티가 옆을 따라 날아오른다
  EdgeFx.prototype._drawFire = function (ctx, a) {
    if (!this._flameHot) return;
    var v = this.view;
    var t = this._time;
    var i;
    for (i = 0; i < FLAMES; i++) {
      var raw = t * (0.9 + 0.7 * seed(i, 1)) + seed(i, 2);
      var cycle = Math.floor(raw);
      var k = raw - cycle;
      var pos = (seed(i, 3) + cycle * 0.618) % 1;
      var x;
      var y;
      var fw;
      if (i < FLAMES / 2) {
        x = pos * v.width + Math.sin(t * 5 + i) * 5;
        y = v.height + 6 - k * 40;
        fw = 58 * (1 - 0.6 * k);
      } else {
        x = 2 + 7 * seed(i, 4) + k * 9 + Math.sin(t * 6 + i) * 3;
        if (i % 2 === 0) x = v.width - x;
        y = pos * v.height * 1.05 - k * 60;
        fw = 40 * (1 - 0.6 * k);
      }
      var fh = fw * 2.1;
      ctx.globalAlpha = a * (1 - k) * (k < 0.15 ? k / 0.15 : 1);
      ctx.drawImage(k < 0.35 ? this._flameHot : this._flameRed, x - fw / 2, y - fh * 0.75, fw, fh);
    }
    ctx.fillStyle = '#FFC46A';
    for (i = 0; i < EMBERS; i++) {
      var e = (t * (0.25 + 0.2 * seed(i, 5)) + seed(i, 6)) % 1;
      var ex = 6 + 34 * seed(i, 7) + Math.sin(t * 3 + i * 2) * 8;
      if (i % 2 === 0) ex = v.width - ex;
      ctx.globalAlpha = a * (1 - e) * 0.9;
      var es = 1.5 + 2 * seed(i, 8);
      ctx.fillRect(ex, v.height * (1 - e), es, es);
    }
  };

  // 살얼음: 가장자리에서 안쪽으로 얼어 들어오고, 풀릴 때는 조각이 떨어진다
  EdgeFx.prototype._drawIce = function (ctx, slot, level) {
    var v = this.view;
    var t = this._time;
    var on = this.combat.freezeTimer > 0;
    var i;
    if (this._tex[slot]) {
      var grow = on ? 1 + 0.1 * (1 - level) * (1 - level) : 1;
      ctx.globalAlpha = level;
      ctx.drawImage(this._tex[slot], v.width / 2 * (1 - grow), v.height / 2 * (1 - grow), v.width * grow, v.height * grow);
    }
    if (on) {
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.5;
      for (i = 0; i < TWINKLES; i++) {
        var tw = Math.sin(t * 4 + i * 1.7);
        if (tw <= 0) continue;
        var x = 8 + 22 * seed(i, 11);
        if (i % 2 === 0) x = v.width - x;
        var y = v.height * seed(i, 12);
        var r = 6 * tw;
        ctx.globalAlpha = level * tw;
        ctx.beginPath();
        ctx.moveTo(x - r, y);
        ctx.lineTo(x + r, y);
        ctx.moveTo(x, y - r);
        ctx.lineTo(x, y + r);
        ctx.stroke();
      }
      return;
    }
    var f = 1 - level;
    ctx.fillStyle = '#DFF6FF';
    ctx.globalAlpha = level;
    for (i = 0; i < SHARDS; i++) {
      var sx = 4 + 30 * seed(i, 13) + f * 14;
      if (i % 2 === 0) sx = v.width - sx;
      var sy = v.height * seed(i, 14) + f * f * 90;
      var ss = 5 + 7 * seed(i, 15);
      ctx.beginPath();
      ctx.moveTo(sx, sy - ss);
      ctx.lineTo(sx + ss * 0.6, sy + ss * 0.3);
      ctx.lineTo(sx - ss * 0.4, sy + ss * 0.8);
      ctx.fill();
    }
  };

  // 바람: 양옆을 따라 위로 빠르게 흐르는 줄기
  EdgeFx.prototype._drawWind = function (ctx, a) {
    var v = this.view;
    var t = this._time;
    ctx.lineCap = 'round';
    for (var i = 0; i < STREAKS; i++) {
      var k = (t * (0.7 + 0.6 * seed(i, 21)) + seed(i, 22)) % 1;
      var len = 80 + 90 * seed(i, 23);
      var y = v.height + len - k * (v.height + len * 2);
      var x = 5 + 34 * seed(i, 24);
      var bend = 12 * Math.sin(t * 2 + i);
      if (i % 2 === 0) {
        x = v.width - x;
        bend = -bend;
      }
      ctx.globalAlpha = a * (0.35 + 0.45 * seed(i, 25));
      ctx.strokeStyle = i % 3 === 0 ? '#FFFFFF' : '#6EC8FF';
      ctx.lineWidth = 1.5 + 2 * seed(i, 26);
      ctx.beginPath();
      ctx.moveTo(x, y + len);
      ctx.quadraticCurveTo(x + bend, y + len / 2, x, y);
      ctx.stroke();
    }
    ctx.lineCap = 'butt';
  };

  // 강철 빛: 육각 무늬 테두리 + 위에서 아래로 훑는 반사광
  EdgeFx.prototype._drawSteel = function (ctx, slot, a) {
    var tex = this._tex[slot];
    if (!tex) return;
    var v = this.view;
    ctx.globalAlpha = a * 0.75;
    ctx.drawImage(tex, 0, 0, v.width, v.height);
    var y = ((this._time * 1.1) % 1) * (v.height + 160) - 160;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, y, v.width, 160);
    ctx.clip();
    ctx.globalAlpha = a;
    ctx.drawImage(tex, 0, 0, v.width, v.height);
    ctx.restore();
  };

  // 나뭇잎: 양옆에서 돌며 떠오른다
  EdgeFx.prototype._drawLeaves = function (ctx, a) {
    if (!this._leaf) return;
    var v = this.view;
    var t = this._time;
    for (var i = 0; i < LEAVES; i++) {
      var k = (t * (0.35 + 0.25 * seed(i, 31)) + seed(i, 32)) % 1;
      var x = 8 + 36 * seed(i, 33) + Math.sin(t * 2.5 + i) * 9;
      if (i % 2 === 0) x = v.width - x;
      var size = 16 + 12 * seed(i, 34);
      ctx.save();
      ctx.translate(x, v.height * (1.05 - 1.1 * k));
      ctx.rotate(t * 1.6 + i);
      ctx.globalAlpha = a * 0.9;
      ctx.drawImage(this._leaf, -size / 2, -size / 2, size, size);
      ctx.restore();
    }
  };

  // 무지개빛: 양옆에서 반짝이며 떠오르는 결정
  EdgeFx.prototype._drawGems = function (ctx, a) {
    var v = this.view;
    var t = this._time;
    for (var i = 0; i < GEMS; i++) {
      var k = (t * (0.3 + 0.3 * seed(i, 41)) + seed(i, 42)) % 1;
      var x = 8 + 34 * seed(i, 43) + Math.sin(t * 2 + i) * 5;
      if (i % 2 === 0) x = v.width - x;
      var y = v.height * (1.03 - 1.06 * k);
      var r = 5 + 6 * seed(i, 44);
      ctx.globalAlpha = a * (0.55 + 0.45 * Math.sin(t * 7 + i * 2));
      ctx.fillStyle = PRISM[i % PRISM.length];
      ctx.beginPath();
      ctx.moveTo(x, y - r);
      ctx.lineTo(x + r * 0.55, y);
      ctx.lineTo(x, y + r);
      ctx.lineTo(x - r * 0.55, y);
      ctx.fill();
    }
  };

  // ---- 미리 만들어 두는 그림 ----

  function flameSprite(inner, outer) {
    var c = makeCanvas(48, 100);
    if (!c) return null;
    var g = c.getContext('2d');
    // 아래가 둥글고 위로 갈수록 가늘어지는 불꽃: 원형 빛을 위로 갈수록 작게 겹친다
    for (var i = 0; i < 14; i++) {
      var k = i / 13;
      var r = 23 * (1 - k) + 3;
      var y = 74 - k * 66;
      var grad = g.createRadialGradient(24, y, 0, 24, y, r);
      grad.addColorStop(0, 'rgba(' + inner + ',0.42)');
      grad.addColorStop(0.5, 'rgba(' + outer + ',0.22)');
      grad.addColorStop(1, 'rgba(' + outer + ',0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, 48, 100);
    }
    return c;
  }

  // 금빛 톱니바퀴
  function gearSprite() {
    var c = makeCanvas(160, 160);
    if (!c) return null;
    var g = c.getContext('2d');
    g.translate(80, 80);
    var i;
    g.beginPath();
    for (i = 0; i < 48; i++) {
      var q = i * Math.PI / 24;
      var r = i % 4 < 2 ? 74 : 61;
      g.lineTo(Math.cos(q) * r, Math.sin(q) * r);
    }
    g.closePath();
    for (i = 0; i < 5; i++) { // 살 사이의 구멍
      var h = i * Math.PI * 2 / 5;
      g.moveTo(Math.cos(h) * 34 + 13, Math.sin(h) * 34);
      g.arc(Math.cos(h) * 34, Math.sin(h) * 34, 13, 0, Math.PI * 2, true);
    }
    var grad = g.createLinearGradient(-60, -70, 60, 70);
    grad.addColorStop(0, '#FFE9A0');
    grad.addColorStop(0.45, '#D9A032');
    grad.addColorStop(1, '#7A4E14');
    g.fillStyle = grad;
    g.fill('evenodd');
    g.lineWidth = 4;
    g.strokeStyle = '#2E1C08';
    g.stroke();
    g.beginPath();
    g.arc(0, 0, 13, 0, Math.PI * 2);
    g.fillStyle = '#5A3A10';
    g.fill();
    g.stroke();
    return c;
  }

  // 비취색 테두리 책장
  function pageSprite() {
    var c = makeCanvas(60, 78);
    if (!c) return null;
    var g = c.getContext('2d');
    g.fillStyle = '#EFDDB0';
    g.fillRect(2, 2, 56, 74);
    g.strokeStyle = '#3A2A14';
    g.lineWidth = 3;
    g.strokeRect(2, 2, 56, 74);
    g.strokeStyle = '#2E9C80';
    g.lineWidth = 3;
    g.strokeRect(9, 9, 42, 60);
    g.lineWidth = 2;
    g.strokeStyle = '#A88A55';
    g.beginPath();
    for (var y = 20; y <= 58; y += 8) {
      g.moveTo(16, y);
      g.lineTo(y % 16 === 4 ? 44 : 38, y);
    }
    g.stroke();
    return c;
  }

  function mistSprite() {
    var c = makeCanvas(128, 128);
    if (!c) return null;
    var g = c.getContext('2d');
    var grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, 'rgba(170,20,48,0.8)');
    grad.addColorStop(0.5, 'rgba(120,10,34,0.4)');
    grad.addColorStop(1, 'rgba(90,0,24,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    return c;
  }

  function leafSprite() {
    var c = makeCanvas(40, 40);
    if (!c) return null;
    var g = c.getContext('2d');
    var grad = g.createLinearGradient(0, 40, 40, 0);
    grad.addColorStop(0, '#2F9E50');
    grad.addColorStop(1, '#B8F59A');
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(5, 35);
    g.quadraticCurveTo(4, 9, 35, 5);
    g.quadraticCurveTo(33, 33, 5, 35);
    g.fill();
    g.strokeStyle = 'rgba(240,255,220,0.8)';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(6, 34);
    g.quadraticCurveTo(17, 19, 30, 10);
    g.stroke();
    return c;
  }

  // 가장자리에서 안쪽으로 옅어지는 빛. 색이 여러 개면 위에서 아래로 섞는다
  function glowTexture(view, colors, width) {
    var k = 0.25;
    var c = makeCanvas(view.width * k, view.height * k);
    if (!c) return null;
    var g = c.getContext('2d');
    var w = c.width;
    var h = c.height;
    var b = width * k;
    edgeBand(g, 0, 0, b, h, 0, 0, b, 0);
    edgeBand(g, w - b, 0, b, h, w, 0, w - b, 0);
    edgeBand(g, 0, 0, w, b * 0.25, 0, 0, 0, b * 0.25);
    edgeBand(g, 0, h - b, w, b, 0, h, 0, h - b);
    var grad = g.createLinearGradient(0, 0, 0, h);
    for (var i = 0; i < colors.length; i++) grad.addColorStop(colors.length > 1 ? i / (colors.length - 1) : 0, colors[i]);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    return c;
  }

  function edgeBand(g, x, y, w, h, x0, y0, x1, y1) {
    var grad = g.createLinearGradient(x0, y0, x1, y1);
    grad.addColorStop(0, 'rgba(255,255,255,0.85)');
    grad.addColorStop(0.35, 'rgba(255,255,255,0.32)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(x, y, w, h);
  }

  // 살얼음: 가장자리에 겹겹이 붙은 얇은 얼음판 + 그 사이로 자란 서리 가지. 모서리는 크고 위쪽(진행 정보)은 작다
  function frostTexture(view) {
    var c = makeCanvas(view.width * BAKE, view.height * BAKE);
    if (!c) return null;
    var g = c.getContext('2d');
    g.scale(BAKE, BAKE);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    var w = view.width;
    var h = view.height;
    var n = 0;
    var p;
    // 서리 가지 (얼음판 아래로 깔린다)
    for (p = 130; p < h; p += 34 + 60 * seed(n, 51)) {
      branch(g, 0, p, (seed(n, 54) - 0.5) * 1.1, sideLen(p, h, n), 0);
      n++;
      branch(g, w, p + 20, Math.PI + (seed(n, 54) - 0.5) * 1.1, sideLen(p, h, n), 0);
      n++;
    }
    for (p = 10; p < w; p += 30 + 46 * seed(n, 52)) {
      branch(g, p, h, -Math.PI / 2 + (seed(n, 54) - 0.5) * 1.1, sideLen(p, w, n) * 0.9, 0);
      n++;
    }
    // 얼음판
    for (p = 0; p < h; p += 13 + 14 * seed(n, 55)) {
      var top = p < 130 ? 0.45 : 1;
      plate(g, 0, p, 1, 0, sideLen(p, h, n) * 0.62 * top, n++);
      plate(g, w, p, -1, 0, sideLen(p, h, n) * 0.62 * top, n++);
    }
    for (p = 0; p < w; p += 13 + 14 * seed(n, 56)) {
      plate(g, p, 0, 0, 1, 5 + 7 * seed(n, 57), n++);
      plate(g, p, h, 0, -1, sideLen(p, w, n) * 0.6, n++);
    }
    return c;
  }

  // 결정 길이: 모서리에 가까울수록 길다
  function sideLen(p, total, n) {
    var d = Math.min(p, total - p);
    return 18 + 26 * seed(n, 53) + 34 * Math.max(0, 1 - d / 130);
  }

  // 얼음판 하나: 가장자리(x, y)에서 안쪽(dx, dy)으로 len만큼 솟은 비대칭 조각 (밝은 면 + 어두운 면 + 흰 모서리 선)
  function plate(g, x, y, dx, dy, len, n) {
    var half = 9 + 13 * seed(n, 58);
    var skew = (seed(n, 59) - 0.5) * half * 1.6;
    var tx = x + dx * len + dy * skew;
    var ty = y + dy * len + dx * skew;
    var ax = x - dy * half;
    var ay = y - dx * half;
    var bx = x + dy * half;
    var by = y + dx * half;
    g.fillStyle = 'rgba(214,243,255,0.5)';
    g.beginPath();
    g.moveTo(ax, ay);
    g.lineTo(tx, ty);
    g.lineTo(x, y);
    g.fill();
    g.fillStyle = 'rgba(96,176,226,0.45)';
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(tx, ty);
    g.lineTo(bx, by);
    g.fill();
    g.lineWidth = 1;
    g.strokeStyle = 'rgba(255,255,255,0.75)';
    g.beginPath();
    g.moveTo(ax, ay);
    g.lineTo(tx, ty);
    g.lineTo(bx, by);
    g.stroke();
  }

  function branch(g, x, y, ang, len, depth) {
    var ex = x + Math.cos(ang) * len;
    var ey = y + Math.sin(ang) * len;
    g.lineWidth = depth === 0 ? 1.6 : 0.9;
    g.strokeStyle = depth === 0 ? 'rgba(236,250,255,0.9)' : 'rgba(200,238,255,0.75)';
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(ex, ey);
    g.stroke();
    if (depth >= 2 || len < 9) return;
    for (var i = 1; i <= 3; i++) {
      var f = i / 4;
      var sub = len * 0.42 * (1.1 - f);
      branch(g, x + (ex - x) * f, y + (ey - y) * f, ang + 1.05, sub, depth + 1);
      branch(g, x + (ex - x) * f, y + (ey - y) * f, ang - 1.05, sub, depth + 1);
    }
  }

  // 강철 무늬: 가장자리로 갈수록 진해지는 육각형 격자
  function steelTexture(view) {
    var c = makeCanvas(view.width * BAKE, view.height * BAKE);
    if (!c) return null;
    var g = c.getContext('2d');
    g.scale(BAKE, BAKE);
    var r = 15;
    var dx = r * Math.sqrt(3);
    var dy = r * 1.5;
    var row = 0;
    for (var y = 0; y < view.height + r; y += dy, row++) {
      for (var x = row % 2 ? dx / 2 : 0; x < view.width + r; x += dx) {
        var d = Math.min(x, view.width - x, view.height - y) + 26 * clamp01(1 - y / 130); // 위쪽(진행 정보)은 옅게
        var a = clamp01(1 - d / 52);
        if (a <= 0) continue;
        g.beginPath();
        for (var i = 0; i < 6; i++) {
          var q = Math.PI / 6 + i * Math.PI / 3;
          g.lineTo(x + Math.cos(q) * (r - 1), y + Math.sin(q) * (r - 1));
        }
        g.closePath();
        g.fillStyle = 'rgba(110,138,175,' + (0.3 * a) + ')';
        g.fill();
        g.lineWidth = 1.5;
        g.strokeStyle = 'rgba(226,238,250,' + (0.85 * a) + ')';
        g.stroke();
      }
    }
    return c;
  }

  EdgeFx.pageSprite = pageSprite;
  EdgeFx.leafSprite = leafSprite; // 에이린 보호막도 같은 잎을 쓴다 (StrikeFx)
  POF.EdgeFx = EdgeFx;
})(window.POF = window.POF || {});
