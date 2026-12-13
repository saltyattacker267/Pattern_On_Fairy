// 일일·주간 퀘스트 규칙 (데이터는 config/outgame.js quests, 기획서 2.3)
// 상태 q: { dayKey, weekKey, daily: { p: {아이디: 진행도}, c: {아이디: 받음}, bonus: 보너스 받음 }, weekly: { p, c } }
// - 일일은 날짜가 바뀌면(자정), 주간은 주가 바뀌면(월요일 0시) 초기화. 기기 시간 기준
// - 출석 퀘스트는 일일 초기화 즉시 완료 상태
// - 프로토 빌드(loop): 일일 보너스까지 받으면 일일을 즉시 다시 시작, 주간 보상을 모두 받으면 주간을 즉시 다시 시작
(function (POF) {
  'use strict';

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function dayKeyOf(d) {
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  var Quests = {};

  Quests.dayKey = function (now) {
    return dayKeyOf(new Date(now));
  };

  // 그 주 월요일 날짜
  Quests.weekKey = function (now) {
    var d = new Date(now);
    var back = (d.getDay() + 6) % 7; // 월 0 ... 일 6
    d.setDate(d.getDate() - back);
    return dayKeyOf(d);
  };

  Quests.create = function () {
    return { dayKey: '', weekKey: '', daily: { p: {}, c: {}, bonus: false }, weekly: { p: {}, c: {} } };
  };

  Quests.resetDaily = function (q, cfg) {
    q.daily = { p: {}, c: {}, bonus: false };
    Quests.add(q, cfg, 'attend', 1);
  };

  Quests.resetWeekly = function (q) {
    q.weekly = { p: {}, c: {} };
  };

  // 날짜·주 변경 확인. 초기화했으면 true
  Quests.refresh = function (q, cfg, now) {
    var changed = false;
    var wk = Quests.weekKey(now);
    if (q.weekKey !== wk) {
      q.weekKey = wk;
      Quests.resetWeekly(q);
      changed = true;
    }
    var dk = Quests.dayKey(now);
    if (q.dayKey !== dk) {
      q.dayKey = dk;
      Quests.resetDaily(q, cfg);
      changed = true;
    }
    return changed;
  };

  function addList(st, list, type, n) {
    for (var i = 0; i < list.length; i++) {
      var qd = list[i];
      if (qd.type !== type || st.c[qd.id]) continue;
      st.p[qd.id] = Math.min(qd.goal, (st.p[qd.id] || 0) + n);
    }
  }

  // 진행도 추가 (일일·주간 공통, 같은 종류 퀘스트 모두)
  Quests.add = function (q, cfg, type, n) {
    addList(q.daily, cfg.daily, type, n);
    addList(q.weekly, cfg.weekly, type, n);
  };

  Quests.progress = function (st, qd) {
    return st.p[qd.id] || 0;
  };

  Quests.canClaim = function (st, qd) {
    return !st.c[qd.id] && (st.p[qd.id] || 0) >= qd.goal;
  };

  function allClaimed(st, list) {
    for (var i = 0; i < list.length; i++) {
      if (!st.c[list[i].id]) return false;
    }
    return true;
  }

  Quests.dailyAllClaimed = function (q, cfg) {
    return allClaimed(q.daily, cfg.daily);
  };

  // 보상 받기 (period: 'daily' / 'weekly'). 받은 Gem (못 받으면 0)
  Quests.claim = function (q, cfg, period, id, loop) {
    var list = cfg[period];
    var st = q[period];
    for (var i = 0; i < list.length; i++) {
      var qd = list[i];
      if (qd.id !== id) continue;
      if (!Quests.canClaim(st, qd)) return 0;
      st.c[id] = true;
      if (loop && period === 'weekly' && allClaimed(q.weekly, cfg.weekly)) Quests.resetWeekly(q);
      return qd.gem;
    }
    return 0;
  };

  Quests.canClaimBonus = function (q, cfg) {
    return !q.daily.bonus && Quests.dailyAllClaimed(q, cfg);
  };

  // 일일 모두 완료 보너스. 주간 "일일 퀘스트 모두 완료" 진행도 +1
  Quests.claimBonus = function (q, cfg, loop) {
    if (!Quests.canClaimBonus(q, cfg)) return 0;
    q.daily.bonus = true;
    Quests.add(q, cfg, 'dailyAll', 1);
    if (loop) Quests.resetDaily(q, cfg);
    return cfg.dailyBonusGem;
  };

  POF.Quests = Quests;
})(window.POF = window.POF || {});
