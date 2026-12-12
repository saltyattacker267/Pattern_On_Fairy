// 동료 스킬 연출 (기획서 3.4, 4.4)
// - 중단 플레이어 필드: 주인공 좌우에 편성 동료 백뷰 (1번 왼쪽, 2번 오른쪽). 게이지 완충 시 상징색 오오라 + 상향 별빛.
// - 액티브 컷인 (전투 정지 구간): 화면 어둡게(dimAlpha) + 동료 쪽에서 미끄러져 들어오는 컷인 띠 (컷인 일러스트 크롭 + 이름 + 스킬명)
// - 스킬 효과: 즉사(execute) 몬스터 위 보라 참격 / 참격 강화(slashBuff) 동안 주인공 불꽃 오오라 (종료 1초 전 점멸)
// - 치명타 참격: 타격 노드 위 CRITICAL! 상승 텍스트
// - 패시브 서브 컷인: 상단 몬스터 필드 진행 헤더 아래 구석(1번 동료 왼쪽, 2번 동료 오른쪽)에 얼굴 + 이름 + 패시브 이름을 잠깐 표시.
//   플레이어 시선이 상단에 있으므로 상단에 둔다. 전투 정지·화면 어둡게 없음 (2026-12-12 사용자 결정)
// 전투 모델(StageCombat)은 읽기 전용으로만 참조한다.
(function (POF) {
  'use strict';

  var E = POF.Events;
  var SLASH_SEC = 0.55;     // 즉사 참격 연출 시간
  var CRIT_SEC = 0.8;       // CRITICAL! 표시 시간
  var BAND_H = 170;         // 액티브 컷인 띠 높이
  var CUTIN_ART_W = 210;    // 컷인 띠 안 일러스트 폭
  var SPARKS = 6;
  var EMBERS = 10;
  var BUFF_COLOR = '#FF5A3A';
  var PASSIVE_Y = 58;       // 패시브 서브 컷인 위쪽 (진행 헤더 아래)
  var PASSIVE_W = 190;
  var PASSIVE_H = 46;
  var PASSIVE_MARGIN = 10;  // 화면 가장자리 여백
  var FACE_R = 17;

  // view: Balance.view, skillCfg: Balance.skill, mirrorGrid: 몬스터 필드 미러 그리드 (FieldRenderer가 매 프레임 갱신)
  function SkillFx(view, combat, bus, sprites, partners, skillCfg, mirrorGrid) {
    this.view = view;
    this.combat = combat;
    this.sprites = sprites;
    this.partners = partners;
    this.cfg = skillCfg;
    this.mirror = mirrorGrid;
    this.topH = view.height * view.topRatio;
    this.midH = view.height * view.midRatio;
    this._time = 0;
    this._slashT = -1;
    this._slashSlot = 0;
    this._critT = -1;
    this._critNode = 5;
    this._applySlot = -1;
    this._applyT = -1;      // 스킬 적용 직후 동료 백뷰 섬광
    this._passiveT = [];    // 슬롯별 패시브 서브 컷인 경과 시간 (-1: 없음)

    for (var p = 0; p < partners.length; p++) {
      if (sprites) sprites.preloadPartnerBack(partners[p].id);
      this._passiveT.push(-1);
    }

    var self = this;
    bus.on(E.SKILL_HIT, function (slot) {
      self._slashT = 0;
      self._slashSlot = slot;
    });
    bus.on(E.SKILL_APPLIED, function (slot) {
      self._applySlot = slot;
      self._applyT = 0;
    });
    bus.on(E.PATTERN_HIT, function (dmg, node) {
      if (!combat.lastHitCrit) return;
      self._critT = 0;
      self._critNode = node;
    });
    bus.on(E.PARTNER_PASSIVE, function (slot) {
      if (slot >= 0 && slot < self._passiveT.length) self._passiveT[slot] = 0;
    });
    bus.on(E.STAGE_STARTED, function () {
      self._slashT = -1;
      self._critT = -1;
      self._applyT = -1;
      for (var i = 0; i < self._passiveT.length; i++) self._passiveT[i] = -1;
    });
  }

  function clamp01(v) {
    return v < 0 ? 0 : (v > 1 ? 1 : v);
  }

  // 중단 필드 동료 백뷰 + 버프 오오라 + 몬스터 위 스킬 연출 (FieldRenderer 다음, 그리드 이전에 그린다)
  SkillFx.prototype.renderField = function (ctx, realDt) {
    this._time += realDt;
    var v = this.view;
    var footY = this.topH + this.midH - v.heroBottomGap;
    for (var s = 0; s < this.partners.length; s++) {
      var dir = s === 0 ? -1 : 1;
      this._drawPartnerBack(ctx, s, v.width / 2 + dir * v.partnerBackOffsetX, footY);
    }
    if (this.combat.slashBuffTimer > 0) this._drawBuffAura(ctx, v.width / 2, footY - v.heroHeight / 2);
    if (this._slashT >= 0) {
      this._slashT += realDt;
      if (this._slashT >= SLASH_SEC) this._slashT = -1;
      else this._drawSlash(ctx, this._slashT / SLASH_SEC);
    }
    if (this._critT >= 0) {
      this._critT += realDt;
      if (this._critT >= CRIT_SEC) this._critT = -1;
      else this._drawCrit(ctx, this._critT / CRIT_SEC);
    }
    if (this._applyT >= 0) {
      this._applyT += realDt;
      if (this._applyT >= 0.4) this._applyT = -1;
    }
  };

  // 패시브 서브 컷인 + 액티브 컷인 (모든 UI 위에 그린다)
  SkillFx.prototype.renderOverlay = function (ctx, realDt) {
    for (var s = 0; s < this._passiveT.length; s++) {
      if (this._passiveT[s] < 0) continue;
      this._passiveT[s] += realDt;
      if (this._passiveT[s] >= this.cfg.passiveBannerSec) this._passiveT[s] = -1;
      else this._drawPassive(ctx, s, this._passiveT[s] / this.cfg.passiveBannerSec);
    }
    this._drawCutin(ctx);
  };

  SkillFx.prototype._drawCutin = function (ctx) {
    var combat = this.combat;
    if (!combat.isSkillCutin() || combat.skillSlot < 0) return;
    var v = this.view;
    var p = 1 - combat.skillCutin / this.cfg.cutinSec;
    var fade = p > 0.85 ? (1 - p) / 0.15 : 1;

    ctx.globalAlpha = this.cfg.dimAlpha * fade;
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, v.width, v.height);
    ctx.globalAlpha = 1;

    var slot = combat.skillSlot;
    var pd = this.partners[slot];
    var dir = slot === 0 ? -1 : 1;
    var ip = clamp01(p / 0.25);
    var ease = 1 - (1 - ip) * (1 - ip);
    var ox = (1 - ease) * v.width * dir;
    var by = this.topH + this.midH / 2 - BAND_H / 2;

    ctx.globalAlpha = fade;
    ctx.fillStyle = 'rgba(11,11,26,0.92)';
    ctx.fillRect(ox, by, v.width, BAND_H);
    // 상하 상징색 테두리
    ctx.fillStyle = pd.color;
    ctx.shadowColor = pd.color;
    ctx.shadowBlur = 14;
    ctx.fillRect(ox, by - 2, v.width, 4);
    ctx.fillRect(ox, by + BAND_H - 2, v.width, 4);
    ctx.shadowBlur = 0;

    // 컷인 일러스트 크롭 (동료 쪽 끝에 배치)
    var artX = slot === 0 ? ox : ox + v.width - CUTIN_ART_W;
    var img = this.sprites ? this.sprites.partner(pd.id) : null;
    if (img) {
      var c = pd.card;
      var iw = img.naturalWidth;
      var ih = img.naturalHeight;
      var sw = iw * 0.5;
      var sh = sw * BAND_H / CUTIN_ART_W;
      var sx = iw * c.cx - sw / 2;
      if (sx < 0) sx = 0;
      if (sx > iw - sw) sx = iw - sw;
      ctx.drawImage(img, sx, ih * c.top, sw, sh, artX, by, CUTIN_ART_W, BAND_H);
    } else {
      ctx.globalAlpha = 0.4 * fade;
      ctx.fillStyle = pd.color;
      ctx.fillRect(artX, by, CUTIN_ART_W, BAND_H);
      ctx.globalAlpha = fade;
    }

    // 이름 + 스킬명 (일러스트 반대쪽)
    var tx = slot === 0 ? ox + CUTIN_ART_W + 24 : ox + v.width - CUTIN_ART_W - 24;
    ctx.textAlign = slot === 0 ? 'left' : 'right';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 36px sans-serif';
    ctx.fillStyle = pd.color;
    ctx.shadowColor = pd.color;
    ctx.shadowBlur = 16;
    ctx.fillText(pd.name, tx, by + BAND_H * 0.38);
    ctx.shadowBlur = 0;
    ctx.font = 'bold 22px sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(pd.active.label, tx, by + BAND_H * 0.68);
    ctx.globalAlpha = 1;
  };

  // 패시브 서브 컷인: 동료 쪽 가장자리에서 미끄러져 들어오는 작은 띠 (얼굴 원 + 이름 + 패시브 이름), 끝에 흐려진다
  SkillFx.prototype._drawPassive = function (ctx, slot, p) {
    var pd = this.partners[slot];
    var w = this.view.width;
    var left = slot === 0;
    var inP = clamp01(p / 0.12);
    var ease = 1 - (1 - inP) * (1 - inP);
    var alpha = p > 0.75 ? (1 - p) / 0.25 : 1;
    var slide = (1 - ease) * (PASSIVE_W + PASSIVE_MARGIN);
    var x = left ? PASSIVE_MARGIN - slide : w - PASSIVE_MARGIN - PASSIVE_W + slide;
    var y = PASSIVE_Y;

    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(11,11,26,0.88)';
    ctx.fillRect(x, y, PASSIVE_W, PASSIVE_H);
    ctx.fillStyle = pd.color;
    ctx.shadowColor = pd.color;
    ctx.shadowBlur = 12;
    // 동료 쪽 가장자리 상징색 띠
    ctx.fillRect(left ? x : x + PASSIVE_W - 4, y, 4, PASSIVE_H);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = pd.color;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, y, PASSIVE_W, PASSIVE_H);

    // 얼굴 원 (컷인 일러스트 얼굴 크롭)
    var fx = left ? x + 10 + FACE_R : x + PASSIVE_W - 10 - FACE_R;
    var fy = y + PASSIVE_H / 2;
    var img = this.sprites ? this.sprites.partner(pd.id) : null;
    ctx.save();
    ctx.beginPath();
    ctx.arc(fx, fy, FACE_R, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = pd.color;
    ctx.fillRect(fx - FACE_R, fy - FACE_R, FACE_R * 2, FACE_R * 2);
    if (img) {
      var c = pd.card;
      var size = img.naturalWidth * 0.3;
      ctx.drawImage(img, img.naturalWidth * c.cx - size / 2, img.naturalHeight * c.faceY - size / 2, size, size,
        fx - FACE_R, fy - FACE_R, FACE_R * 2, FACE_R * 2);
    }
    ctx.restore();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = pd.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(fx, fy, FACE_R, 0, Math.PI * 2);
    ctx.stroke();

    // 이름 (상징색) + 패시브 이름
    var tx = left ? fx + FACE_R + 10 : fx - FACE_R - 10;
    ctx.textAlign = left ? 'left' : 'right';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillStyle = pd.color;
    ctx.fillText(pd.name, tx, y + 14);
    ctx.font = 'bold 16px sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(pd.passive.label, tx, y + 32);
    ctx.globalAlpha = 1;
  };

  SkillFx.prototype._drawPartnerBack = function (ctx, slot, cx, footY) {
    var pd = this.partners[slot];
    var combat = this.combat;
    var t = this._time;
    var hh = this.view.partnerBackHeight;
    var bob = Math.sin(t * 2 + slot * 1.7) * 3;
    var cy = footY - hh / 2 + bob;
    var full = combat.energy[slot] >= combat.energyCap[slot];
    var img = this.sprites ? this.sprites.partnerBack(pd.id) : null;
    var hw = img ? hh * img.naturalWidth / img.naturalHeight : hh * 0.6;

    // 완충 오오라 (sin(time) 맥동) / 스킬 적용 직후 섬광
    var flash = this._applyT >= 0 && this._applySlot === slot ? 1 - this._applyT / 0.4 : 0;
    if (full || flash > 0) {
      var glow = 0.5 + 0.5 * Math.sin(t * 4);
      ctx.globalAlpha = full ? 0.18 + 0.2 * glow : 0.5 * flash;
      ctx.fillStyle = pd.color;
      ctx.shadowColor = pd.color;
      ctx.shadowBlur = 30 + 14 * glow;
      ctx.beginPath();
      ctx.ellipse(cx, cy, hw * 0.42, hh * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
    }

    if (img) {
      ctx.drawImage(img, cx - hw / 2, cy - hh / 2, hw, hh);
    } else {
      // [Fallback] 상징색 원
      ctx.fillStyle = pd.color;
      ctx.beginPath();
      ctx.arc(cx, cy, 22, 0, Math.PI * 2);
      ctx.fill();
    }

    if (full) {
      ctx.fillStyle = '#FFFFFF';
      ctx.shadowColor = pd.color;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      for (var i = 0; i < SPARKS; i++) {
        var k = (t * 0.7 + i / SPARKS) % 1;
        var px = cx + Math.sin(i * 2.4 + t * 2) * hw * 0.4;
        var py = cy + hh * 0.3 - k * hh * 0.9;
        var pr = 2.5 * (1 - k);
        ctx.moveTo(px + pr, py);
        ctx.arc(px, py, pr, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.shadowBlur = 0;
    }
  };

  // 참격 강화 버프: 주인공 주변 불꽃 오오라 + 상승 불씨 (종료 1초 전부터 점멸)
  SkillFx.prototype._drawBuffAura = function (ctx, cx, cy) {
    var t = this._time;
    var left = this.combat.slashBuffTimer;
    if (left < 1 && ((t * 10) | 0) % 2 === 0) return;
    var hh = this.view.heroHeight;
    var flicker = 0.5 + 0.5 * Math.sin(t * 13) * Math.sin(t * 7);
    ctx.globalAlpha = 0.2 + 0.15 * flicker;
    ctx.fillStyle = BUFF_COLOR;
    ctx.shadowColor = BUFF_COLOR;
    ctx.shadowBlur = 28;
    ctx.beginPath();
    ctx.ellipse(cx, cy, hh * 0.32, hh * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = '#FFB347';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    for (var i = 0; i < EMBERS; i++) {
      var k = (t * 0.9 + i / EMBERS) % 1;
      var px = cx + Math.sin(i * 1.9 + t * 3) * hh * 0.28;
      var py = cy + hh * 0.4 - k * hh;
      var pr = 3 * (1 - k);
      ctx.moveTo(px + pr, py);
      ctx.arc(px, py, pr, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  };

  // 즉사 참격: 몬스터 프레임 중앙에 보라 대각 참격 3줄이 그어진 뒤 흩어진다
  SkillFx.prototype._drawSlash = function (ctx, p) {
    var g = this.mirror;
    var cx = g.x[5];
    var cy = g.y[5];
    var len = g.spacing * 1.8;
    var color = this.partners[this._slashSlot].color;
    var draw = clamp01(p / 0.35);
    var alpha = p < 0.6 ? 1 : 1 - (p - 0.6) / 0.4;
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = '#FFFFFF';
    ctx.shadowColor = color;
    ctx.shadowBlur = 22;
    ctx.lineCap = 'round';
    for (var i = 0; i < 3; i++) {
      var off = (i - 1) * g.spacing * 0.35;
      var d = clamp01(draw * 1.4 - i * 0.2);
      if (d <= 0) continue;
      var x0 = cx - len / 2 + off;
      var y0 = cy - len / 2 - off * 0.3;
      ctx.lineWidth = 7 * (1 - p * 0.6);
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x0 + len * d, y0 + len * d);
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
    // 보라 섬광
    ctx.globalAlpha = 0.3 * (1 - p);
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, this.view.width, this.topH);
    ctx.globalAlpha = 1;
    ctx.lineCap = 'butt';
  };

  SkillFx.prototype._drawCrit = function (ctx, p) {
    var g = this.mirror;
    var node = this._critNode >= 1 && this._critNode <= 9 ? this._critNode : 5;
    var x = g.x[node];
    var y = g.y[node] - 20 - p * 40;
    var scale = p < 0.15 ? 0.6 + p / 0.15 * 0.6 : 1.2 - (p - 0.15) * 0.25;
    ctx.globalAlpha = p < 0.7 ? 1 : 1 - (p - 0.7) / 0.3;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 26px sans-serif';
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = '#FFE600';
    ctx.shadowColor = '#FF5A3A';
    ctx.shadowBlur = 14;
    ctx.fillText('CRITICAL!', 0, 0);
    ctx.restore();
    ctx.globalAlpha = 1;
  };

  POF.SkillFx = SkillFx;
})(window.POF = window.POF || {});
