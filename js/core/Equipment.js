// 아티팩트(계정 장비) 생성·능력치 합산 규칙 (데이터는 config/equipment.js). 화면·저장과 분리된 순수 함수 모음
// 아티팩트 객체: { uid, part: 슬롯 인덱스, grade: 등급 인덱스, main: 주옵션 수치, subs: [{ stat, value }] }
//   주옵션 능력치 종류는 슬롯 데이터(parts[part].main)로 정해진다.
(function (POF) {
  'use strict';

  function round2(v) {
    return Math.round(v * 100) / 100;
  }

  // min~max 범위를 step 단위로 균등하게 굴린다
  function rollStep(min, max, step, random) {
    var n = Math.round((max - min) / step);
    return round2(min + Math.floor(random() * (n + 1)) * step);
  }

  var Equipment = {};

  // 지정 슬롯·등급 아티팩트 생성 (부옵션은 subStats에서 중복 없이 subCount개, 주옵션과 같은 능력치는 제외)
  Equipment.create = function (cfg, partIndex, gradeIndex, uid, random) {
    var g = cfg.grades[gradeIndex];
    var mainStat = cfg.parts[partIndex].main;
    var range = g.main[mainStat];
    var item = {
      uid: uid,
      part: partIndex,
      grade: gradeIndex,
      main: rollStep(range[0], range[1], cfg.stats[mainStat].step, random),
      subs: []
    };
    var pool = [];
    for (var i = 0; i < cfg.subStats.length; i++) {
      if (cfg.subStats[i] !== mainStat) pool.push(cfg.subStats[i]);
    }
    for (var s = 0; s < g.subCount && pool.length > 0; s++) {
      var pick = Math.floor(random() * pool.length);
      var stat = pool[pick];
      pool.splice(pick, 1);
      item.subs.push({ stat: stat, value: rollStep(g.sub[stat][0], g.sub[stat][1], cfg.stats[stat].step, random) });
    }
    return item;
  };

  // 계정 생성 시 기본 아티팩트 (일반 등급, 슬롯별 1개)
  Equipment.createBase = function (cfg, partIndex, uid) {
    return Equipment.create(cfg, partIndex, 0, uid, function () { return 0; });
  };

  // 지금 쓰는 스테이지별 등급 확률표 (Outgame.rateSet)
  Equipment.dropTable = function (cfg) {
    return cfg.dropRates[POF.Outgame.rateSet];
  };

  // 드롭 등급 (그 스테이지의 확률표 가중치)
  Equipment.rollGrade = function (cfg, stageIndex, random) {
    var table = Equipment.dropTable(cfg);
    var w = table[Math.min(stageIndex, table.length - 1)];
    var total = 0;
    var i;
    for (i = 0; i < w.length; i++) total += w[i];
    var r = random() * total;
    for (i = 0; i < w.length; i++) {
      r -= w[i];
      if (r < 0) return i;
    }
    return w.length - 1;
  };

  // 스테이지 클리어 드롭 1개 (슬롯 균등, 스테이지별 등급 가중치)
  Equipment.rollDrop = function (cfg, stageIndex, uid, random) {
    var grade = Equipment.rollGrade(cfg, stageIndex, random);
    var part = Math.floor(random() * cfg.parts.length);
    return Equipment.create(cfg, part, grade, uid, random);
  };

  // 아티팩트 능력치 합산 (items: 아티팩트 배열, null 허용). out에 { maxHp, attack, crit, energyEff } 보너스를 채운다
  Equipment.sum = function (cfg, items, out) {
    var order = cfg.statOrder;
    for (var k = 0; k < order.length; k++) out[order[k]] = 0;
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (!it) continue;
      var mainStat = cfg.parts[it.part].main;
      out[mainStat] = round2(out[mainStat] + it.main);
      for (var s = 0; s < it.subs.length; s++) {
        out[it.subs[s].stat] = round2(out[it.subs[s].stat] + it.subs[s].value);
      }
    }
    return out;
  };

  // from 대신 to를 장착할 때 달라지는 능력치 목록 [{ stat, from, to, delta }] (표시 순서, 같은 능력치는 뺀다)
  Equipment.diff = function (cfg, from, to) {
    var a = Equipment.sum(cfg, [from], {});
    var b = Equipment.sum(cfg, [to], {});
    var out = [];
    for (var i = 0; i < cfg.statOrder.length; i++) {
      var stat = cfg.statOrder[i];
      var delta = round2(b[stat] - a[stat]);
      if (delta !== 0) out.push({ stat: stat, from: a[stat], to: b[stat], delta: delta });
    }
    return out;
  };

  // 능력치 수치 표시 문자열 (+5 / +13%)
  Equipment.formatStat = function (cfg, stat, value) {
    if (cfg.stats[stat].pct) return '+' + Math.round(value * 100) + '%';
    return '+' + Math.round(value);
  };

  // 아티팩트 이름 (예: 영웅 의장검)
  Equipment.name = function (cfg, item) {
    return cfg.grades[item.grade].name + ' ' + cfg.parts[item.part].name;
  };

  POF.Equipment = Equipment;
})(window.POF = window.POF || {});
