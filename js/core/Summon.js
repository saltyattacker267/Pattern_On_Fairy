// 통합 소환 규칙 (페어리 + 아티팩트, 데이터는 config/outgame.js summon, 기획서 2.2)
// - 1회 확률은 tables 중 Outgame.rateSet 표의 가중치. 10회 소환은 앞 9회에 4성 이상 페어리(sure)가 없으면 10번째를 sure 항목 중에서 뽑는다
// - 천장: 5성 페어리 없이 pity회째가 되면 5성 페어리 확정. st.pity = 마지막 5성 이후 소환 횟수 (저장)
// 결과: { kind: 'partner', id, grade } / { kind: 'artifact', item, grade }
(function (POF) {
  'use strict';

  var Summon = {};

  function pickWeighted(table, sureOnly, random) {
    var total = 0;
    var i;
    for (i = 0; i < table.length; i++) {
      if (!sureOnly || table[i].sure) total += table[i].weight;
    }
    var r = random() * total;
    var last = null;
    for (i = 0; i < table.length; i++) {
      if (sureOnly && !table[i].sure) continue;
      last = table[i];
      r -= table[i].weight;
      if (r < 0) return table[i];
    }
    return last;
  }

  function findTop(table) {
    for (var i = 0; i < table.length; i++) {
      if (table[i].kind === 'partner' && table[i].grade === 5) return table[i];
    }
    return null;
  }

  // 지금 쓰는 소환 확률표 (Outgame.rateSet)
  Summon.table = function (cfg) {
    return cfg.tables[POF.Outgame.rateSet];
  };

  // 소환 1회 (forceSure: 10회 보장으로 sure 항목만)
  // ctx: { cfg: summon 데이터, catalog: 동료 목록, equip: 아티팩트 데이터, newUid: 고유 번호 함수, random }
  Summon.rollOne = function (st, ctx, forceSure) {
    var cfg = ctx.cfg;
    var table = Summon.table(cfg);
    var entry;
    if (st.pity + 1 >= cfg.pity) entry = findTop(table);
    else entry = pickWeighted(table, forceSure, ctx.random);

    if (entry.kind === 'partner' && entry.grade === 5) st.pity = 0;
    else st.pity++;

    if (entry.kind === 'partner') {
      var pool = [];
      for (var i = 0; i < ctx.catalog.length; i++) {
        if (ctx.catalog[i].grade === entry.grade) pool.push(ctx.catalog[i].id);
      }
      return { kind: 'partner', id: pool[Math.floor(ctx.random() * pool.length)], grade: entry.grade, high: entry.high };
    }
    var part = Math.floor(ctx.random() * ctx.equip.parts.length);
    return { kind: 'artifact', item: POF.Equipment.create(ctx.equip, part, entry.grade, ctx.newUid(), ctx.random), grade: entry.grade, high: entry.high };
  };

  // n회 소환 (10회 이상이면 마지막 회차에 4성 이상 페어리 보장)
  Summon.roll = function (st, ctx, n) {
    var out = [];
    var gotSure = false;
    for (var i = 0; i < n; i++) {
      var force = n >= 10 && i === n - 1 && !gotSure;
      var r = Summon.rollOne(st, ctx, force);
      if (r.kind === 'partner') gotSure = true; // 페어리는 모두 4성 이상
      out.push(r);
    }
    return out;
  };

  POF.Summon = Summon;
})(window.POF = window.POF || {});
