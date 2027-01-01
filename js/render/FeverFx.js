// 열정 게이지·피버 연출 (기획서 3.4, 4.5)
// - 열정 게이지: 중단 플레이어 필드 하단, 플레이어 HP 막대 바로 아래 금색 가로 막대 (가득 차면 맥동)
// - 피버 1부(진입 연출): 하단 컨트롤 존 어둡게, 주인공·편성 동료 얼굴 크롭 컷인 띠가 좌우 교차로 지나가고 금색 FEVER! 로고 바운스
// - 피버 2부(탭 난타): 컨트롤 존 중앙 TOUCH! 점멸 + 남은 시간 막대 + 탭 수, 탭마다 사수(주인공·동료 번갈아)에서 몬스터로 빛의 투사체
// - 피버 중 상단 몬스터 필드에 방사형 속도선 (전진 비행 3배속 체감, 배경 스크롤 배속은 BattleBackground)
// - 회복 보너스: 피버 종료 시 주인공 위 +HP 상승 텍스트
// - 피버 중 화면 테두리 금색 맥동 + 가장자리 광채, 상단 몬스터 필드에 FEVER 배지·남은 시간 (2026-12-13 실기기 피드백: 상단에서 피버 상태가 안 보임)
// - 열정 게이지는 피버가 진행되는 동안 줄어들고, 끝나면 0부터 다시 찬다
// - 피버 3부(종료 연출): 컨트롤 존 가림막이 걷히며 "피버 종료"와 탭 수를 보여 준다. 그동안의 연타는 버려진다
// 전투 모델(StageCombat)은 읽기 전용으로만 참조한다. 투사체는 고정 크기 풀을 쓴다.
(function (POF) {
  'use strict';

  var E = POF.Events;
  var BOLT_MAX = 24;
  var IMPACT_SEC = 0.22;    // 투사체 도착 후 폭발 표시 시간
  var BAND_STREAKS = 8;     // 진입 컷인 띠를 가로지르는 빛줄기 수
  var SPEED_LINES = 18;
  var HEAL_SEC = 1.2;
  var MAX_TAP_TEXT = 100;
  var GOLD = '#FFD86B';
  var FRAME_GLOW = 46;      // 피버 테두리 안쪽 광채 두께

  // view: Balance.view, feverCfg: Balance.fever, mirrorGrid: 몬스터 필드 미러 그리드 (FieldRenderer가 매 프레임 갱신)
  function FeverFx(view, combat, bus, sprites, partners, feverCfg, mirrorGrid, hitFxCfg) {
    this.view = view;
    this.combat = combat;
    this.sprites = sprites;
    this.partners = partners;
    this.cfg = feverCfg;
    this.mirror = mirrorGrid;
    this.topH = view.height * view.topRatio;
    this.midH = view.height * view.midRatio;
    this.botTop = this.topH + this.midH;
    this.heroName = ''; // 컷인에 쓰는 주인공 이름 (계정 이름, main.js가 전투 시작 때 넣는다)
    this._time = 0;
    this._shownPassion = 0;
    this._healT = -1;
    this._healText = '';
    this._boltCount = 0;    // 누적 발사 수 (착탄 위치 분산용)

    this._bx0 = new Float32Array(BOLT_MAX);
    this._by0 = new Float32Array(BOLT_MAX);
    this._bx1 = new Float32Array(BOLT_MAX);
    this._by1 = new Float32Array(BOLT_MAX);
    this._bt = new Float32Array(BOLT_MAX);
    this._bDmg = new Float32Array(BOLT_MAX);
    this._numbers = new POF.HitFx(hitFxCfg); // 맞은 자리의 피해 숫자 (Balance.feverHitFx)
    this._bShooter = new Int8Array(BOLT_MAX);
    this._bAlive = new Uint8Array(BOLT_MAX);

    // 피버 테두리 광채 그라디언트 (화면 크기가 고정이므로 한 번만 만든다)
    var w = view.width;
    var h = view.height;
    this._glowTop = this._makeGlow(0, 0, 0, FRAME_GLOW);
    this._glowBottom = this._makeGlow(0, h, 0, h - FRAME_GLOW);
    this._glowLeft = this._makeGlow(0, 0, FRAME_GLOW, 0);
    this._glowRight = this._makeGlow(w, 0, w - FRAME_GLOW, 0);

    this._tapTexts = [];
    for (var i = 0; i < MAX_TAP_TEXT; i++) this._tapTexts.push(i + ' HIT');
    this._secTexts = []; // 남은 시간 0.1초 단위
    var maxSec = this.cfg.tapSec + 2; // 셰헤라자드 연장분까지
    for (i = 0; i <= Math.ceil(maxSec * 10); i++) this._secTexts.push((i / 10).toFixed(1) + '초');

    var self = this;
    bus.on(E.FEVER_BOLT, function (shooter, dmg) {
      self._spawnBolt(shooter, dmg);
    });
    bus.on(E.FEVER_END, function (healed) {
      if (healed > 0) {
        self._healT = 0;
        self._healText = '+' + Math.round(healed) + ' HP';
      }
    });
    bus.on(E.STAGE_STARTED, function () {
      self._healT = -1;
      self._shownPassion = 0;
      self._numbers.reset();
      for (var k = 0; k < BOLT_MAX; k++) self._bAlive[k] = 0;
    });
  }

  // 가장자리(x0,y0)에서 안쪽(x1,y1)으로 사라지는 금색 광채
  FeverFx.prototype._makeGlow = function (x0, y0, x1, y1) {
    var c = document.createElement('canvas').getContext('2d');
    var g = c.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, 'rgba(255,200,60,0.85)');
    g.addColorStop(1, 'rgba(255,200,60,0)');
    return g;
  };

  function clamp01(v) {
    return v < 0 ? 0 : (v > 1 ? 1 : v);
  }

  // 사수 위치: -1 주인공, 0/1 동료 백뷰 (Balance.view 캐릭터 배치)
  FeverFx.prototype._shooterX = function (shooter) {
    var v = this.view;
    if (shooter < 0) return v.heroX;
    return v.partnerBackX[shooter];
  };

  FeverFx.prototype._shooterY = function (shooter) {
    var v = this.view;
    return v.charTop + (shooter < 0 ? v.heroHeight : v.partnerBackHeight) * 0.3;
  };

  FeverFx.prototype._shooterColor = function (shooter) {
    return shooter < 0 ? this.cfg.heroColor : this.partners[shooter].color;
  };

  FeverFx.prototype._spawnBolt = function (shooter, dmg) {
    var slot = -1;
    for (var i = 0; i < BOLT_MAX; i++) {
      if (!this._bAlive[i]) {
        slot = i;
        break;
      }
    }
    if (slot < 0) return; // 풀이 가득 차면 연출만 생략
    var g = this.mirror;
    var n = this._boltCount++;
    // 착탄 위치를 몬스터 중앙 주변으로 흩뜨린다 (3x3 노드 순환)
    var spread = g.spacing * 0.35;
    this._bx0[slot] = this._shooterX(shooter);
    this._by0[slot] = this._shooterY(shooter);
    this._bx1[slot] = g.x[5] + ((n % 3) - 1) * spread;
    this._by1[slot] = g.y[5] + (((n / 3) | 0) % 3 - 1) * spread;
    this._bt[slot] = 0;
    this._bDmg[slot] = dmg;
    this._bShooter[slot] = shooter;
    this._bAlive[slot] = 1;
  };

  // 열정 게이지 + 속도선 + 투사체 + 회복 텍스트 (FieldRenderer·SkillFx 다음, 그리드 이전에 그린다)
  FeverFx.prototype.renderField = function (ctx, realDt) {
    this._time += realDt;
    if (this.combat.isFeverActive()) this._drawSpeedLines(ctx);
    this._drawPassion(ctx, realDt);
    this._drawBolts(ctx, realDt);
    this._numbers.update(realDt);
    this._numbers.drawNumbers(ctx);
    if (this._healT >= 0) {
      this._healT += realDt;
      if (this._healT >= HEAL_SEC) this._healT = -1;
      else this._drawHeal(ctx, this._healT / HEAL_SEC);
    }
  };

  // 피버 진입 컷인·FEVER! 로고·TOUCH! (모든 UI 위에 그린다)
  FeverFx.prototype.renderOverlay = function (ctx) {
    var combat = this.combat;
    if (!combat.isFever()) return;
    var v = this.view;
    var fc = this.cfg;
    if (combat.feverPhase === 3) {
      this._drawOutro(ctx, clamp01(combat.feverTimer / fc.outroSec));
      return;
    }
    var intro = combat.feverPhase === 1;
    var p = intro ? clamp01(combat.feverTimer / fc.introSec) : 1;

    // 하단 그리드 페이드아웃 (컨트롤 존 가림막)
    ctx.globalAlpha = 0.72 * (intro ? clamp01(p / 0.4) : 1);
    ctx.fillStyle = '#05050F';
    ctx.fillRect(0, this.botTop, v.width, v.height - this.botTop);
    ctx.globalAlpha = 1;

    this._drawFrame(ctx, intro ? clamp01(p / 0.3) : 1);
    if (intro) {
      this._drawCutins(ctx, p);
      this._drawLogo(ctx, p);
    } else {
      var tp = clamp01(combat.feverTimer / combat.feverTapSec());
      if (combat.isFeverPaused()) {
        this._drawPaused(ctx, tp);
        return;
      }
      this._drawBadge(ctx, tp);
      this._drawTouch(ctx, tp);
    }
  };

  // 종료 연출 (p: 진행률 0~1): 테두리와 가림막이 걷히며 그리드가 다시 드러난다
  FeverFx.prototype._drawOutro = function (ctx, p) {
    var v = this.view;
    var fade = 1 - p;
    ctx.globalAlpha = 0.72 * fade;
    ctx.fillStyle = '#05050F';
    ctx.fillRect(0, this.botTop, v.width, v.height - this.botTop);
    ctx.globalAlpha = 1;
    this._drawFrame(ctx, fade);

    var cx = v.width / 2;
    var cy = this.botTop + (v.height - this.botTop) * 0.42;
    var k = clamp01(p / 0.2);
    var scale = 1.4 - 0.4 * k * (2 - k);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.globalAlpha = p < 0.75 ? k : (1 - p) / 0.25;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#1A1430';
    ctx.font = 'bold 54px GameFont, sans-serif';
    ctx.strokeText('피버 종료', 0, 0);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('피버 종료', 0, 0);
    ctx.font = 'bold 28px GameFont, sans-serif';
    var text = this._tapTexts[this.combat.feverTaps < MAX_TAP_TEXT ? this.combat.feverTaps : MAX_TAP_TEXT - 1];
    ctx.strokeText(text, 0, 54);
    ctx.fillStyle = GOLD;
    ctx.fillText(text, 0, 54);
    ctx.restore();
    ctx.globalAlpha = 1;
  };

  // 피버 중 화면 테두리: 금색 맥동 테두리 + 가장자리 안쪽 광채 (fade: 진입 페이드 0~1)
  FeverFx.prototype._drawFrame = function (ctx, fade) {
    var v = this.view;
    var w = v.width;
    var h = v.height;
    var pulse = 0.5 + 0.5 * Math.sin(this._time * 9);
    ctx.globalAlpha = fade * (0.55 + 0.45 * pulse);
    ctx.fillStyle = this._glowTop;
    ctx.fillRect(0, 0, w, FRAME_GLOW);
    ctx.fillStyle = this._glowBottom;
    ctx.fillRect(0, h - FRAME_GLOW, w, FRAME_GLOW);
    ctx.fillStyle = this._glowLeft;
    ctx.fillRect(0, 0, FRAME_GLOW, h);
    ctx.fillStyle = this._glowRight;
    ctx.fillRect(w - FRAME_GLOW, 0, FRAME_GLOW, h);
    ctx.globalAlpha = fade;
    ctx.strokeStyle = GOLD;
    ctx.shadowColor = '#FFB000';
    ctx.shadowBlur = 18 + 14 * pulse;
    ctx.lineWidth = 5 + 3 * pulse;
    ctx.strokeRect(3, 3, w - 6, h - 6);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  };

  // 탭 난타 중 상단 몬스터 필드 위쪽 FEVER 배지 + 남은 시간 막대 (p: 진행률 0~1)
  FeverFx.prototype._drawBadge = function (ctx, p) {
    var v = this.view;
    var cx = v.width / 2;
    var cy = v.fieldTop + 30;
    var pulse = 1 + 0.08 * Math.sin(this._time * 12);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(pulse, pulse);
    ctx.rotate(-0.04);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 44px GameFont, sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#7A3A00';
    ctx.strokeText('FEVER', 0, 0);
    ctx.fillStyle = GOLD;
    ctx.shadowColor = '#FFB000';
    ctx.shadowBlur = 20;
    ctx.fillText('FEVER', 0, 0);
    ctx.restore();
    var bw = 180;
    var bx = cx - bw / 2;
    var by = cy + 28;
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(bx - 2, by - 2, bw + 4, 10);
    ctx.fillStyle = GOLD;
    ctx.fillRect(bx, by, bw * (1 - p), 6);
  };

  FeverFx.prototype._drawPassion = function (ctx, realDt) {
    if (!this.combat.feverEnabled()) return; // 피버를 쓰지 않는 모드면 열정 게이지 숨김
    var v = this.view;
    var combat = this.combat;
    var ratio = combat.passionRatio();
    // 진입 연출 중 가득, 탭 난타 동안 남은 시간만큼 줄어들고 끝나면 빈 게이지
    if (combat.feverUsed) {
      if (combat.feverPhase === 1) ratio = 1;
      else if (combat.feverPhase === 2) ratio = 1 - clamp01(combat.feverTimer / combat.feverTapSec());
      else ratio = 0;
    }
    // 표시값은 부드럽게 따라간다 (줄어들 때는 즉시)
    if (ratio < this._shownPassion) this._shownPassion = ratio;
    else this._shownPassion += (ratio - this._shownPassion) * clamp01(realDt * 10);
    var barX = 70;
    var barW = v.width - 140;
    var y = this.botTop - 6;
    var full = ratio >= 1 && !combat.feverUsed;
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(barX, y, barW, 4);
    if (this._shownPassion > 0) {
      ctx.fillStyle = GOLD;
      if (full) {
        ctx.shadowColor = GOLD;
        ctx.shadowBlur = 8 + 6 * Math.sin(this._time * 8);
      }
      ctx.fillRect(barX, y, barW * this._shownPassion, 4);
      ctx.shadowBlur = 0;
    }
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 11px GameFont, sans-serif';
    ctx.fillStyle = GOLD;
    ctx.fillText('열정', barX - 6, y + 2);
  };

  // 전진 비행 체감용 방사형 속도선 (상단 몬스터 필드)
  FeverFx.prototype._drawSpeedLines = function (ctx) {
    var v = this.view;
    var cx = v.width / 2;
    var cy = this.topH * 0.5;
    var maxR = v.width * 0.75;
    var t = this._time;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, v.width, this.topH);
    ctx.clip();
    ctx.strokeStyle = '#FFF4C8';
    ctx.lineWidth = 2;
    for (var i = 0; i < SPEED_LINES; i++) {
      var a = i * 2.39996;
      var k = (t * 2.4 + i * 0.37) % 1;
      var r0 = 60 + k * maxR;
      var r1 = r0 + 30 + k * 60;
      ctx.globalAlpha = 0.35 * k;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.stroke();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  };

  FeverFx.prototype._drawBolts = function (ctx, realDt) {
    var boltSec = this.cfg.boltSec;
    ctx.lineCap = 'round';
    for (var i = 0; i < BOLT_MAX; i++) {
      if (!this._bAlive[i]) continue;
      var t = this._bt[i] + realDt;
      // 맞는 순간 숫자를 띄운다 (보스가 기준선에 걸려 피해가 없으면 띄우지 않는다)
      if (this._bt[i] < boltSec && t >= boltSec && this._bDmg[i] > 0) {
        this._numbers.addNumber(this._bDmg[i], this._bx1[i], this._by1[i] + this._numbers.cfg.numberOffsetY, 'normal');
      }
      this._bt[i] = t;
      if (t >= boltSec + IMPACT_SEC) {
        this._bAlive[i] = 0;
        continue;
      }
      var color = this._shooterColor(this._bShooter[i]);
      var x0 = this._bx0[i];
      var y0 = this._by0[i];
      var x1 = this._bx1[i];
      var y1 = this._by1[i];
      ctx.shadowColor = color;
      if (t < boltSec) {
        // 비행: 바깥으로 휘어지는 유도 궤도 (사수 쪽으로 부푼 2차 곡선)
        var k = t / boltSec;
        var e = k * k * (3 - 2 * k);
        var bend = (x0 - this.view.width / 2) * 0.6 + (this._bShooter[i] < 0 ? 60 : 0);
        var mx = (x0 + x1) / 2 + bend;
        var my = (y0 + y1) / 2;
        var px = (1 - e) * (1 - e) * x0 + 2 * (1 - e) * e * mx + e * e * x1;
        var py = (1 - e) * (1 - e) * y0 + 2 * (1 - e) * e * my + e * e * y1;
        var e2 = e > 0.18 ? e - 0.18 : 0;
        var qx = (1 - e2) * (1 - e2) * x0 + 2 * (1 - e2) * e2 * mx + e2 * e2 * x1;
        var qy = (1 - e2) * (1 - e2) * y0 + 2 * (1 - e2) * e2 * my + e2 * e2 * y1;
        ctx.globalAlpha = 0.8;
        ctx.strokeStyle = color;
        ctx.shadowBlur = 14;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(qx, qy);
        ctx.lineTo(px, py);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(px, py, 5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // 착탄 폭발: 커지며 사라지는 고리 + 섬광
        var q = (t - boltSec) / IMPACT_SEC;
        ctx.globalAlpha = 1 - q;
        ctx.strokeStyle = color;
        ctx.shadowBlur = 16;
        ctx.lineWidth = 4 * (1 - q) + 1;
        ctx.beginPath();
        ctx.arc(x1, y1, 8 + q * 26, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(x1, y1, 7 * (1 - q), 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.shadowBlur = 0;
    }
    ctx.lineCap = 'butt';
  };

  // 진입 컷인: 편성 순서(왼쪽 동료, 주인공, 오른쪽 동료)대로 위에서부터 쌓은 가로 띠가 좌우 교차로 들어온다.
  // 캐릭터 백뷰를 가리지 않게 몬스터 필드에 둔다 (2027-01-01 사용자 결정, 스킬 컷인과 같은 높이)
  FeverFx.prototype._drawCutins = function (ctx, p) {
    var c = this.cfg.cutin;
    var step = c.bandH + c.gap;
    var count = 1;
    var s;
    for (s = 0; s < this.partners.length; s++) if (this.partners[s]) count++;
    var y = c.y + (3 - count) * step / 2; // 빈 슬롯이 있으면 남은 띠를 가운데로 모은다
    var order = 0;
    if (this.partners[0]) {
      this._drawBand(ctx, 0, y, 1, p, 0);
      order++;
    }
    this._drawBand(ctx, -1, y + order * step, -1, p, order * 0.06);
    order++;
    if (this.partners[1]) this._drawBand(ctx, 1, y + order * step, 1, p, order * 0.06);
  };

  // dir: +1 왼쪽에서 들어옴 (얼굴 왼쪽) / -1 오른쪽에서 들어옴 (얼굴 오른쪽), delay: 진입 지연 (진행률 단위)
  FeverFx.prototype._drawBand = function (ctx, shooter, by, dir, p, delay) {
    var c = this.cfg.cutin;
    var w = this.view.width;
    var h = c.bandH;
    var k = clamp01((p - delay) / 0.3);
    if (k <= 0) return;
    var ease = 1 - (1 - k) * (1 - k) * (1 - k);
    var alpha = p > 0.8 ? (1 - p) / 0.2 : 1; // 마지막 20%에 흐려진다
    var color = this._shooterColor(shooter);
    var hero = shooter < 0;
    var face = hero ? this.cfg.heroFace : this.partners[shooter].face;
    var img = !this.sprites ? null : hero ? this.sprites.heroCutin() : this.sprites.partner(this.partners[shooter].id);

    ctx.save();
    ctx.translate(-(1 - ease) * w * dir, by);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.clip();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#0B0B1A';
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 0.3 * alpha;
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, w, h);

    // 일러스트: 얼굴을 들어오는 쪽에 두고 띠 안쪽을 바라보게 한다
    if (img) {
      var iw = h * c.faceSize / face.size;
      var ih = iw * img.naturalHeight / img.naturalWidth;
      ctx.save();
      ctx.globalAlpha = c.artAlpha * alpha;
      ctx.translate((dir > 0 ? w * c.faceX : w * (1 - c.faceX)) + dir * c.artDrift * p, h * c.faceY);
      if (face.look !== dir) ctx.scale(-1, 1);
      ctx.drawImage(img, -iw * face.x, -ih * face.y, iw, ih);
      ctx.restore();
    }

    // 띠를 가로지르는 빛줄기
    ctx.globalAlpha = 0.25 * alpha;
    ctx.fillStyle = color;
    for (var i = 0; i < BAND_STREAKS; i++) {
      var len = 90 + (i * 53) % 90;
      var sx = (i * 197 + p * (w + len)) % (w + len);
      ctx.fillRect(dir > 0 ? sx - len : w - sx, (i * 71) % h, len, 1 + i % 3);
    }
    ctx.restore();

    // 상하 상징색 테두리
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 12;
    ctx.fillRect(0, -2, w, 3);
    ctx.fillRect(0, h - 1, w, 3);

    // 이름: 얼굴 반대쪽에 크게. 긴 계정 이름은 폭에 맞춰 줄인다
    var name = hero ? this.heroName : this.partners[shooter].name;
    ctx.font = 'bold 42px GameFont, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    var fit = Math.min(1, w * c.nameW / Math.max(1, ctx.measureText(name).width));
    ctx.translate(dir > 0 ? w * c.nameX : w * (1 - c.nameX), h * 0.52);
    ctx.scale(fit, fit);
    ctx.lineJoin = 'round';
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#0B0B1A';
    ctx.shadowBlur = 16;
    ctx.strokeText(name, 0, 0);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(name, 0, 0);
    ctx.restore();
  };

  // 금색 FEVER! 로고: 0에서 튀어 오르듯 커졌다가 자리 잡는다 (진입 컷인 띠 위쪽)
  FeverFx.prototype._drawLogo = function (ctx, p) {
    var v = this.view;
    var k = clamp01(p / 0.45);
    var scale = k < 0.7 ? k / 0.7 * 1.35 : 1.35 - (k - 0.7) / 0.3 * 0.35;
    if (scale <= 0) return;
    ctx.save();
    ctx.translate(v.width / 2, this.cfg.logoY);
    ctx.scale(scale, scale);
    ctx.rotate(-0.06);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 72px GameFont, sans-serif';
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#7A3A00';
    ctx.strokeText('FEVER!', 0, 0);
    ctx.fillStyle = GOLD;
    ctx.shadowColor = '#FFB000';
    ctx.shadowBlur = 26;
    ctx.fillText('FEVER!', 0, 0);
    ctx.restore();
  };

  // TOUCH! 점멸 + 남은 시간 막대 + 탭 수 (컨트롤 존 중앙)
  FeverFx.prototype._drawTouch = function (ctx, p) {
    var v = this.view;
    var cx = v.width / 2;
    var cy = this.botTop + (v.height - this.botTop) * 0.42;
    var blink = 0.55 + 0.45 * Math.sin(this._time * 14);
    var pulse = 1 + 0.06 * Math.sin(this._time * 14);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(pulse, pulse);
    ctx.globalAlpha = blink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 64px GameFont, sans-serif';
    ctx.fillStyle = GOLD;
    ctx.shadowColor = '#FFB000';
    ctx.shadowBlur = 24;
    ctx.fillText('TOUCH!', 0, 0);
    ctx.restore();
    ctx.globalAlpha = 1;

    // 남은 시간
    this._drawSec(ctx, cx, cy + 54, p);
    var bw = 260;
    var bx = cx - bw / 2;
    var by = cy + 74;
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.fillRect(bx, by, bw, 8);
    ctx.fillStyle = GOLD;
    ctx.fillRect(bx, by, bw * (1 - p), 8);

    // 탭 수 (회복 조건 달성 시 초록)
    var taps = this.combat.feverTaps;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 24px GameFont, sans-serif';
    ctx.fillStyle = taps >= this.cfg.healTaps ? '#4CFF8A' : '#FFFFFF';
    ctx.fillText(this._tapTexts[taps < MAX_TAP_TEXT ? taps : MAX_TAP_TEXT - 1], cx, by + 36);
  };

  // 막대 위 남은 시간 (0.1초 단위로 올림)
  FeverFx.prototype._drawSec = function (ctx, cx, y, p) {
    var i = Math.ceil(this.combat.feverTapSec() * (1 - p) * 10 - 1e-6);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 28px GameFont, sans-serif';
    ctx.fillStyle = GOLD;
    ctx.fillText(this._secTexts[i < 0 ? 0 : i], cx, y);
  };

  // 보스 등장·지역 이동 연출 중: 남은 시간을 멈춘 채 곧 이어진다고 알린다
  FeverFx.prototype._drawPaused = function (ctx, p) {
    var v = this.view;
    var cx = v.width / 2;
    var cy = this.botTop + (v.height - this.botTop) * 0.42;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 34px GameFont, sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('피버 유지 중', cx, cy);
    this._drawSec(ctx, cx, cy + 54, p);
    var bw = 260;
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.fillRect(cx - bw / 2, cy + 74, bw, 8);
    ctx.fillStyle = GOLD;
    ctx.globalAlpha = 0.6;
    ctx.fillRect(cx - bw / 2, cy + 74, bw * (1 - p), 8);
    ctx.globalAlpha = 1;
  };

  // 회복 보너스: 주인공 위로 떠오르는 초록 +HP
  FeverFx.prototype._drawHeal = function (ctx, p) {
    var v = this.view;
    var x = v.width / 2;
    var y = this._shooterY(-1) - 30 - p * 50;
    ctx.globalAlpha = p < 0.7 ? 1 : 1 - (p - 0.7) / 0.3;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 28px GameFont, sans-serif';
    ctx.fillStyle = '#4CFF8A';
    ctx.shadowColor = '#0A6B2E';
    ctx.shadowBlur = 10;
    ctx.fillText(this._healText, x, y);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  };

  POF.FeverFx = FeverFx;
})(window.POF = window.POF || {});
