// 키보드 입력 처리 (PC 조작, 기획서 4.1)
// - 물리 키 위치(KeyboardEvent.code)를 3x3 노드 번호로 변환해 handler에 전달한다. NumLock/한영 상태와 무관하다.
// - 키를 누르고 있을 때의 자동 반복 입력과 Ctrl/Alt/Meta 조합 키는 무시한다.
// - 창 포커스를 잃으면 keyup을 받을 수 없으므로 onCancel로 알린다.
// - 스킬 키(skillMap: 물리 키 -> 동료 슬롯)는 onSkill로 전달한다 (기획서 4.4).
// - enabled가 false면 모든 키를 무시한다 (메뉴 화면·일시정지 중. 이름 입력 등 일반 키 입력을 막지 않도록)
// handler: { onNodeDown(node, timeStamp, code), onNodeUp(node), onCancel(), onSkill(slot) }
//   code: 물리 키 코드 (키 표시 방식 전환용, 기획서 4.1)
(function (POF) {
  'use strict';

  function KeyboardInput(target, handler, keyMap, skillMap) {
    this.handler = handler;
    this.keyMap = keyMap;
    this.skillMap = skillMap;
    this.enabled = true;

    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onBlur = this._onBlur.bind(this);

    target.addEventListener('keydown', this._onKeyDown);
    target.addEventListener('keyup', this._onKeyUp);
    target.addEventListener('blur', this._onBlur);
  }

  KeyboardInput.prototype._onKeyDown = function (e) {
    if (!this.enabled) return;
    var slot = this.skillMap ? this.skillMap[e.code] : undefined;
    if (slot !== undefined) {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      e.preventDefault();
      if (e.repeat) return;
      this.handler.onSkill(slot);
      return;
    }
    var node = this.keyMap[e.code];
    if (!node) return;
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    e.preventDefault(); // NumLock 해제 시 방향키 스크롤 방지
    if (e.repeat) return;
    this.handler.onNodeDown(node, e.timeStamp, e.code);
  };

  KeyboardInput.prototype._onKeyUp = function (e) {
    if (!this.enabled) return;
    var node = this.keyMap[e.code];
    if (!node) return;
    this.handler.onNodeUp(node);
  };

  KeyboardInput.prototype._onBlur = function () {
    this.handler.onCancel();
  };

  // 노드 키 1개를 궤적에 넣는다. 잇던 궤적과 어긋나 버려진 키는 새 궤적의 첫 키로 다시 넣어 본다.
  // (잘못 누른 뒤 곧바로 고쳐 누른 첫 키가 버려지지 않게, 2026-12-29 사용자 결정)
  // stroke: { length(), feed(node, noMiss) -> StageCombat.STROKE_*, clear() }
  KeyboardInput.feedStroke = function (stroke, node, noMiss) {
    var drawing = stroke.length() > 0;
    var result = stroke.feed(node, noMiss);
    if (!drawing || result !== POF.StageCombat.STROKE_IGNORED) return result;
    stroke.clear();
    return stroke.feed(node, noMiss);
  };

  POF.KeyboardInput = KeyboardInput;
})(window.POF = window.POF || {});
