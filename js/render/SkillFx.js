// 동료 스킬 연출 (기획서 3.4, 4.4)
// - 중단 플레이어 필드: 주인공 좌우에 편성 동료 백뷰 (1번 왼쪽, 2번 오른쪽, 컨트롤 존 경계에서 잘림).
//   게이지 완충 시 일러스트 테두리에서 상징색 열기가 피어오르는 오오라 + 상향 별빛 (2026-12-13 UI 개편)
// - 게이지 완충 표시: 상단 좌우 구석(1번 왼쪽, 2번 오른쪽)에 삼각형 얼굴 + ON! (2026-12-29 사용자 요청: 전투에 집중하면 완충을 알아채기 어렵다)
//   슬롯별로 화면 안쪽을 바라보는 백뷰(_left/_right)를 쓴다 (Balance.view.partnerBackFacing)
// - 액티브 컷인 (전투 정지 구간): 화면 어둡게(dimAlpha) + 동료 쪽에서 미끄러져 들어오는 컷인 띠 (흐린 일러스트 배경 + 가운데 큰 스킬 이름)
// - 스킬 효과: 카스미 일섬(halve) 몬스터 높이에서 화면을 가로로 가르는 일섬 + 종이처럼 위아래로 갈라지는 연출 (2026-12-13 사용자 요청, 검 캐릭터라 대각 3줄 대신) / 버프 동안 주인공 머리 양옆 원형 아이콘 (오른쪽 칼: 공격력, 왼쪽 방패: 방어력)
//   (칼·방패 그림 + 남은 시간 테두리, 종료 1초 전 점멸. 2026-12-13 사용자 요청: 주인공 일러스트 위 오오라 대신)
// - 치명타 참격: 타격 노드 위 CRITICAL! 상승 텍스트
// - 패시브 서브 컷인: 상단 몬스터 필드 진행 헤더 아래 구석(1번 동료 왼쪽, 2번 동료 오른쪽)에 얼굴 + 이름 + 패시브 이름을 잠깐 표시. 완충 표시가 떠 있으면 그 아래로 내려간다.
//   플레이어 시선이 상단에 있으므로 상단에 둔다. 전투 정지·화면 어둡게 없음 (2026-12-12 사용자 결정)
// 전투 모델(StageCombat)은 읽기 전용으로만 참조한다.
(function (POF) {
  'use strict';

  var E = POF.Events;
  var SLASH_SEC = 0.75;     // 일섬 연출 시간
  var SLASH_SWEEP = 0.18;   // 일섬 선이 화면을 가로지르는 구간 (진행률)
  var TEAR_OPEN = 0.16;     // 갈라짐이 벌어지기 시작하는 진행률
  var TEAR_FULL = 0.34;     // 최대로 벌어진 진행률
  var TEAR_CLOSE = 0.62;    // 다시 붙기 시작하는 진행률
  var TEAR_GAP = 30;        // 최대 벌어짐 (px)
  var TEAR_JAGS = 24;       // 찢어진 가장자리 들쭉날쭉 점 수
  var TEAR_EDGE = 3;        // 찢어진 종이 단면(흰 가장자리) 두께
  var CRIT_SEC = 0.8;       // CRITICAL! 표시 시간
  var CRIT_BURST = 0.45;    // 치명타 폭발(광선·충격파·X자 참격)이 CRIT_SEC 중 차지하는 비율
  var CRIT_RAYS = 12;       // 치명타 광선 수
  var STREAKS = 14;         // 액티브 컷인 띠를 가로지르는 빛줄기 수
  var SPARKS = 6;
  var HEAT_LAYERS = 4;      // 피어오르는 열기 실루엣 겹 수
  var HEAT_RISE = 0.10;     // 열기 한 겹이 사라질 때까지 올라가는 거리 (백뷰 높이 비율)
  var HEAT_SPEED = 1.1;     // 열기 상승 속도 (초당 주기)
  var BUFF_ICON_R = 20;     // 버프 아이콘 반지름
  var PASSIVE_W = 190;
  var PASSIVE_SLIM_W = 128; // 완충 표시 아래에 뜰 때 폭 (얼굴이 이미 위에 있으므로 글자만 쓴다)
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
    this.legFade = null;  // LegFade (main.js가 연결)
    this.wingFlap = null; // WingFlap (날개가 있는 동료의 날갯짓, main.js가 연결)
    this.field = null;   // FieldRenderer (번갈아 공격할 때 동료가 자리를 비웠는지 읽는다, main.js가 연결)
    this.topH = view.height * view.topRatio;
    this.midH = view.height * view.midRatio;
    this.passiveY = view.fieldTop; // 패시브 서브 컷인 위쪽 (몬스터 정보 아래, 몬스터 필드 구석)
    this._time = 0;
    this._slashT = -1;
    this._slashSlot = 0;
    this._critT = -1;
    this._critWait = 0;  // 치명타 연출 시작까지 남은 시간 (돌진이 노드에 닿는 순간 터진다)
    this._critNode = 5;
    this._applySlot = -1;
    this._applyT = -1;      // 스킬 적용 직후 동료 백뷰 섬광
    this._readyK = [];      // 슬롯별 완충 표시가 들어온 정도 (0: 없음, 1: 다 들어옴)
    this._readyT = [];      // 슬롯별 완충 뒤 지난 시간
    this._passiveSlim = []; // 슬롯별 패시브 알림을 좁게 그리는지
    this._passiveT = [];    // 슬롯별 패시브 서브 컷인 경과 시간 (-1: 없음)

    this._buffSlot = -1;    // 참격 강화(slashBuff) 스킬을 가진 동료 슬롯 (버프 아이콘, refresh에서 계산)
    this._defSlot = -1;     // 방어력 버프(defPct) 스킬을 가진 동료 슬롯
    this._vulnSlot = -1;    // 받는 피해 증가 디버프(vulnPct) 스킬을 가진 동료 슬롯
    this._icons = POF.StatusIcons.create();
    this._silhouette = [];  // 슬롯별 상징색 실루엣 캔버스 (오오라용, 이미지 로드 후 1회 생성)
    this._silImg = [];      // 실루엣을 만든 원본 이미지 (바뀌면 다시 생성)
    // 일섬 찢어진 가장자리 들쭉날쭉 높이 (-1 ~ 1, 생성 시 1회)
    this._jagTop = new Float32Array(TEAR_JAGS + 1);
    this._jagBot = new Float32Array(TEAR_JAGS + 1);
    for (var j = 0; j <= TEAR_JAGS; j++) {
      this._jagTop[j] = Math.random() * 2 - 1;
      this._jagBot[j] = Math.random() * 2 - 1;
    }
    for (var p = 0; p < partners.length; p++) {
      this._passiveT.push(-1);
      this._passiveSlim.push(false);
      this._readyK.push(0);
      this._readyT.push(0);
      this._silhouette.push(null);
      this._silImg.push(null);
    }
    this.refresh();

    var self = this;
    bus.on(E.SKILL_HIT, function (slot) {
      if (combat.lastSkillCrit) { // 치명타 스킬: 무리·보스 한가운데에 CRITICAL!
        self._critT = 0;
        self._critWait = 0;
        self._critNode = 5;
      }
      if (!partners[slot] || partners[slot].fx !== 'tear') return; // 다른 피해 스킬 연출은 StrikeFx
      self._slashT = 0;
      self._slashSlot = slot;
    });
    bus.on(E.SKILL_APPLIED, function (slot) {
      self._applySlot = slot;
      self._applyT = 0;
    });
    bus.on(E.PATTERN_HIT, function (dmg, node) {
      if (!combat.lastHitCrit) return;
      self._critT = -1;
      self._critWait = combat.cfg.strikeSec * combat.cfg.strikeDashRatio;
      self._critNode = node;
    });
    bus.on(E.PARTNER_PASSIVE, function (slot) {
      if (slot >= 0 && slot < self._passiveT.length) {
        self._passiveT[slot] = 0;
        self._passiveSlim[slot] = false;
      }
    });
    bus.on(E.STAGE_STARTED, function () {
      self._slashT = -1;
      self._critT = -1;
      self._critWait = 0;
      self._applyT = -1;
      for (var i = 0; i < self._passiveT.length; i++) {
        self._passiveT[i] = -1;
        self._readyK[i] = 0;
      }
    });
  }

  // 편성이 바뀐 뒤 호출 (빈 슬롯은 null): 백뷰 미리 요청, 버프 동료 슬롯 다시 계산
  SkillFx.prototype.refresh = function () {
    this._buffSlot = -1;
    this._defSlot = -1;
    this._vulnSlot = -1;
    for (var p = 0; p < this.partners.length; p++) {
      var pd = this.partners[p];
      if (!pd) continue;
      if (this.sprites) this.sprites.preloadPartnerBack(pd.id);
      if (this.sprites && pd.wings) this.sprites.preloadPartnerWings(pd.id, !!pd.wings.front);
      if (pd.active.type === 'slashBuff') this._buffSlot = p;
      if (pd.active.defPct) this._defSlot = p;
      if (pd.active.vulnPct) this._vulnSlot = p;
    }
  };

  function clamp01(v) {
    return v < 0 ? 0 : (v > 1 ? 1 : v);
  }

  // 중단 필드 동료 백뷰 + 몬스터 위 스킬 연출 (FieldRenderer.renderHero 다음 = 주인공 위, FieldRenderer.renderFront 이전에 그린다)
  // 동료 백뷰의 다리는 컨트롤 존에서 흐려진다 (LegFade. 주인공까지 그린 뒤 여기서 한 번에 덮는다).
  SkillFx.prototype.renderField = function (ctx, realDt) {
    this._time += realDt;
    var v = this.view;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, v.width, this.legFade ? this.legFade.bottom : this.topH + this.midH);
    ctx.clip();
    for (var s = 0; s < this.partners.length; s++) {
      if (this.partners[s]) this._drawPartnerBack(ctx, s, v.partnerBackX[s]);
    }
    ctx.restore();
    if (this.legFade) this.legFade.end(ctx);
    if (this._slashT >= 0) {
      this._slashT += realDt;
      if (this._slashT >= SLASH_SEC) this._slashT = -1;
      else this._drawSlash(ctx, this._slashT / SLASH_SEC);
    }
    if (this._critWait > 0) {
      this._critWait -= realDt;
      if (this._critWait <= 0) {
        this._critWait = 0;
        this._critT = 0;
      }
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

  // 버프 아이콘 + 완충 표시 + 패시브 서브 컷인 + 액티브 컷인 (모든 UI 위에 그린다)
  SkillFx.prototype.renderOverlay = function (ctx, realDt) {
    var v = this.view;
    var buffs = 0; // 걸린 버프를 왼쪽부터 채운다
    if (this.combat.slashBuffTimer > 0 && this._buffSlot >= 0) {
      this._drawBuffIcon(ctx, this._icons.sword, this.partners[this._buffSlot].color, this.combat.slashBuffTimer, this.partners[this._buffSlot].active.sec, v.buffX + v.buffGap * buffs++, v.buffY);
    }
    if (this.combat.defBuffTimer > 0 && this._defSlot >= 0) {
      this._drawBuffIcon(ctx, this._icons.shield, '#7FB4FF', this.combat.defBuffTimer, this.partners[this._defSlot].active.defSec, v.buffX + v.buffGap * buffs, v.buffY);
    }
    // 적에게 걸린 디버프는 몬스터 체력 막대 왼쪽에 둔다
    if (this.combat.vulnTimer > 0 && this._vulnSlot >= 0 && this.combat.hp > 0) {
      this._drawBuffIcon(ctx, this._icons.broken, this.partners[this._vulnSlot].color, this.combat.vulnTimer, this.partners[this._vulnSlot].active.vulnSec, v.debuffX, v.debuffY);
    }
    for (var r = 0; r < this.partners.length; r++) this._drawReady(ctx, r, realDt);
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
    var c = this.cfg.cutin;
    var w = v.width;
    var h = c.bandH;
    var dir = slot === 0 ? 1 : -1; // 화면 안쪽 방향
    var ip = clamp01(p / 0.2);
    var ease = 1 - (1 - ip) * (1 - ip);
    var by = c.y;

    ctx.save();
    ctx.translate(-(1 - ease) * w * dir, by);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.clip();
    ctx.globalAlpha = 0.94 * fade;
    ctx.fillStyle = '#0B0B1A';
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 0.22 * fade;
    ctx.fillStyle = pd.color;
    ctx.fillRect(0, 0, w, h);

    // 일러스트: 띠 전체에 흐리게 깔고 얼굴을 동료 쪽에 둔다
    var img = this.sprites ? this.sprites.partner(pd.id) : null;
    if (img) {
      var iw = h * c.faceSize / pd.face.size;
      var ih = iw * img.naturalHeight / img.naturalWidth;
      ctx.save();
      ctx.globalAlpha = c.artAlpha * fade;
      ctx.translate((slot === 0 ? w * c.faceX : w * (1 - c.faceX)) + dir * c.artDrift * p, h * c.faceY);
      if (pd.face.look !== dir) ctx.scale(-1, 1); // 화면 안쪽을 바라보게 좌우를 뒤집는다
      ctx.drawImage(img, -iw * pd.face.x, -ih * pd.face.y, iw, ih);
      ctx.restore();
    }

    // 띠를 가로지르는 빛줄기
    ctx.fillStyle = pd.color;
    for (var i = 0; i < STREAKS; i++) {
      var len = 90 + (i * 53) % 130;
      var span = w + len;
      var sx = (i * 197 + p * span * (1.2 + (i % 4) * 0.4)) % span;
      ctx.globalAlpha = (0.2 + (i % 3) * 0.12) * fade;
      ctx.fillRect(dir > 0 ? sx - len : w - sx, (i * 71) % h, len, 1 + i % 3);
    }
    ctx.restore();

    // 상하 상징색 테두리
    ctx.globalAlpha = fade;
    ctx.fillStyle = pd.color;
    ctx.shadowColor = pd.color;
    ctx.shadowBlur = 14;
    ctx.fillRect(0, -2, w, 4);
    ctx.fillRect(0, h - 2, w, 4);
    ctx.shadowBlur = 0;
    ctx.restore();

    // 스킬 이름: 크게 나타나 띠 가운데로 내려꽂힌 뒤 아주 천천히 커진다
    var tp = clamp01(p * this.cfg.cutinSec / c.textInSec);
    var scale = tp < 1 ? c.textFrom + (1 - c.textFrom) * tp * tp : 1 + 0.05 * p;
    var text = this.sprites ? this.sprites.skillText(pd.id) : null;
    ctx.save();
    ctx.globalAlpha = tp * fade;
    ctx.translate(w / 2, by + h * c.textY);
    ctx.scale(scale, scale);
    if (text) {
      var th = c.textW * text.naturalHeight / text.naturalWidth;
      ctx.drawImage(text, -c.textW / 2, -th / 2, c.textW, th);
    } else {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 52px GameFont, sans-serif';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(pd.active.label, 0, 0);
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  };

  // 완충 표시: 화면 구석을 채우는 삼각형 얼굴이 밀려 들어오며 번쩍이고, 스킬을 쓸 때까지 남는다
  SkillFx.prototype._drawReady = function (ctx, slot, realDt) {
    var pd = this.partners[slot];
    var c = this.cfg.ready;
    var on = pd && this.combat.energy[slot] >= this.combat.energyCap[slot];
    var k = this._readyK[slot];
    if (on) {
      if (k === 0) this._readyT[slot] = 0;
      this._readyT[slot] += realDt;
      k = Math.min(1, k + realDt / c.inSec);
    } else {
      k = pd ? Math.max(0, k - realDt / c.outSec) : 0;
    }
    this._readyK[slot] = k;
    if (k <= 0) return;

    var s = c.size;
    var dir = slot === 0 ? 1 : -1; // 화면 안쪽 방향
    var edge = slot === 0 ? 0 : this.view.width;
    var off = (1 - k) * (1 - k) * s;
    var flash = clamp01(1 - this._readyT[slot] / c.flashSec);
    var pulse = 0.5 + 0.5 * Math.sin(this._time * 4 + slot);
    var alpha = c.restAlpha + (1 - c.restAlpha) * flash;

    ctx.save();
    ctx.translate(edge - dir * off, c.y - off * 0.3);
    ctx.globalAlpha = alpha;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(dir * s, 0);
    ctx.lineTo(0, s);
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = 'rgb(11,11,26)';
    ctx.fillRect(dir > 0 ? 0 : -s, 0, s, s);
    ctx.globalAlpha = alpha * 0.45;
    ctx.fillStyle = pd.color;
    ctx.fillRect(dir > 0 ? 0 : -s, 0, s, s);
    ctx.globalAlpha = alpha;
    var img = this.sprites ? this.sprites.partner(pd.id) : null;
    if (img) {
      var iw = s * c.faceSize / pd.face.size;
      var ih = iw * img.naturalHeight / img.naturalWidth;
      ctx.save();
      ctx.translate(dir * s * c.faceX, s * c.faceY);
      if (pd.face.look !== dir) ctx.scale(-1, 1); // 화면 안쪽을 바라보게 좌우를 뒤집는다
      ctx.drawImage(img, -iw * pd.face.x, -ih * pd.face.y, iw, ih);
      ctx.restore();
    }
    if (flash > 0) {
      ctx.globalAlpha = flash * 0.85;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(dir > 0 ? 0 : -s, 0, s, s);
    }
    ctx.restore();

    // 빗변 테두리: 상징색 빛 위에 가는 금색 선
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = pd.color;
    ctx.shadowColor = pd.color;
    ctx.shadowBlur = 8 + 8 * pulse + 16 * flash;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(dir * s, 0);
    ctx.lineTo(0, s);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#E8CF8A';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(dir * s, 0);
    ctx.lineTo(0, s);
    ctx.stroke();

    // 빗변을 따라 기울인 ON!
    var ps = 1 + 0.05 * pulse + 0.5 * flash * flash;
    ctx.translate(dir * s * c.textX, s * c.textY);
    ctx.rotate(-dir * Math.PI / 4);
    ctx.scale(ps, ps);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'italic bold 25px GameFont, sans-serif';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#FFFFFF';
    ctx.strokeText('ON!', 0, 0);
    ctx.fillStyle = pd.color;
    ctx.fillText('ON!', 0, 0);
    ctx.restore();
  };

  // 패시브 서브 컷인: 동료 쪽 가장자리에서 미끄러져 들어오는 작은 띠 (얼굴 원 + 이름 + 패시브 이름), 끝에 흐려진다
  SkillFx.prototype._drawPassive = function (ctx, slot, p) {
    var pd = this.partners[slot];
    var w = this.view.width;
    if (this._readyK[slot] > 0) this._passiveSlim[slot] = true; // 떠 있는 동안에는 다시 넓어지지 않는다
    var slim = this._passiveSlim[slot];
    var pw = slim ? PASSIVE_SLIM_W : PASSIVE_W;
    var left = slot === 0;
    var inP = clamp01(p / 0.12);
    var ease = 1 - (1 - inP) * (1 - inP);
    var alpha = p > 0.75 ? (1 - p) / 0.25 : 1;
    var slide = (1 - ease) * (pw + PASSIVE_MARGIN);
    var x = left ? PASSIVE_MARGIN - slide : w - PASSIVE_MARGIN - pw + slide;
    // 완충 표시가 떠 있으면 그 아래로 내려간다
    var y = this.passiveY + (this.cfg.ready.y + this.cfg.ready.size + 8 - this.passiveY) * this._readyK[slot];

    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(11,11,26,0.88)';
    ctx.fillRect(x, y, pw, PASSIVE_H);
    ctx.fillStyle = pd.color;
    ctx.shadowColor = pd.color;
    ctx.shadowBlur = 12;
    // 동료 쪽 가장자리 상징색 띠
    ctx.fillRect(left ? x : x + pw - 4, y, 4, PASSIVE_H);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = pd.color;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, y, pw, PASSIVE_H);

    // 얼굴 원 (컷인 일러스트 얼굴 크롭)
    var fx = left ? x + 10 + FACE_R : x + pw - 10 - FACE_R;
    var fy = y + PASSIVE_H / 2;
    if (!slim) {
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
    }

    // 이름 (상징색) + 패시브 이름
    var tx = left ? fx + FACE_R + 10 : fx - FACE_R - 10;
    if (slim) tx = left ? x + 14 : x + pw - 14;
    ctx.textAlign = left ? 'left' : 'right';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 12px GameFont, sans-serif';
    ctx.fillStyle = pd.color;
    ctx.fillText(pd.name, tx, y + 14);
    ctx.font = 'bold 16px GameFont, sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(pd.passive.label, tx, y + 32);
    ctx.globalAlpha = 1;
  };

  SkillFx.prototype._drawPartnerBack = function (ctx, slot, cx) {
    var pd = this.partners[slot];
    var combat = this.combat;
    var t = this._time;
    var hh = POF.PartnerPose.height(this.view, pd, slot);
    var parts = this.wingFlap && pd.wings && this.sprites ? this.sprites.partnerWings(pd.id) : null;
    var bob = parts ? this.wingFlap.bob(t, hh, pd.wings) : Math.sin(t * 2 + slot * 1.7) * 3; // 날갯짓하는 동료는 날개와 박자를 맞춘다
    var cy = POF.PartnerPose.centerY(this.view, pd, slot) + bob;
    var away = this.field !== null && this.field.isAway(slot); // 돌진 중에는 완충 표시도 잠시 숨긴다
    var full = !away && combat.energy[slot] >= combat.energyCap[slot];
    var facing = this.view.partnerBackFacing[slot];
    var img = this.sprites ? this.sprites.partnerBack(pd.id, facing) : null;
    var hw = img ? hh * img.naturalWidth / img.naturalHeight : hh * 0.6;
    if (img && parts) img = this.wingFlap.compose(slot, parts, pd.wings, t, hh * ctx.canvas.height / this.view.height, facing === 'left');

    // 완충 오오라: 일러스트 테두리에서 열기가 피어오른다 / 스킬 적용 직후 섬광
    var flash = this._applyT >= 0 && this._applySlot === slot ? 1 - this._applyT / 0.4 : 0;
    if ((full || flash > 0) && img) {
      this._drawHeatAura(ctx, slot, img, cx, cy, hw, hh, full ? 1 : 0, flash);
    }

    ctx.globalAlpha = this.field !== null ? this.field.homeAlpha(slot) : 1;
    if (img) {
      ctx.drawImage(img, cx - hw / 2, cy - hh / 2, hw, hh);
    } else if (!this.sprites || !this.sprites.loading()) {
      // [Fallback] 상징색 원 (불러오는 중에는 그리지 않는다)
      ctx.fillStyle = pd.color;
      ctx.beginPath();
      ctx.arc(cx, cy, 22, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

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

  // 슬롯 동료 백뷰의 상징색 실루엣 (원본 해상도의 1/2, 이미지가 바뀔 때만 다시 만든다)
  SkillFx.prototype._getSilhouette = function (slot, img) {
    if (this._silImg[slot] === img && this._silhouette[slot]) return this._silhouette[slot];
    if (typeof document === 'undefined') return null;
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.naturalWidth / 2));
    c.height = Math.max(1, Math.round(img.naturalHeight / 2));
    var g = c.getContext('2d');
    g.drawImage(img, 0, 0, c.width, c.height);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = this.partners[slot].color;
    g.fillRect(0, 0, c.width, c.height);
    this._silhouette[slot] = c;
    this._silImg[slot] = img;
    return c;
  };

  // 열기 오오라: 캐릭터 뒤에 상징색 실루엣을 겹쳐 그린다.
  // 1) 바깥 빛 번짐(맥동) 2) 위로 밀리며 흔들리고 흐려지는 실루엣 여러 겹 → 외곽선에서 열기가 피어오르는 느낌.
  // full: 완충 오오라 세기(0/1), flash: 스킬 적용 직후 섬광(1→0)
  SkillFx.prototype._drawHeatAura = function (ctx, slot, img, cx, cy, hw, hh, full, flash) {
    // 날갯짓하는 동료는 지금 날개 모양으로 매번 만든다
    var sil = img.naturalWidth ? this._getSilhouette(slot, img) : this.wingFlap.silhouette(slot, this.partners[slot].color);
    if (!sil) return;
    var t = this._time;
    var color = this.partners[slot].color;
    var y0 = cy - hh / 2;
    var prevOp = ctx.globalCompositeOperation;
    ctx.globalCompositeOperation = 'lighter';

    // 바깥 빛 번짐 (살짝 키운 실루엣 + 그림자 번짐)
    var glow = 0.5 + 0.5 * Math.sin(t * 4 + slot);
    var sw = hw * 1.05;
    var sh = hh * 1.03;
    ctx.globalAlpha = full * (0.35 + 0.2 * glow) + 0.7 * flash;
    ctx.shadowColor = color;
    ctx.shadowBlur = 22 + 10 * glow;
    ctx.drawImage(sil, cx - sw / 2, y0 + hh - sh, sw, sh);
    ctx.shadowBlur = 0;

    // 피어오르는 열기: 아래를 기준으로 위로 늘어나며 올라가고, 좌우로 일렁이며 흐려진다
    if (full > 0) {
      for (var i = 0; i < HEAT_LAYERS; i++) {
        var k = (t * HEAT_SPEED + i / HEAT_LAYERS + slot * 0.37) % 1;
        var wob = Math.sin(t * 6 + i * 1.9 + slot) * hw * 0.015;
        var lw = hw * (1.02 + 0.04 * k);
        var lh = hh * (1 + 0.05 * k);
        ctx.globalAlpha = 0.32 * (1 - k) * (k < 0.15 ? k / 0.15 : 1);
        ctx.drawImage(sil, cx - lw / 2 + wob, y0 + hh - lh - k * hh * HEAT_RISE, lw, lh);
      }
    }
    ctx.globalCompositeOperation = prevOp;
    ctx.globalAlpha = 1;
  };

  // 버프 아이콘: 체력 막대 왼쪽 위 원형 (칼·방패 그림 + 남은 시간 테두리, 종료 1초 전부터 점멸)
  // 번갈아 공격하고 체력도 함께 쓰므로 주인공이 아니라 팀 공용 자리인 체력 막대에 붙인다 (2027-01-01 사용자 결정)
  // order: 왼쪽부터 몇 번째 (0부터)
  SkillFx.prototype._drawBuffIcon = function (ctx, icon, color, left, total, x, y) {
    var t = this._time;
    if (left < 1 && ((t * 10) | 0) % 2 === 0) return;
    var ratio = clamp01(left / total);
    var born = clamp01((total - left) / 0.25);
    var r = BUFF_ICON_R * (1 + 0.6 * (1 - born)); // 걸리는 순간 크게 나타났다 줄어든다

    ctx.fillStyle = 'rgba(11,11,26,0.9)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    if (icon) ctx.drawImage(icon, x - r, y - r, r * 2, r * 2);

    // 남은 시간 테두리 (12시부터 시계 방향으로 줄어든다)
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(x, y, r + 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.strokeStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(x, y, r + 2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
    ctx.stroke();
    ctx.shadowBlur = 0;
  };

  // 카스미 일섬: 몬스터 중심 높이에서 굵은 선 하나가 화면을 왼쪽→오른쪽으로 가로지른 뒤,
  // 몬스터 필드가 그 선을 따라 종이처럼 위아래로 갈라졌다가(찢어진 가장자리 + 틈 사이 상징색 빛) 다시 붙는다.
  // 갈라짐은 이미 그린 화면(캔버스)을 위·아래 두 조각으로 복사해 밀어내는 방식이다.
  SkillFx.prototype._drawSlash = function (ctx, p) {
    var v = this.view;
    var w = v.width;
    var cy = this.mirror.y[5];
    var color = this.partners[this._slashSlot].color;

    // 1) 갈라짐: 벌어짐 정도 0~1
    var open = 0;
    if (p >= TEAR_OPEN && p < TEAR_FULL) open = (p - TEAR_OPEN) / (TEAR_FULL - TEAR_OPEN);
    else if (p >= TEAR_FULL && p < TEAR_CLOSE) open = 1;
    else if (p >= TEAR_CLOSE) open = 1 - clamp01((p - TEAR_CLOSE) / (1 - TEAR_CLOSE));
    open = open * (2 - open); // ease-out
    var half = TEAR_GAP * 0.5 * open;
    if (half > 0.5) {
      var top = v.fieldTop;
      var bot = v.fieldBottom;
      var src = ctx.canvas;
      var k = src.width / w; // 논리 좌표 → 캔버스 픽셀
      ctx.drawImage(src, 0, cy * k, w * k, (bot - cy) * k, 0, cy + half, w, bot - cy);
      ctx.drawImage(src, 0, top * k, w * k, (cy - top) * k, 0, top - half, w, cy - top);
      this._drawTearGap(ctx, cy, half, color, open);
    }

    // 2) 일섬 선: 왼쪽에서 오른쪽으로 가로지르고, 이후 빛이 남았다가 흐려진다
    var sweep = clamp01(p / SLASH_SWEEP);
    var ex = w * sweep * (2 - sweep);
    var lineAlpha = p < SLASH_SWEEP ? 1 : 1 - clamp01((p - SLASH_SWEEP) / 0.35);
    if (lineAlpha > 0) {
      ctx.lineCap = 'round';
      ctx.globalAlpha = lineAlpha;
      ctx.strokeStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 26;
      ctx.lineWidth = 16 * lineAlpha + 2;
      ctx.beginPath();
      ctx.moveTo(-10, cy);
      ctx.lineTo(ex, cy);
      ctx.stroke();
      ctx.strokeStyle = '#FFFFFF';
      ctx.shadowBlur = 12;
      ctx.lineWidth = 6 * lineAlpha + 1;
      ctx.beginPath();
      ctx.moveTo(-10, cy);
      ctx.lineTo(ex, cy);
      ctx.stroke();
      // 선두 섬광
      if (p < SLASH_SWEEP) {
        ctx.fillStyle = '#FFFFFF';
        ctx.shadowColor = color;
        ctx.shadowBlur = 30;
        ctx.beginPath();
        ctx.arc(ex, cy, 9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.shadowBlur = 0;
      ctx.lineCap = 'butt';
    }

    // 3) 베는 순간 상징색 섬광
    ctx.globalAlpha = 0.28 * (1 - clamp01(p / 0.4));
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, w, this.topH);
    ctx.globalAlpha = 1;
  };

  // 갈라진 틈: 어두운 틈 + 틈 사이로 새어 나오는 상징색 빛 + 위·아래 찢어진 종이 단면(두께 있는 흰 가장자리)
  SkillFx.prototype._drawTearGap = function (ctx, cy, half, color, open) {
    var w = this.view.width;
    var step = w / TEAR_JAGS;
    var jag = 1.5 + 1.5 * open;
    var yTop = cy - half;
    var yBot = cy + half;
    var j;
    // 틈 (찢어진 가장자리 모양으로 채움)
    ctx.fillStyle = '#05050F';
    ctx.beginPath();
    ctx.moveTo(0, yTop + this._jagTop[0] * jag);
    for (j = 1; j <= TEAR_JAGS; j++) ctx.lineTo(j * step, yTop + this._jagTop[j] * jag);
    for (j = TEAR_JAGS; j >= 0; j--) ctx.lineTo(j * step, yBot + this._jagBot[j] * jag);
    ctx.closePath();
    ctx.fill();
    // 틈 사이로 새어 나오는 빛 (가운데가 가장 밝다)
    ctx.globalAlpha = 0.55 * open;
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 24;
    ctx.fillRect(0, cy - half * 0.5, w, half);
    ctx.globalAlpha = 0.9 * open;
    ctx.fillStyle = '#FFFFFF';
    ctx.shadowBlur = 10;
    ctx.fillRect(0, cy - 1, w, 2);
    ctx.shadowBlur = 0;
    // 찢어진 종이 단면: 가장자리에서 틈 쪽으로 TEAR_EDGE 두께의 흰 띠 (단면 두께가 들쭉날쭉하게 섬유 느낌)
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = '#F2ECFA';
    ctx.beginPath();
    ctx.moveTo(0, yTop + this._jagTop[0] * jag);
    for (j = 1; j <= TEAR_JAGS; j++) ctx.lineTo(j * step, yTop + this._jagTop[j] * jag);
    for (j = TEAR_JAGS; j >= 0; j--) ctx.lineTo(j * step, yTop + this._jagTop[j] * jag + TEAR_EDGE * (1 + 0.5 * this._jagBot[j]));
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, yBot + this._jagBot[0] * jag);
    for (j = 1; j <= TEAR_JAGS; j++) ctx.lineTo(j * step, yBot + this._jagBot[j] * jag);
    for (j = TEAR_JAGS; j >= 0; j--) ctx.lineTo(j * step, yBot + this._jagBot[j] * jag - TEAR_EDGE * (1 + 0.5 * this._jagTop[j]));
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  };

  // 치명타: 돌진이 노드에 닿는 순간 금빛 광선·붉은 충격파·X자 참격이 터지고 CRITICAL! 글자가 떠오른다
  SkillFx.prototype._drawCrit = function (ctx, p) {
    var g = this.mirror;
    var node = this._critNode >= 1 && this._critNode <= 9 ? this._critNode : 5;
    var cx = g.x[node];
    var cy = g.y[node];
    if (p < CRIT_BURST) this._drawCritBurst(ctx, cx, cy, Math.abs(g.x[2] - g.x[1]), p / CRIT_BURST);
    var x = cx;
    var y = cy - 20 - p * 40;
    var scale = p < 0.15 ? 0.6 + p / 0.15 * 0.6 : 1.2 - (p - 0.15) * 0.25;
    ctx.globalAlpha = p < 0.7 ? 1 : 1 - (p - 0.7) / 0.3;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 26px GameFont, sans-serif';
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

  // 치명타 폭발 (b: 0 ~ 1 진행률, cell: 노드 간격)
  SkillFx.prototype._drawCritBurst = function (ctx, cx, cy, cell, b) {
    var ease = 1 - (1 - b) * (1 - b);
    var fade = 1 - b;
    var i;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // 중심 섬광
    ctx.globalAlpha = fade * fade * 0.9;
    ctx.fillStyle = '#FFF2B0';
    ctx.beginPath();
    ctx.arc(cx, cy, cell * (0.25 + 0.35 * ease), 0, Math.PI * 2);
    ctx.fill();

    // 금빛 광선 (끝이 뾰족한 삼각형, 천천히 회전)
    var len = cell * (0.5 + 1.2 * ease);
    var half = Math.PI / CRIT_RAYS * 0.45;
    var rot = b * 0.35;
    ctx.globalAlpha = fade;
    ctx.fillStyle = '#FFC83D';
    ctx.beginPath();
    for (i = 0; i < CRIT_RAYS; i++) {
      var a = rot + i * Math.PI * 2 / CRIT_RAYS;
      var l = i % 2 === 0 ? len : len * 0.65;
      ctx.moveTo(cx + Math.cos(a - half) * cell * 0.15, cy + Math.sin(a - half) * cell * 0.15);
      ctx.lineTo(cx + Math.cos(a) * l, cy + Math.sin(a) * l);
      ctx.lineTo(cx + Math.cos(a + half) * cell * 0.15, cy + Math.sin(a + half) * cell * 0.15);
    }
    ctx.fill();

    // 충격파 2겹
    ctx.strokeStyle = '#FF5A3A';
    ctx.lineWidth = 9 * fade + 1;
    ctx.beginPath();
    ctx.arc(cx, cy, cell * (0.3 + 1.3 * ease), 0, Math.PI * 2);
    ctx.stroke();
    if (b > 0.2) {
      var b2 = (b - 0.2) / 0.8;
      ctx.globalAlpha = 1 - b2;
      ctx.strokeStyle = '#FFE600';
      ctx.lineWidth = 5 * (1 - b2) + 1;
      ctx.beginPath();
      ctx.arc(cx, cy, cell * (0.2 + 1.0 * (1 - (1 - b2) * (1 - b2))), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // X자 참격 (처음 25% 동안 그어지고 이후 사라진다)
    var draw = b < 0.25 ? b / 0.25 : 1;
    var sl = cell * 0.85 * draw;
    ctx.save();
    ctx.globalAlpha = b < 0.25 ? 1 : 1 - (b - 0.25) / 0.75;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#FFFFFF';
    ctx.shadowColor = '#FF5A3A';
    ctx.shadowBlur = 16;
    ctx.lineWidth = 8 * fade + 2;
    ctx.beginPath();
    ctx.moveTo(cx - cell * 0.85, cy - cell * 0.6);
    ctx.lineTo(cx - cell * 0.85 + sl * 2, cy - cell * 0.6 + sl * 2 * 0.6 / 0.85);
    ctx.moveTo(cx + cell * 0.85, cy - cell * 0.6);
    ctx.lineTo(cx + cell * 0.85 - sl * 2, cy - cell * 0.6 + sl * 2 * 0.6 / 0.85);
    ctx.stroke();
    ctx.restore();
  };

  POF.SkillFx = SkillFx;
})(window.POF = window.POF || {});
