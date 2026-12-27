// 동료 돌파 규칙 (기획서 2.4, 데이터는 config/partners.js breakthrough와 동료별 growth)
// - 돌파 n단계 배율 = baseMult + perLevel x n. partners.js에 적힌 수치는 2돌파 기준이다
// - growth에 적힌 수치만 배율을 곱한다 (횟수, 확정 효과, 현재 체력 비율은 그대로)
// - 에너지 획득 효율은 동료 공통으로 단계마다 오른다
(function (POF) {
  'use strict';

  var Breakthrough = {};

  function cfg() {
    return POF.Partners.breakthrough;
  }

  Breakthrough.mult = function (level) {
    return cfg().baseMult + cfg().perLevel * level;
  };

  // 동료의 에너지 획득 효율 보너스 (0돌파 -0.10, 2돌파 0, 5돌파 +0.15)
  Breakthrough.energyEff = function (level) {
    return Math.round((cfg().energyBase + cfg().energyPerLevel * level) * 100) / 100;
  };

  // 비율은 1%, 시간은 0.1초 단위로 반올림
  function scaled(base, fmt, level) {
    var unit = fmt === 'pct' ? 100 : 10;
    return Math.round(base * Breakthrough.mult(level) * unit) / unit;
  }

  function format(v, fmt) {
    return fmt === 'pct' ? Math.round(v * 100) + '%' : v.toFixed(1) + '초';
  }

  function copy(o) {
    var c = {};
    for (var k in o) c[k] = o[k];
    return c;
  }

  // 돌파 단계를 반영한 전투 데이터 사본 (원본은 그대로)
  Breakthrough.apply = function (def, level) {
    var d = copy(def);
    d.active = copy(def.active);
    d.passive = copy(def.passive);
    for (var i = 0; i < def.growth.length; i++) {
      var g = def.growth[i];
      d[g.skill][g.key] = scaled(def[g.skill][g.key], g.fmt, level);
    }
    d.energyEff = Breakthrough.energyEff(level);
    return d;
  };

  // 돌파 창에 보여 줄 수치 [{ label, now, next }]. 최대 돌파면 next는 null
  Breakthrough.rows = function (def, level) {
    var rows = [];
    var max = level >= cfg().max;
    for (var i = 0; i < def.growth.length; i++) {
      var g = def.growth[i];
      var base = def[g.skill][g.key];
      rows.push({
        label: g.label,
        now: format(scaled(base, g.fmt, level), g.fmt),
        next: max ? null : format(scaled(base, g.fmt, level + 1), g.fmt)
      });
    }
    rows.push({
      label: '에너지 획득',
      now: format(1 + Breakthrough.energyEff(level), 'pct'),
      next: max ? null : format(1 + Breakthrough.energyEff(level + 1), 'pct')
    });
    return rows;
  };

  // 스킬 설명의 {수치 이름}을 돌파 단계에 맞는 값으로 바꾼다
  Breakthrough.describe = function (text, def, level) {
    if (!def) return text;
    for (var i = 0; i < def.growth.length; i++) {
      var g = def.growth[i];
      text = text.replace('{' + g.key + '}', format(scaled(def[g.skill][g.key], g.fmt, level), g.fmt));
    }
    return text;
  };

  // 최대 돌파까지 필요한 영혼석을 넘은 중복 획득의 Gem 환급액
  Breakthrough.refundGem = function (id) {
    var list = POF.Partners.catalog;
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return cfg().refundGem[list[i].grade];
    return 0;
  };

  POF.Breakthrough = Breakthrough;
})(window.POF = window.POF || {});
