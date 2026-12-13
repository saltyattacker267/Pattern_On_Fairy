// 피로도 규칙 (데이터는 config/outgame.js stamina). 상태 st: { value, lastTs: 마지막 회복 기준 시각(ms) }
// - 최대치 미만일 때만 regenSec마다 1 회복. 최대치 이상(프로토타입 10,000 등)이면 회복하지 않고 기준 시각만 현재로 맞춘다.
// - 최대치 이상에서 소모해 최대치 밑으로 내려가면 그때부터 회복 타이머가 시작된다.
(function (POF) {
  'use strict';

  var Stamina = {};

  // 경과 시간만큼 회복 반영
  Stamina.update = function (st, cfg, now) {
    if (now < st.lastTs) st.lastTs = now; // 기기 시간이 되돌아간 경우
    if (st.value >= cfg.max) {
      st.lastTs = now;
      return;
    }
    var ms = cfg.regenSec * 1000;
    var n = Math.floor((now - st.lastTs) / ms);
    if (n <= 0) return;
    st.value = Math.min(cfg.max, st.value + n);
    if (st.value >= cfg.max) st.lastTs = now;
    else st.lastTs += n * ms;
  };

  // 다음 1 회복까지 남은 초 (최대치 이상이면 -1)
  Stamina.nextSec = function (st, cfg, now) {
    if (st.value >= cfg.max) return -1;
    var ms = cfg.regenSec * 1000;
    return Math.max(1, Math.ceil((ms - (now - st.lastTs)) / 1000));
  };

  // 소모. 부족하면 false
  Stamina.spend = function (st, cfg, cost, now) {
    Stamina.update(st, cfg, now);
    if (st.value < cost) return false;
    st.value -= cost;
    return true;
  };

  // 최대치까지 회복 (+ 버튼, 프로토타입 무료). 이미 최대치 이상이면 그대로
  Stamina.refill = function (st, cfg, now) {
    Stamina.update(st, cfg, now);
    if (st.value < cfg.max) {
      st.value = cfg.max;
      st.lastTs = now;
    }
  };

  POF.Stamina = Stamina;
})(window.POF = window.POF || {});
