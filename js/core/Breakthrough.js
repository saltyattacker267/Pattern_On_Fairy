// 동료 돌파 규칙 (기획서 2.4, 데이터는 config/partners.js breakthrough와 동료별 growth)
// - 돌파 n단계 배율 = baseMult + perLevel x n. partners.js에 적힌 수치는 2돌파 기준이다
// - growth에 적힌 수치만 배율을 곱한다 (횟수, 확정 효과, 현재 체력 비율은 그대로)
// - growth에 values가 있으면 배율 대신 돌파 단계별 값(0~5돌파)을 그대로 쓴다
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

  // 비율은 1%, 시간·배수는 0.1, 회복량 같은 정수는 1 단위로 반올림
  function scaled(base, fmt, level, inv) {
    var m = inv ? 1 / Breakthrough.mult(level) : Breakthrough.mult(level); // 주기는 배율로 나눠 짧아진다
    var unit = fmt === 'pct' ? 100 : (fmt === 'int' ? 1 : 10);
    // 1.5 x 1.3 x 10이 19.4999...가 되어 내려가지 않게 소수 오차를 먼저 정리한다
    return Math.round(Math.round(base * m * unit * 1e6) / 1e6) / unit;
  }

  // growth 한 줄의 돌파 단계별 수치
  function valueAt(def, g, level) {
    return g.values ? g.values[level] : scaled(def[g.skill][g.key], g.fmt, level, g.inv);
  }

  function format(v, fmt) {
    if (fmt === 'pct') return Math.round(v * 100) + '%';
    if (fmt === 'int') return String(v);
    return v.toFixed(1) + (fmt === 'times' ? '배' : '초');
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
      d[g.skill][g.key] = valueAt(def, g, level);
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
      rows.push({
        label: g.label,
        now: format(valueAt(def, g, level), g.fmt),
        next: max ? null : format(valueAt(def, g, level + 1), g.fmt)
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
      text = text.split('{' + g.key + '}').join(format(valueAt(def, g, level), g.fmt));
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
