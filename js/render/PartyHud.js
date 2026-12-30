// 동료 세로 패널·에너지 게이지 및 콤보 표시 (기획서 3.2, 4.2)
// - 컨트롤 존 좌/우 여백 전체: 1번 동료(7번 노드 쪽), 2번 동료(9번 노드 쪽) 세로 패널 (2026-12-12 사용자 결정)
//   패널은 컷인 일러스트(cutin_[id].png)의 상반신을 세로로 크롭한다 (기획서 3.4, 별도 리소스 없음).
//   이미지가 없으면 상징색 패널 + 이름.
// - 에너지 게이지: 패널 아래에서 위로 차오른다. 아직 차지 않은 위쪽은 어둡게 가리고,
//   동료 게이지 칸 수(gaugeCells)만큼 칸 구분선을 그린다.
//   게이지 이미지가 있으면 초상화는 항상 밝게 두고, 패널 옆(노드 쪽) 세로 게이지로만 충전량을 보여준다 (2026-12-24 사용자 결정).
// - 완충 시 sin(time) 테두리 오오라 발광 + 상향 스파클 (기획서 3.4 동료 완충 오오라, 패널 터치 유도)
// - 중단 플레이어 필드 우측: 콤보 수 + 유지 시간 막대 (콤보 0이면 숨김)
// 전투 모델(StageCombat)은 읽기 전용으로만 참조한다.
(function (POF) {
  'use strict';

  var MAX_COMBO_TEXT = 1000;
  var SPARKS = 8;
  var CORNER = 10;          // 패널 모서리 반경
  var NAME_BAND_H = 24;     // 패널 하단 이름 띠 높이
  var FILL_SPEED = 12;      // 게이지 표시가 실제 에너지를 따라가는 속도 (초당 비율)
  var PANEL_BG = '#1A1030';

  // view: Balance.view, combat: StageCombat, sprites: SpriteCache, partners: 편성 동료 데이터 배열 (슬롯 순서)
  // layout: { panelX: [슬롯별 패널 왼쪽 x], panelY, panelW, panelH, comboX, comboY }
  // skin: HudSkin (HUD 부품 이미지)
  function PartyHud(view, combat, sprites, partners, layout, skin) {
    this.view = view;
    this.combat = combat;
    this.sprites = sprites;
    this.partners = partners;
    this.layout = layout;
    this.skin = skin;
    this._time = 0;
    this._shown = [];       // 슬롯별 게이지 표시 비율 (부드럽게 차오르는 연출용)
    // 콤보 문자열 사전 생성 (프레임 내 문자열 결합 금지)
    this._comboTexts = [];
    for (var i = 0; i < MAX_COMBO_TEXT; i++) this._comboTexts.push(i + ' COMBO');
    for (var p = 0; p < partners.length; p++) this._shown.push(0);
    this.refresh();
  }

  // 편성이 바뀐 뒤 호출 (partners 배열은 main.js가 슬롯 순서로 갱신한다. 빈 슬롯은 null)
  PartyHud.prototype.refresh = function () {
    for (var p = 0; p < this.partners.length; p++) {
      this._shown[p] = 0;
      if (this.partners[p] && this.sprites) this.sprites.preloadPartner(this.partners[p].id);
    }
  };

  PartyHud.prototype.render = function (ctx, realDt) {
    this._time += realDt;
    // 빈 슬롯은 패널·게이지를 그리지 않는다
    for (var s = 0; s < this.partners.length; s++) {
      if (this.partners[s]) this._drawPanel(ctx, s, realDt);
    }
    this._drawCombo(ctx);
  };

  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  }

  PartyHud.prototype._drawPanel = function (ctx, slot, realDt) {
    var L = this.layout;
    var pd = this.partners[slot];
    var x = L.panelX[slot];
    var y = L.panelY;
    var w = L.panelW;
    var h = L.panelH;
    var ratio = this.combat.energyRatio(slot);
    if (ratio > 1) ratio = 1;
    var full = ratio >= 1;
    var t = this._time;
    var skin = this.skin;
    var frameSkin = skin.ready('panel_partner');
    var gaugeSkin = skin.ready('gauge_energy_frame') && skin.ready('gauge_energy_fill');
    var out = frameSkin ? skin.cfg.partnerFrameOut : 0;  // 틀이 패널 밖으로 나가는 폭
    var inset = frameSkin ? skin.cfg.partnerInset : 0;   // 틀에 가리는 안쪽 폭

    // 게이지 표시: 증가는 부드럽게 따라가고, 감소(스테이지 시작·스킬 사용)는 즉시 반영
    var shown = this._shown[slot];
    if (ratio < shown) {
      shown = ratio;
    } else {
      var k = realDt * FILL_SPEED;
      shown += (ratio - shown) * (k > 1 ? 1 : k);
      if (ratio - shown < 0.002) shown = ratio;
    }
    this._shown[slot] = shown;

    // 완충 오오라 (sin(time) 테두리 발광)
    var glow = 0.5 + 0.5 * Math.sin(t * 4);
    if (full) {
      ctx.globalAlpha = 0.35 + 0.45 * glow;
      ctx.strokeStyle = pd.color;
      ctx.shadowColor = pd.color;
      ctx.shadowBlur = 18 + 14 * glow;
      ctx.lineWidth = 6;
      roundRectPath(ctx, x - 2 - out, y - 2 - out, w + 4 + out * 2, h + 4 + out * 2, frameSkin ? 3 : CORNER + 2);
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
    }

    // 패널 내부 (둥근 사각 클립)
    ctx.save();
    roundRectPath(ctx, x, y, w, h, CORNER);
    ctx.clip();
    ctx.fillStyle = PANEL_BG;
    ctx.fillRect(x, y, w, h);

    var img = this.sprites ? this.sprites.partner(pd.id) : null;
    if (img) {
      // 컷인 상반신 세로 크롭: 얼굴이 모든 동료에서 같은 크기로 패널 가운데에 온다
      var c = pd.face;
      var pf = this.view.partyFace;
      var iw = img.naturalWidth;
      var ih = img.naturalHeight;
      var sw = iw * c.size * w / pf.size;
      var sh = sw * h / w;
      var sx = iw * c.x - sw / 2;
      var sy = Math.max(0, ih * c.y - sh * pf.y);
      if (sx < 0) sx = 0;
      if (sx > iw - sw) sx = iw - sw;
      if (c.look === (slot === 0 ? 1 : -1)) {
        ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
      } else {
        // 화면 안쪽을 바라보게 좌우를 뒤집는다
        ctx.save();
        ctx.translate(x * 2 + w, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
        ctx.restore();
      }
    } else {
      // [Fallback] 상징색 패널
      ctx.globalAlpha = 0.4;
      ctx.fillStyle = pd.color;
      ctx.fillRect(x, y, w, h);
      ctx.globalAlpha = 1;
    }

    // 차오른 부분: 상징색 틴트 / 아직 차지 않은 위쪽: 어둡게
    var fillH = h * shown;
    var fillTop = y + h - fillH;
    if (fillH > 0 && !gaugeSkin) {
      ctx.globalAlpha = full ? 0.12 + 0.1 * glow : 0.2;
      ctx.fillStyle = pd.color;
      ctx.fillRect(x, fillTop, w, fillH);
      ctx.globalAlpha = 1;
    }
    if (!full && !gaugeSkin) {
      ctx.globalAlpha = 0.65;
      ctx.fillStyle = '#000000';
      ctx.fillRect(x, y, w, h - fillH);
      ctx.globalAlpha = 1;
    }

    // 칸 구분선 (아래에서 위로 1칸 = 타격 1회)
    var cells = pd.gaugeCells;
    if (!gaugeSkin) {
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      for (var i = 1; i < cells; i++) {
        var ly = y + h - h * i / cells;
        ctx.fillRect(x, ly - 1, w, 2);
      }
    }

    // 차오른 경계선 (충전 중일 때만)
    if (fillH > 0 && !full && !gaugeSkin) {
      ctx.fillStyle = pd.color;
      ctx.shadowColor = pd.color;
      ctx.shadowBlur = 10;
      ctx.fillRect(x, fillTop - 1.5, w, 3);
      ctx.shadowBlur = 0;
    }

    // 이름 띠
    ctx.globalAlpha = 0.6;
    ctx.fillStyle = '#000000';
    ctx.fillRect(x, y + h - NAME_BAND_H - inset, w, NAME_BAND_H + inset);
    ctx.globalAlpha = 1;
    ctx.fillStyle = full || gaugeSkin ? '#FFFFFF' : 'rgba(255,255,255,0.75)';
    ctx.font = 'bold 13px GameFont, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pd.name, x + w / 2, y + h - NAME_BAND_H / 2 - inset);
    ctx.restore();

    // 테두리 (틀 이미지가 있으면 틀을 덧씌운다)
    if (frameSkin) {
      skin.draw(ctx, 'panel_partner', x - out, y - out, w + out * 2, h + out * 2);
    } else {
      ctx.lineWidth = full ? 3 : 2;
      ctx.strokeStyle = pd.color;
      ctx.globalAlpha = full ? 1 : 0.6;
      roundRectPath(ctx, x, y, w, h, CORNER);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    if (gaugeSkin) this._drawEnergy(ctx, x, y, w, h, shown, full, glow, cells);

    // 완충 상향 스파클 (패널 터치 유도)
    if (full) {
      ctx.fillStyle = '#FFFFFF';
      ctx.shadowColor = pd.color;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      for (var s = 0; s < SPARKS; s++) {
        var p = (t * 0.6 + s / SPARKS) % 1;
        var px = x + w * (0.15 + 0.7 * ((s * 0.618) % 1)) + Math.sin(s * 2.4 + t * 2) * 6;
        var py = y + h - p * (h + 30);
        var pr = 3 * (1 - p);
        ctx.moveTo(px + pr, py);
        ctx.arc(px, py, pr, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.shadowBlur = 0;
    }
  };

  // 에너지 게이지 이미지: 패널 옆 노드 쪽에 세로로 세운다 (칸 구분선 1칸 = 타격 1회)
  PartyHud.prototype._drawEnergy = function (ctx, x, y, w, h, shown, full, glow, cells) {
    var skin = this.skin;
    var c = skin.cfg.energy;
    var o = c.frameOut;
    var gx = x < this.view.width / 2 ? x + w + c.gap : x - c.gap - c.w;
    var gy = y + c.padY;
    var gh = h - c.padY * 2;
    ctx.fillStyle = skin.cfg.hpTrack;
    ctx.fillRect(gx, gy, c.w, gh);
    skin.drawFillY(ctx, 'gauge_energy_fill', gx, gy, c.w, gh, shown);
    if (full) {
      ctx.globalAlpha = 0.45 * glow;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(gx, gy, c.w, gh);
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    for (var i = 1; i < cells; i++) ctx.fillRect(gx, gy + gh - gh * i / cells - 0.75, c.w, 1.5);
    // 빈 칸에서도 구분선이 보이게 밝은 선을 겹친다
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (i = 1; i < cells; i++) {
      if (i / cells > shown) ctx.fillRect(gx, gy + gh - gh * i / cells - 0.75, c.w, 1.5);
    }
    skin.draw(ctx, 'gauge_energy_frame', gx - o, gy - o, c.w + o * 2, gh + o * 2);
  };

  PartyHud.prototype._drawCombo = function (ctx) {
    var combat = this.combat;
    if (combat.combo <= 0) return;
    var L = this.layout;
    var n = combat.combo < MAX_COMBO_TEXT ? combat.combo : MAX_COMBO_TEXT - 1;
    if (this.skin.ready('panel_combo')) {
      var cc = this.skin.cfg.combo;
      ctx.globalAlpha = cc.alpha;
      this.skin.draw(ctx, 'panel_combo', L.comboX - cc.w / 2, L.comboY + cc.dy - cc.h / 2, cc.w, cc.h);
      ctx.globalAlpha = 1;
    }
    // 밧줄 공격 타이머 아래 가운데 (2026-12-13 UI 개편)
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 16px GameFont, sans-serif';
    ctx.fillStyle = '#FFE600';
    ctx.shadowColor = '#FFE600';
    ctx.shadowBlur = 10;
    ctx.fillText(this._comboTexts[n], L.comboX, L.comboY);
    ctx.shadowBlur = 0;
    // 유지 시간 막대 (가운데 정렬, 남은 비율만큼 양쪽에서 줄어든다)
    var bw = 80;
    var ratio = combat.comboRatio();
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.fillRect(L.comboX - bw / 2, L.comboY + 10, bw, 3);
    ctx.fillStyle = '#FFE600';
    ctx.fillRect(L.comboX - bw * ratio / 2, L.comboY + 10, bw * ratio, 3);
  };

  POF.PartyHud = PartyHud;
})(window.POF = window.POF || {});
