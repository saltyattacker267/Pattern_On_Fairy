// 동료 스킬 발동 연출 (카스미의 화면 가르기는 SkillFx, 화면 테두리는 EdgeFx)
// - 피해 스킬 (partners.js의 fx): pierce 관통 화살(록사나) / gust 바람 칼날(카탈리나) / bash 방패 충격(아이아스)
//   pages 마법 책에서 날아가는 책장(셰헤라자드) / bats 박쥐 떼가 덮치고 핏빛이 주인공에게 돌아옴(카밀라)
// - 에이다: 몬스터 위에 떠서 거꾸로 도는 시계
// - 결빙이 걸리는 순간 몬스터 쪽 얼음 파동 (얼음에 갇히는 모습은 IceFx), 기절 중 몬스터 위 별
// - 에이린: 실드가 남은 동안 주인공을 감싸는 옅은 막, 회복량 숫자 / 공격을 막으면 주인공 앞 충격파와 "방어!"
// - 다온: 받는 동료에게 날아가는 빛
// 전투 모델(StageCombat)은 읽기 전용으로만 참조한다.
(function (POF) {
  'use strict';

  var E = POF.Events;
  var TAU = Math.PI * 2;
  var STRIKE_SEC = 0.55;
  var LONG_STRIKE_SEC = 0.95; // 책, 박쥐 떼
  var PIERCE_SEC = 0.8;       // 관통 화살
  var PIERCE_FLY = 0.42;      // 관통 화살이 끝까지 날아가는 진행률. 그 절반(HIT_AT 무렵)에 몬스터를 꿰뚫는다
  var HEAL_SEC = 1.0;
  var HEAL_CROSSES = 7;
  var CLOCK_SEC = 1.0;
  var BATS = 9;
  var SHEETS = 12;
  var SHARDS = 7;          // 관통한 뒤 뒤로 튀는 파편
  var HIT_AT = 0.2;        // 피해 스킬 연출에서 적에게 닿는 진행률
  var FROST_SEC = 0.5;
  var TEXT_SEC = 1.0;      // 회복량·방어 글자
  var BLOCK_SEC = 0.45;
  var GIVE_SEC = 0.6;
  var SHIELD_RX = 80;      // 에이린 보호막 반지름
  var SHIELD_RY = 90;
  var WARD_SIZE = 2.5;     // 덩굴 고리 그림 크기 = 반지름 x 배율 (그림 안의 고리 지름이 약 80%)
  var SHIELD_LEAVES = 12;  // 그림이 없을 때 대신 도는 잎
  var MOTES = 9;           // 에너지를 옮기는 빛 개수
  var MOTE_COLORS = ['#FF9EC8', '#FFD98A', '#8FD8FF'];

  function clamp01(v) {
    return v < 0 ? 0 : (v > 1 ? 1 : v);
  }

  function StrikeFx(view, combat, bus, partners, mirrorGrid, sprites) {
    this.view = view;
    this.combat = combat;
    this.partners = partners;
    this.mirror = mirrorGrid;
    this.sprites = sprites;
    this.arrowCfg = null; // 화살 잔상 값 (Balance.partnerShot.arrow, main.js가 연결)
    this.heroY = view.charTop + view.heroHeight * 0.4; // 주인공 몸 가운데
    this.bottomY = view.height * (view.topRatio + view.midRatio);
    this._shell = shellSprite();
    this._leaf = POF.EdgeFx.leafSprite();
    this._time = 0;
    this._strikeT = -1;
    this._strikeSlot = 0;
    this._strikeSec = STRIKE_SEC;
    this._clockT = -1;
    this._page = POF.EdgeFx.pageSprite();
    this._glow = glowSprite();
    this._cross = POF.StatusIcons.create().cross;
    this._healT = -1;        // 회복: 녹십자가 주인공 둘레로 떠오른다
    this._textCross = false; // 글자 옆에 녹십자를 붙일지
    this._frostT = -1;
    this._textT = -1;
    this._text = '';
    this._textColor = '#FFFFFF';
    this._blockT = -1;
    this._blockColor = '#FFFFFF';
    this._blockWard = false; // 에이린 실드로 막았는지 (덩굴 고리가 터진다)
    this._giveT = -1;
    this._giveFrom = 0;
    this._giveTo = 1;

    var self = this;
    bus.on(E.SKILL_HIT, function (slot) {
      self._strikeT = 0;
      self._strikeSlot = slot;
    });
    bus.on(E.SKILL_APPLIED, function (slot) {
      if (partners[slot] && partners[slot].active.type === 'freeze') self._frostT = 0;
      if (partners[slot] && partners[slot].active.type === 'rewind') self._clockT = 0;
    });
    bus.on(E.SKILL_HEAL, function (slot, amount) {
      if (!amount) return; // 체력이 가득이면 표시하지 않는다
      self._showText(String(amount), '#6BF08C'); // 앞의 +는 녹십자가 대신한다
      self._textCross = true;
      self._healT = 0;
    });
    bus.on(E.ATTACK_BLOCKED, function (slot) {
      self._blockT = 0;
      self._blockColor = partners[slot].color;
      self._blockWard = partners[slot].passive.type === 'attackShield';
      self._showText('방어!', partners[slot].color);
    });
    bus.on(E.ENERGY_GIVE, function (from, to) {
      self._giveT = 0;
      self._giveFrom = from;
      self._giveTo = to;
    });
    bus.on(E.STAGE_STARTED, function () {
      self._strikeT = -1;
      self._clockT = -1;
      self._frostT = -1;
      self._textT = -1;
      self._healT = -1;
      self._blockT = -1;
      self._giveT = -1;
    });
  }

  StrikeFx.prototype._showText = function (text, color) {
    this._text = text;
    this._textColor = color;
    this._textT = 0;
    this._textCross = false;
  };

  function glowSprite() {
    var c = typeof document === 'undefined' ? null : document.createElement('canvas');
    if (!c || !c.getContext) return null;
    c.width = c.height = 128;
    var g = c.getContext('2d');
    if (!g) return null;
    var grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, 'rgba(255,240,180,0.95)');
    grad.addColorStop(0.45, 'rgba(255,214,120,0.4)');
    grad.addColorStop(1, 'rgba(255,200,90,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    return c;
  }

  // 진행 시간을 dt만큼 늘리고, 끝나면 -1
  function step(t, dt, sec) {
    if (t < 0) return -1;
    t += dt;
    return t >= sec ? -1 : t;
  }

  // 진행 시간. 적 뒤(renderBehind)와 앞(render)이 같은 순간을 그리도록 그리기 전에 한 번만 부른다
  StrikeFx.prototype.update = function (realDt) {
    this._time += realDt;
    var pd = this.partners[this._strikeSlot];
    this._strikeSec = pd && (pd.fx === 'pages' || pd.fx === 'bats') ? LONG_STRIKE_SEC : (pd && pd.fx === 'pierce' ? PIERCE_SEC : STRIKE_SEC);
    this._strikeT = step(this._strikeT, realDt, this._strikeSec);
    this._clockT = step(this._clockT, realDt, CLOCK_SEC);
    this._frostT = step(this._frostT, realDt, FROST_SEC);
    this._textT = step(this._textT, realDt, TEXT_SEC);
    this._healT = step(this._healT, realDt, HEAL_SEC);
    this._blockT = step(this._blockT, realDt, BLOCK_SEC);
    this._giveT = step(this._giveT, realDt, GIVE_SEC);
  };

  // 배경과 적 사이에 그린다: 적을 꿰뚫고 뒤로 나간 관통 화살
  StrikeFx.prototype.renderBehind = function (ctx) {
    var pd = this.partners[this._strikeSlot];
    if (this._strikeT < 0 || !pd || pd.fx !== 'pierce') return;
    this._drawPierce(ctx, this._strikeT / this._strikeSec, pd.color, true);
  };

  // 주인공·동료 뒤에 그린다 (FieldRenderer.renderHero 이전)
  StrikeFx.prototype.renderShield = function (ctx) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, this.view.width, this.bottomY); // 컨트롤 존은 가리지 않는다
    ctx.clip();
    this._drawShield(ctx);
    ctx.restore();
  };

  // 주인공·동료 위, 피해 숫자 아래에 그린다 (SkillFx.renderField 다음)
  StrikeFx.prototype.render = function (ctx) {
    var pd = this.partners[this._strikeSlot];
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, this.view.width, this.bottomY); // 컨트롤 존은 가리지 않는다
    ctx.clip();
    if (this._strikeT >= 0) {
      var p = this._strikeT / this._strikeSec;
      if (pd && pd.fx === 'pierce') this._drawPierce(ctx, p, pd.color, false);
      else if (pd && pd.fx === 'gust') this._drawGust(ctx, p, pd.color);
      else if (pd && pd.fx === 'bash') this._drawBash(ctx, p);
      else if (pd && pd.fx === 'pages') this._drawBook(ctx, p);
      else if (pd && pd.fx === 'bats') this._drawBats(ctx, p, pd.color);
    }
    if (this._clockT >= 0) this._drawClock(ctx, this._clockT / CLOCK_SEC);
    if (this.combat.stunTimer > 0) this._drawStun(ctx);
    if (this._frostT >= 0) this._drawFrost(ctx, this._frostT / FROST_SEC);
    if (this._giveT >= 0) this._drawGive(ctx, this._giveT / GIVE_SEC);
    if (this._blockT >= 0) this._drawBlock(ctx, this._blockT / BLOCK_SEC);
    if (this._healT >= 0) this._drawHeal(ctx, this._healT / HEAL_SEC);
    if (this._textT >= 0) this._drawText(ctx, this._textT / TEXT_SEC);
    ctx.restore();
  };

  // 관통 화살: 몬스터 가운데를 꿰뚫고 뒤쪽 멀리 날아가 반짝이며 사라진다 (2026-12-30 사용자 결정)
  // 가운데 노드까지는 적 앞(behind false), 그 뒤부터는 적보다 뒤(behind true)에 그려서 진짜로 지나간 것처럼 보인다
  StrikeFx.prototype._drawPierce = function (ctx, p, color, behind) {
    var c = this.arrowCfg;
    var mx = this.mirror.x[5];
    var my = this.mirror.y[5];
    var sx = this.view.partnerBackX[this._strikeSlot];
    var sy = this.view.charTop + 60;
    var dist = Math.sqrt((mx - sx) * (mx - sx) + (my - sy) * (my - sy));
    var fly = clamp01(p / PIERCE_FLY);
    var past = clamp01(fly * 2 - 1);      // 꿰뚫은 뒤의 진행률
    var far = past * (2 - past);          // 멀어질수록 느려 보인다
    var tip = past > 0 ? dist + c.skillDepth * far : dist * fly * 2;
    var len = past > 0 ? c.skillLenHit + (c.skillLenEnd - c.skillLenHit) * far : c.skillLen + (c.skillLenHit - c.skillLen) * fly * 2;
    var head = Math.max(0, tip - len * 0.8); // 빛줄기 끝 = 화살 꼬리
    var fade = 1 - clamp01((p - PIERCE_FLY) / 0.4);
    var i;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(Math.atan2(my - sy, mx - sx));
    ctx.beginPath();
    if (behind) ctx.rect(dist, -400, 900, 800);
    else ctx.rect(-300, -400, 300 + dist, 800);
    ctx.clip();
    if (fade > 0) {
      ctx.globalAlpha = 0.4 * fade;
      ctx.fillStyle = color;
      beam(ctx, head, 34 * fade + 2);
      ctx.globalAlpha = 0.9 * fade;
      beam(ctx, head, 18 * fade + 2);
      ctx.globalAlpha = fade;
      ctx.fillStyle = '#FFFFFF';
      beam(ctx, head, 6 * fade + 1);
    }
    var arrow = this.sprites.fxShade('arrow', color, c.glow); // 기본 공격과 같은 단색 잔상 (2026-12-30 사용자 결정)
    if (arrow && fly < 1) {
      ctx.globalAlpha = 1 - clamp01((past - 0.75) / 0.25);
      this.sprites.drawFxShade(ctx, arrow, tip, len, c.thin);
    }
    // 뚫린 자리의 고리: 앞에 큰 고리, 뒤로 갈수록 작은 고리가 차례로 퍼진다
    ctx.strokeStyle = color;
    for (i = 0; i < 4; i++) {
      var h = clamp01((p - PIERCE_FLY / 2 - i * 0.05) / 0.45);
      if (h <= 0 || h >= 1) continue;
      var r = (62 - i * 13) * (0.35 + 0.65 * h * (2 - h));
      ctx.globalAlpha = (1 - h) * 0.95;
      ctx.lineWidth = (6 - i) * (1 - h) + 1;
      ctx.beginPath();
      ctx.ellipse(dist - 16 + i * 52, 0, r * 0.3, r, 0, 0, TAU);
      ctx.stroke();
    }
    if (behind) {
      // 뒤로 터져 나가는 파편
      var b = clamp01((p - PIERCE_FLY / 2) / 0.4);
      if (b > 0 && b < 1) {
        ctx.fillStyle = color;
        ctx.globalAlpha = 1 - b;
        for (i = 0; i < SHARDS; i++) {
          var q = (i / (SHARDS - 1) - 0.5) * 1.5;
          var d = 30 + (90 + 30 * (i % 3)) * b * (2 - b);
          star(ctx, dist + Math.cos(q) * d, Math.sin(q) * d, (9 - 2 * (i % 3)) * (1 - 0.7 * b));
        }
      }
      // 저 멀리에서 반짝
      var g = clamp01((p - PIERCE_FLY * 0.95) / 0.3);
      if (g > 0 && g < 1) {
        var gr = 34 * Math.sin(g * Math.PI);
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = color;
        glint(ctx, dist + c.skillDepth, 0, gr);
        ctx.fillStyle = '#FFFFFF';
        glint(ctx, dist + c.skillDepth, 0, gr * 0.6);
      }
    }
    ctx.restore();
  };

  // 네 갈래로 길게 반짝이는 별
  function glint(ctx, x, y, r) {
    ctx.beginPath();
    for (var i = 0; i < 8; i++) {
      var q = i * Math.PI / 4;
      var rr = i % 2 ? r * 0.14 : r;
      ctx.lineTo(x + Math.cos(q) * rr, y + Math.sin(q) * rr);
    }
    ctx.fill();
  }

  // 쏜 쪽이 굵고 멀어질수록 가늘어지는 빛줄기 (원근감)
  function beam(ctx, len, w) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(len * 0.2, -w / 2);
    ctx.lineTo(len, -w * 0.12);
    ctx.lineTo(len, w * 0.12);
    ctx.lineTo(len * 0.2, w / 2);
    ctx.fill();
  }

  // 바람 칼날: 초승달 두 개가 시차를 두고 반대 방향으로 몬스터를 스쳐 지나간다
  StrikeFx.prototype._drawGust = function (ctx, p, color) {
    var dir = this._strikeSlot === 0 ? 1 : -1;
    ctx.save();
    ctx.translate(this.mirror.x[5], this.mirror.y[5]);
    ctx.scale(dir, 1);
    crescent(ctx, clamp01(p / 0.6), -0.6, color);
    crescent(ctx, clamp01((p - 0.25) / 0.6), Math.PI + 0.6, color);
    ctx.restore();
  };

  function crescent(ctx, k, ang, color) {
    if (k <= 0 || k >= 1) return;
    var e = 1 - (1 - k) * (1 - k);
    ctx.save();
    ctx.rotate(ang);
    ctx.translate(-150 + 300 * e, 0);
    ctx.scale(1.4 - 0.85 * e, 1.4 - 0.85 * e); // 멀어질수록 작아진다
    ctx.globalAlpha = Math.sin(k * Math.PI);
    ctx.fillStyle = color;
    moon(ctx, 96, 34);
    ctx.fillStyle = '#FFFFFF';
    moon(ctx, 92, 14);
    ctx.restore();
  }

  // 오른쪽으로 볼록한 초승달 (h: 반 높이, w: 두께)
  function moon(ctx, h, w) {
    ctx.beginPath();
    ctx.moveTo(-30, -h);
    ctx.quadraticCurveTo(30 + w, 0, -30, h);
    ctx.quadraticCurveTo(30 - w, 0, -30, -h);
    ctx.fill();
  }

  // 방패 충격: 육각 방패가 몬스터를 내려찍고 고리와 금이 퍼진다
  StrikeFx.prototype._drawBash = function (ctx, p) {
    ctx.save();
    ctx.translate(this.mirror.x[5], this.mirror.y[5]);
    var inK = clamp01(p / HIT_AT);
    var h = clamp01((p - HIT_AT) / (1 - HIT_AT));
    var r = 84 * (2.2 - 1.2 * inK * inK);
    var a = h > 0 ? 1 - h : inK;
    var i;
    var img = this.sprites.fx('shield');
    if (img) {
      // 멀리서 날아와 부딪친 뒤 잠깐 버티다 사라진다. 부딪친 순간 떨린다
      var hold = h > 0 ? 1 - clamp01((h - 0.45) / 0.55) : inK;
      var jolt = h > 0 && h < 0.3 ? Math.sin(p * 190) * 5 * (1 - h / 0.3) : 0;
      ctx.globalAlpha = hold;
      ctx.drawImage(img, -r + jolt, -r, r * 2, r * 2);
    } else {
      ctx.globalAlpha = a * 0.35;
      ctx.fillStyle = '#9FB6D2';
      hexagon(ctx, r);
      ctx.fill();
      ctx.globalAlpha = a;
      ctx.strokeStyle = '#F0C860'; // 방패의 금테
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      hexagon(ctx, r * 0.72);
      ctx.stroke();
    }
    if (h > 0) {
      ctx.globalAlpha = 1 - h;
      ctx.lineWidth = 12 * (1 - h) + 1;
      ctx.strokeStyle = '#8FB0D8';
      ctx.beginPath();
      ctx.arc(0, 0, 60 + 130 * (1 - (1 - h) * (1 - h)), 0, TAU);
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (i = 0; i < 8; i++) {
        var q = i * TAU / 8 + 0.3;
        var r1 = 50 + 60 * h;
        var r2 = r1 + 34 + (i % 3) * 14;
        ctx.moveTo(Math.cos(q) * r1, Math.sin(q) * r1);
        ctx.lineTo(Math.cos(q + 0.12) * (r1 + r2) / 2, Math.sin(q + 0.12) * (r1 + r2) / 2);
        ctx.lineTo(Math.cos(q) * r2, Math.sin(q) * r2);
      }
      ctx.stroke();
    }
    ctx.restore();
  };

  function hexagon(ctx, r) {
    ctx.beginPath();
    for (var i = 0; i < 6; i++) {
      var q = Math.PI / 6 + i * Math.PI / 3;
      ctx.lineTo(Math.cos(q) * r, Math.sin(q) * r);
    }
    ctx.closePath();
  }

  // 마법 책: 몬스터 앞에 펼쳐지고 책장이 사방으로 날아가 덮친다
  StrikeFx.prototype._drawBook = function (ctx, p) {
    var x = this.mirror.x[5];
    var y = this.mirror.y[5] + 70;
    var k = clamp01(p / 0.18);
    var fade = 1 - clamp01((p - 0.6) / 0.4);
    var glow = Math.sin(clamp01(p / 0.7) * Math.PI);
    var i;
    if (this._glow) { // 책 뒤로 번지는 은은한 빛
      var gs = 330 * (0.7 + 0.3 * glow);
      ctx.globalAlpha = 0.8 * glow;
      ctx.drawImage(this._glow, x - gs / 2, y - 25 - gs / 2, gs, gs);
    }
    if (this._page) {
      for (i = 0; i < SHEETS; i++) {
        var q = clamp01((p - 0.1 - i * 0.02) / 0.55);
        if (q <= 0 || q >= 1) continue;
        var e = 1 - (1 - q) * (1 - q);
        var ang = -Math.PI * (0.08 + 0.84 * i / (SHEETS - 1));
        var d = 40 + (150 + 40 * (i % 3)) * e;
        ctx.save();
        ctx.translate(x + Math.cos(ang) * d, y - 20 + Math.sin(ang) * d);
        ctx.rotate(ang + Math.PI / 2 + e * (i % 2 ? 2 : -2));
        var flip = Math.cos(q * 9 + i);
        var ps = 1.35 - 0.85 * e; // 멀리 날아갈수록 작아진다
        ctx.scale((Math.abs(flip) < 0.15 ? 0.15 : flip) * ps, ps);
        ctx.globalAlpha = 1 - q * q;
        ctx.drawImage(this._page, -17, -22, 34, 44);
        ctx.restore();
      }
    }
    var img = this.sprites.fx('book');
    if (!img) return;
    var w = 150 * (0.4 + 0.6 * k * (2 - k));
    var h = w * img.height / img.width;
    ctx.globalAlpha = k * fade;
    ctx.drawImage(img, x - w / 2, y - h * 0.45 - 6 * glow, w, h);
  };

  // 박쥐 떼: 카밀라 쪽에서 날아와 몬스터를 덮치고 흩어진 뒤, 핏빛이 주인공에게 돌아온다
  StrikeFx.prototype._drawBats = function (ctx, p, color) {
    var img = this.sprites.fx('bat');
    var mx = this.mirror.x[5];
    var my = this.mirror.y[5];
    var sx = this.view.partnerBackX[this._strikeSlot];
    var sy = this.view.charTop + 60;
    var i;
    if (img) {
      for (i = 0; i < BATS; i++) {
        var k = clamp01((p - i * 0.02) / 0.6);
        if (k <= 0 || k >= 1) continue;
        // 앞 절반은 몬스터로, 뒤 절반은 몬스터를 지나 위로 흩어진다
        var a = i * TAU / BATS;
        var tx = mx + Math.cos(a) * 85;
        var ty = my + Math.sin(a) * 75;
        var x;
        var y;
        if (k < 0.5) {
          var e = k * 2;
          x = sx + (tx - sx) * e;
          y = sy + (ty - sy) * e - Math.sin(e * Math.PI) * 50;
        } else {
          var f = (k - 0.5) * 2;
          x = tx + (tx - mx) * f * 1.4;
          y = ty - 130 * f * f;
        }
        var w = (56 + 16 * (i % 3)) * (k < 0.5 ? 1.35 - 1.1 * k : 0.8 - 0.8 * (k - 0.5)); // 멀어질수록 작아진다
        var h = w * img.height / img.width * (0.65 + 0.45 * Math.sin(p * 45 + i * 2)); // 날갯짓
        ctx.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
        ctx.drawImage(img, x - w / 2, y - h / 2, w, h);
      }
    }
    ctx.fillStyle = color;
    for (i = 0; i < MOTES; i++) {
      var m = clamp01((p - 0.42 - i * 0.025) / 0.36);
      if (m <= 0 || m >= 1) continue;
      var s = m * m;
      var bx = mx + Math.cos(i * 2.4) * 60;
      var by = my + Math.sin(i * 2.4) * 50;
      ctx.globalAlpha = 0.95;
      ctx.beginPath();
      ctx.arc(bx + (this.view.heroX - bx) * s + Math.sin(m * Math.PI) * (i % 2 ? 40 : -40), by + (this.heroY - by) * s, 3 + 7 * s, 0, TAU); // 주인공 쪽으로 다가올수록 커진다
      ctx.fill();
    }
  };

  // 시간 되감기: 시계판이 거꾸로 돌고 바늘은 더 빨리 되감긴다
  StrikeFx.prototype._drawClock = function (ctx, p) {
    var img = this.sprites.fx('clock');
    var inK = clamp01(p / 0.15);
    var fade = 1 - clamp01((p - 0.65) / 0.35);
    var spin = 1 - (1 - p) * (1 - p);
    var r = 98 * (0.6 + 0.4 * inK * (2 - inK)) * (1 + 0.25 * (1 - fade));
    ctx.save();
    ctx.translate(this.mirror.x[5], this.mirror.y[5]);
    ctx.globalAlpha = 0.9 * inK * fade;
    if (img) {
      ctx.rotate(-spin * 1.6);
      ctx.drawImage(img, -r, -r, r * 2, r * 2);
      ctx.rotate(spin * 1.6);
    }
    ctx.lineCap = 'round';
    hand(ctx, -spin * TAU * 2.5, r * 0.78, 5);
    hand(ctx, -spin * TAU * 0.8 + 1.2, r * 0.5, 8);
    ctx.strokeStyle = '#FFE08A';
    ctx.lineWidth = 8 * (1 - p) + 1;
    ctx.beginPath();
    ctx.arc(0, 0, r + 70 * (1 - inK) + 10 + 60 * (1 - fade), 0, TAU);
    ctx.stroke();
    ctx.restore();
  };

  function hand(ctx, ang, len, w) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.sin(ang) * len, -Math.cos(ang) * len);
    ctx.strokeStyle = '#1A1208';
    ctx.lineWidth = w + 4;
    ctx.stroke();
    ctx.strokeStyle = '#FFF0B8';
    ctx.lineWidth = w;
    ctx.stroke();
  }

  // 기절: 몬스터 위를 도는 별 3개
  StrikeFx.prototype._drawStun = function (ctx) {
    var cx = this.mirror.x[8];
    var cy = this.mirror.y[8] - 44;
    ctx.fillStyle = '#FFE27A';
    ctx.globalAlpha = 1;
    for (var i = 0; i < 3; i++) {
      var q = this._time * 6 + i * TAU / 3;
      star(ctx, cx + Math.cos(q) * 38, cy + Math.sin(q) * 11, 9 + 2 * Math.sin(q));
    }
  };

  function star(ctx, x, y, r) {
    ctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var q = -Math.PI / 2 + i * Math.PI / 5;
      var rr = i % 2 ? r * 0.45 : r;
      ctx.lineTo(x + Math.cos(q) * rr, y + Math.sin(q) * rr);
    }
    ctx.fill();
  }

  // 결빙이 걸리는 순간: 눈꽃이 커지며 퍼지는 파동
  StrikeFx.prototype._drawFrost = function (ctx, p) {
    var e = 1 - (1 - p) * (1 - p);
    var r = 40 + 130 * e;
    ctx.save();
    ctx.translate(this.mirror.x[5], this.mirror.y[5]);
    ctx.rotate(p * 0.35);
    ctx.globalAlpha = 1 - p;
    ctx.strokeStyle = '#7FD4FA';
    ctx.lineWidth = 7 * (1 - p) + 1;
    ctx.beginPath();
    for (var i = 0; i < 6; i++) {
      var q = i * Math.PI / 3;
      var c = Math.cos(q);
      var s = Math.sin(q);
      ctx.moveTo(0, 0);
      ctx.lineTo(c * r, s * r);
      for (var j = 0; j < 2; j++) {
        var b = r * (0.5 + 0.25 * j);
        var l = r * 0.2;
        ctx.moveTo(c * b + Math.cos(q + 0.9) * l, s * b + Math.sin(q + 0.9) * l);
        ctx.lineTo(c * b, s * b);
        ctx.lineTo(c * b + Math.cos(q - 0.9) * l, s * b + Math.sin(q - 0.9) * l);
      }
    }
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.stroke();
    ctx.restore();
  };

  // 피격 방어 실드가 남아 있는 동안 주인공을 감싸는 막: 가장자리로 갈수록 짙은 빛 + 테두리를 따라 도는 잎
  StrikeFx.prototype._drawShield = function (ctx) {
    var left = this.combat.attackShield;
    for (var i = 0; i < left.length; i++) {
      if (left[i] <= 0 || !this.partners[i]) continue;
      var t = this._time;
      var x = this.view.heroX;
      var y = this.heroY;
      var pulse = 0.5 + 0.5 * Math.sin(t * 2.5);
      if (this._shell) {
        ctx.globalAlpha = 0.75 + 0.25 * pulse;
        ctx.drawImage(this._shell, x - SHIELD_RX * 1.15, y - SHIELD_RY * 1.15, SHIELD_RX * 2.3, SHIELD_RY * 2.3);
      }
      var ward = this.sprites.fx('ward');
      if (ward) {
        // 덩굴 고리: 천천히 돌며 숨 쉬듯 커졌다 작아진다
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(1, SHIELD_RY / SHIELD_RX);
        ctx.rotate(t * 0.35);
        var ws = SHIELD_RX * WARD_SIZE * (1 + 0.02 * pulse);
        ctx.globalAlpha = 1;
        ctx.drawImage(ward, -ws / 2, -ws / 2, ws, ws);
        ctx.restore();
        continue;
      }
      if (!this._leaf) continue;
      for (var n = 0; n < SHIELD_LEAVES; n++) {
        var q = t * 0.7 + n * TAU / SHIELD_LEAVES;
        var size = 17 + 5 * Math.sin(n * 2.3);
        ctx.save();
        ctx.translate(x + Math.cos(q) * SHIELD_RX, y + Math.sin(q) * SHIELD_RY);
        ctx.rotate(q + 2.3 + 0.25 * Math.sin(t * 3 + n));
        ctx.globalAlpha = 0.95;
        ctx.drawImage(this._leaf, -size / 2, -size / 2, size, size);
        ctx.restore();
      }
    }
  };

  // 막 그림 (1회 생성): 가운데는 비고 가장자리가 밝은 구 + 왼쪽 위 반사광
  function shellSprite() {
    if (typeof document === 'undefined') return null;
    var c = document.createElement('canvas');
    c.width = c.height = 368;
    var g = c.getContext('2d');
    var m = 184;
    var r = 160;
    var grad = g.createRadialGradient(m, m, r * 0.55, m, m, r * 1.12);
    grad.addColorStop(0, 'rgba(94,209,122,0)');
    grad.addColorStop(0.6, 'rgba(94,209,122,0.22)');
    grad.addColorStop(0.78, 'rgba(170,255,170,0.6)');
    grad.addColorStop(0.82, 'rgba(94,209,122,0.35)');
    grad.addColorStop(1, 'rgba(94,209,122,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 368, 368);
    g.lineCap = 'round';
    g.strokeStyle = 'rgba(255,255,255,0.7)';
    g.lineWidth = 7;
    g.beginPath();
    g.arc(m, m, r * 0.86, Math.PI * 1.12, Math.PI * 1.36);
    g.stroke();
    g.lineWidth = 4;
    g.beginPath();
    g.arc(m, m, r * 0.86, Math.PI * 1.41, Math.PI * 1.46);
    g.stroke();
    return c;
  }

  // 공격을 막은 순간: 주인공 앞에서 퍼지는 고리
  StrikeFx.prototype._drawBlock = function (ctx, p) {
    var e = 1 - (1 - p) * (1 - p);
    var ward = this._blockWard ? this.sprites.fx('ward') : null;
    if (ward) {
      // 덩굴 고리가 공격을 받아 내고 터지듯 커지며 사라진다
      var ws = SHIELD_RX * WARD_SIZE * (1 + 0.55 * e);
      ctx.save();
      ctx.translate(this.view.heroX, this.heroY);
      ctx.rotate(this._time * 0.35 + e * 0.5);
      ctx.globalAlpha = 1 - p * p;
      ctx.drawImage(ward, -ws / 2, -ws / 2, ws, ws);
      ctx.restore();
    }
    ctx.strokeStyle = this._blockColor;
    ctx.lineWidth = (ward ? 5 : 12) * (1 - p) + 1; // 덩굴 고리가 있으면 가려지지 않게 얇게
    ctx.globalAlpha = 1 - p;
    ctx.beginPath();
    ctx.ellipse(this.view.heroX, this.heroY, 74 + 60 * e, 98 + 60 * e, 0, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(this.view.heroX, this.heroY, 74 + 36 * e, 98 + 36 * e, 0, 0, TAU);
    ctx.stroke();
  };

  // 에너지 주입: 주는 동료에게서 받는 동료에게 위로 휘어 날아가는 빛
  StrikeFx.prototype._drawGive = function (ctx, p) {
    var x0 = this.view.partnerBackX[this._giveFrom];
    var x1 = this.view.partnerBackX[this._giveTo];
    var y0 = this.view.charTop + 90;
    for (var i = 0; i < MOTES; i++) {
      var k = clamp01((p - i * 0.04) / 0.65);
      if (k <= 0 || k >= 1) continue;
      var e = k * k * (3 - 2 * k);
      var x = x0 + (x1 - x0) * e;
      var y = y0 - Math.sin(e * Math.PI) * (80 + 10 * (i % 4));
      var r = 11 - i * 0.7;
      ctx.fillStyle = MOTE_COLORS[i % MOTE_COLORS.length];
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.arc(x, y, r * 1.8, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(x, y, r * 0.7, 0, TAU);
      ctx.fill();
    }
  };

  // 회복량·방어 글자: 주인공 위로 떠오른다
  // 회복: 크고 작은 녹십자가 주인공 둘레에서 떠오른다
  StrikeFx.prototype._drawHeal = function (ctx, p) {
    if (!this._cross) return;
    for (var i = 0; i < HEAL_CROSSES; i++) {
      var k = clamp01((p - i * 0.05) / 0.65);
      if (k <= 0 || k >= 1) continue;
      var s = 14 + 5 * (i % 3);
      var x = this.view.heroX + (i % 2 ? 1 : -1) * (22 + 11 * (i >> 1));
      ctx.globalAlpha = Math.sin(k * Math.PI);
      ctx.drawImage(this._cross, x - s / 2, this.heroY + 40 - (i % 3) * 14 - 75 * k - s / 2, s, s);
    }
  };

  StrikeFx.prototype._drawText = function (ctx, p) {
    var y = this.view.charTop + 10 - 34 * (1 - (1 - p) * (1 - p));
    ctx.globalAlpha = p > 0.6 ? 1 - (p - 0.6) / 0.4 : 1;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 30px GameFont, sans-serif';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#0B0B1A';
    var x = this.view.heroX;
    if (this._textCross && this._cross) {
      ctx.drawImage(this._cross, x - 44, y - 17, 32, 32);
      x += 16;
    }
    ctx.strokeText(this._text, x, y);
    ctx.fillStyle = this._textColor;
    ctx.fillText(this._text, x, y);
  };

  POF.StrikeFx = StrikeFx;
})(window.POF = window.POF || {});
