// 키보드 입력 처리 (PC 조작, 기획서 4.1)
// - 물리 키 위치(KeyboardEvent.code)를 3x3 노드 번호로 변환해 handler에 전달한다. NumLock/한영 상태와 무관하다.
// - 키를 누르고 있을 때의 자동 반복 입력과 Ctrl/Alt/Meta 조합 키는 무시한다.
// - 창 포커스를 잃으면 keyup을 받을 수 없으므로 onCancel로 알린다.
// - 스킬 키(skillMap: 물리 키 -> 동료 슬롯)는 onSkill로 전달한다 (기획서 4.4).
// handler: { onNodeDown(node, timeStamp, code), onNodeUp(node), onCancel(), onSkill(slot) }
//   code: 물리 키 코드 (키 표시 방식 전환용, 기획서 4.1)
(function (POF) {
  'use strict';

  function KeyboardInput(target, handler, keyMap, skillMap) {
    this.handler = handler;
    this.keyMap = keyMap;
    this.skillMap = skillMap;

    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onBlur = this._onBlur.bind(this);

    target.addEventListener('keydown', this._onKeyDown);
    target.addEventListener('keyup', this._onKeyUp);
    target.addEventListener('blur', this._onBlur);
  }

  KeyboardInput.prototype._onKeyDown = function (e) {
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
    var node = this.keyMap[e.code];
    if (!node) return;
    this.handler.onNodeUp(node);
  };

  KeyboardInput.prototype._onBlur = function () {
    this.handler.onCancel();
  };

  POF.KeyboardInput = KeyboardInput;
})(window.POF = window.POF || {});
