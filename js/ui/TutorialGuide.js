// 튜토리얼 전투 안내 (단계 진행 + 하이라이트 화면). 단계 데이터는 config/tutorial.js
// 전투 규칙은 건드리지 않고, 멈출지(frozen)와 어떤 입력을 받을지(allows)만 main.js에 알려 준다.
// 안내는 터치용과 PC용(키 표시)이 있다. 기기를 보고 고르고, 도중에 다른 방법으로 조작하면 바로 바뀐다 (2026-12-29 사용자 결정)
// h: { loading(), reveal(), rects(target) -> [{ x, y, w, h }], trace() -> [{ x, y, digit, letter }], fill(ratio), nextReady(), clearStroke(), onBattle(), onEnd(), onSkip() }
// 메인 화면 안내도 같은 화면을 쓴다 (설명 단계만 있고, 마지막 단계 뒤에 onEnd)
(function (POF) {
  'use strict';

  var SVG = 'http://www.w3.org/2000/svg';
  var HOLE_R = 14;

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    e.className = cls;
    if (text) e.textContent = text;
    return e;
  }

  function TutorialGuide(root, view, cfg, h) {
    this.view = view;
    this.cfg = cfg;
    this.h = h;
    this.active = false;  // 안내 중 (실전에 들어가면 false)
    this.frozen = false;  // 설명을 읽는 동안 전투 정지
    this._step = null;
    this._index = 0;
    this._t = 0;
    this._advance = false;
    this._handAnim = null;
    this._rippleAnim = null;
    this._keyAnims = [];
    this.pc = !(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);

    var self = this;
    var box = el('div', 'guide hidden');
    var svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + view.width + ' ' + view.height);
    this._dim = document.createElementNS(SVG, 'path');
    this._dim.setAttribute('class', 'guide-dim');
    this._dim.setAttribute('fill-rule', 'evenodd');
    this._edge = document.createElementNS(SVG, 'path');
    this._edge.setAttribute('class', 'guide-edge');
    this._trail = document.createElementNS(SVG, 'polyline');
    this._trail.setAttribute('class', 'guide-trail');
    svg.appendChild(this._dim);
    svg.appendChild(this._edge);
    svg.appendChild(this._trail);
    this._keys = document.createElementNS(SVG, 'g');
    svg.appendChild(this._keys);
    box.appendChild(svg);
    this._ripple = el('div', 'guide-ripple');
    box.appendChild(this._ripple);
    this._hand = el('img', 'guide-hand');
    this._hand.src = cfg.handImage;
    this._hand.alt = '';
    this._hand.draggable = false;
    box.appendChild(this._hand);
    this._panel = el('div', 'guide-panel');
    this._text = el('div', 'guide-text');
    this._hint = el('div', 'guide-hint');
    this._panel.appendChild(this._text);
    this._panel.appendChild(this._hint);
    box.appendChild(this._panel);
    var skip = el('button', 'ui-btn ui-small guide-skip', '건너뛰기');
    skip.type = 'button';
    skip.addEventListener('click', function (e) {
      e.stopPropagation();
      self.h.onSkip();
    });
    box.appendChild(skip);
    box.addEventListener('click', function () { self._tap(); });
    window.addEventListener('pointerdown', function (e) { self._setPc(e.pointerType === 'mouse'); }, true);
    window.addEventListener('keydown', function () { self._setPc(true); }, true);
    window.addEventListener('keydown', function (e) {
      if (e.repeat || (e.code !== 'Enter' && e.code !== 'Space' && e.code !== 'NumpadEnter')) return;
      if (!self.active || self._step.type !== 'tap') return;
      e.preventDefault();
      self._tap();
    });
    root.appendChild(box);
    this.el = box;
  }

  TutorialGuide.prototype.start = function () {
    this.active = true;
    this._advance = false;
    this.el.classList.remove('hidden');
    this._enter(0);
  };

  TutorialGuide.prototype.stop = function () {
    this.active = false;
    this.frozen = false;
    this._advance = false;
    this._stopHand();
    this.el.classList.add('hidden');
  };

  // 조작 방법이 바뀌면 보고 있던 안내를 그 방법의 것으로 바꾼다
  TutorialGuide.prototype._setPc = function (pc) {
    if (!this.active || this.pc === pc) return;
    this.pc = pc;
    if (this._step.text) this._present();
  };

  // 받을 입력 (kind: 'stroke' 패턴 그리기 / 'skill' 동료 스킬)
  TutorialGuide.prototype.allows = function (kind) {
    if (!this.active) return true;
    return !this._advance && this._step.type === (kind === 'skill' ? 'skill' : 'draw');
  };

  // 전투 알림: 몬스터를 맞혔다 / 동료 스킬을 썼다. 판정이 끝난 뒤 다음 update에서 넘어간다
  TutorialGuide.prototype.onHit = function () {
    if (this.active && this._step.type === 'draw') this._advance = true;
  };

  TutorialGuide.prototype.onSkill = function () {
    if (this.active && this._step.type === 'skill') this._advance = true;
  };

  TutorialGuide.prototype.update = function (dt) {
    if (!this.active) return;
    if (this._advance) {
      this._advance = false;
      this.h.clearStroke();
      this._enter(this._index + 1);
      return;
    }
    var s = this._step;
    this._t += dt;
    if (s.type === 'load') {
      if (this.h.loading() && this._t < this.cfg.loadWaitSec) return;
      this.h.reveal();
      this._enter(this._index + 1);
    } else if (s.type === 'wait') {
      if (this._t >= s.sec) this._enter(this._index + 1);
    } else if (s.type === 'fill') {
      this.h.fill(Math.min(1, this._t / s.sec));
      if (this._t >= s.sec) this._enter(this._index + 1);
    } else if (s.type === 'next') {
      // 다음 몬스터가 나온 뒤 sec만큼 더 보여 준다
      if (!this.h.nextReady() && this._t < s.maxSec) this._readyAt = this._t;
      else if (this._t - this._readyAt >= s.sec) this._enter(this._index + 1);
    }
  };

  TutorialGuide.prototype._tap = function () {
    if (!this.active || this._step.type !== 'tap') return;
    if (performance.now() - this._shownAt < this.cfg.tapGuardMs) return;
    this._enter(this._index + 1);
  };

  TutorialGuide.prototype._enter = function (index) {
    var s = this.cfg.steps[index];
    if (!s) {
      this.stop();
      this.h.onEnd();
      return;
    }
    this._index = index;
    this._step = s;
    this._t = 0;
    this._readyAt = 0;
    this._shownAt = performance.now();
    this._stopHand();
    if (s.type === 'battle') {
      this.stop();
      this.h.onBattle();
      return;
    }
    this.frozen = s.type === 'tap' || s.type === 'load';
    // 직접 해 보는 단계만 입력을 전투 화면으로 통과시킨다
    this.el.classList.toggle('guide-pass', s.type === 'draw' || s.type === 'skill');
    this.el.classList.toggle('guide-quiet', !s.text);
    if (!s.text) return;
    this._present();
    this._panel.classList.remove('guide-pop');
    void this._panel.offsetWidth; // 나타나는 움직임을 다시 시작한다
    this._panel.classList.add('guide-pop');
  };

  // 지금 단계의 문구, 밝은 자리, 움직이는 표시 (터치: 손, PC: 키)
  TutorialGuide.prototype._present = function () {
    var s = this._step;
    var rects = s.target ? this.h.rects(s.target) : [];
    var hint = s.type === 'tap' ? (this.pc ? this.cfg.pcTapHint : this.cfg.tapHint) : (this.pc && s.pcHint) || s.hint;
    this._stopHand();
    this._text.textContent = (this.pc && s.pcText) || s.text;
    this._drawHoles(rects);
    if (s.type === 'draw') {
      var pts = this.h.trace();
      hint = hint.replace('{digits}', joinKeys(pts, 'digit')).replace('{letters}', joinKeys(pts, 'letter'));
      if (this.pc) this._playKeys(pts);
      else this._playTrace(pts);
    }
    if (s.type === 'skill') {
      if (this.pc) this._playSkillKeys(this.h.rects('party'));
      else this._playTap(rects[0]);
    }
    this._hint.textContent = hint;
  };

  function joinKeys(pts, name) {
    return pts.map(function (p) { return p[name]; }).join(' → ');
  }

  TutorialGuide.prototype._svg = function (tag, attrs, text) {
    var e = document.createElementNS(SVG, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (text) e.textContent = text;
    this._keys.appendChild(e);
    return e;
  };

  // 눌러야 할 키가 순서대로 빛난다 (숫자패드와 글자 키를 함께 적는다)
  TutorialGuide.prototype._playKeys = function (pts) {
    var sec = this.cfg.keySec;
    var total = pts.length * sec + sec; // 한 바퀴 뒤 잠깐 쉰다
    var line = '';
    for (var i = 0; i < pts.length; i++) line += pts[i].x + ',' + pts[i].y + ' ';
    this._trail.setAttribute('points', line);
    for (i = 0; i < pts.length; i++) {
      var p = pts[i];
      this._svg('rect', { x: p.x - 33, y: p.y - 25, width: 66, height: 50, rx: 10, 'class': 'guide-key' });
      var on = this._svg('rect', { x: p.x - 33, y: p.y - 25, width: 66, height: 50, rx: 10, 'class': 'guide-key-on' });
      this._svg('text', { x: p.x, y: p.y + 9, 'class': 'guide-key-text' }, p.digit + '  ' + p.letter);
      var at = i * sec / total;
      var end = (i + 1) * sec / total;
      this._keyAnims.push(on.animate([
        { opacity: 0, offset: 0 }, { opacity: 0, offset: at }, { opacity: 1, offset: at + 0.02 },
        { opacity: 1, offset: end - 0.02 }, { opacity: 0, offset: Math.min(1, end + 0.04) }, { opacity: 0, offset: 1 }
      ], { duration: total * 1000, iterations: Infinity }));
    }
  };

  // 양쪽 게이지 위에 스킬 키를 띄우고, 지금 누를 쪽만 빛난다
  TutorialGuide.prototype._playSkillKeys = function (rects) {
    for (var i = 0; i < rects.length; i++) {
      var x = rects[i].x + rects[i].w / 2;
      var y = rects[i].y + rects[i].h * 0.5;
      var box = { x: x - 48, y: y - 27, width: 96, height: 54, rx: 10, 'class': 'guide-key' };
      this._svg('rect', box);
      if (i === this.cfg.skillSlot) {
        box['class'] = 'guide-key-on';
        this._keyAnims.push(this._svg('rect', box).animate([{ opacity: 0 }, { opacity: 1 }], { duration: 550, iterations: Infinity, direction: 'alternate' }));
      }
      this._svg('text', { x: x, y: y + 9, 'class': 'guide-key-text' }, this.cfg.skillKeys[i]);
    }
  };

  // 어둡게 덮고 rects 자리만 밝게 남긴다
  TutorialGuide.prototype._drawHoles = function (rects) {
    var d = '';
    for (var i = 0; i < rects.length; i++) {
      var r = rects[i];
      var c = Math.min(HOLE_R, r.w / 2, r.h / 2);
      d += 'M' + (r.x + c) + ' ' + r.y + 'h' + (r.w - 2 * c) + 'a' + c + ' ' + c + ' 0 0 1 ' + c + ' ' + c +
        'v' + (r.h - 2 * c) + 'a' + c + ' ' + c + ' 0 0 1 ' + (-c) + ' ' + c + 'h' + (2 * c - r.w) +
        'a' + c + ' ' + c + ' 0 0 1 ' + (-c) + ' ' + (-c) + 'v' + (2 * c - r.h) + 'a' + c + ' ' + c + ' 0 0 1 ' + c + ' ' + (-c) + 'z';
    }
    this._dim.setAttribute('d', 'M0 0H' + this.view.width + 'V' + this.view.height + 'H0Z' + d);
    this._edge.setAttribute('d', d);
  };

  // 손이 노드를 따라 그리는 모습을 되풀이한다
  TutorialGuide.prototype._playTrace = function (pts) {
    var line = '';
    var frames = [];
    var lead = 1;                       // 누르기 전후로 머무는 칸 수
    var total = pts.length - 1 + lead * 2 + 1;
    for (var i = 0; i < pts.length; i++) {
      line += pts[i].x + ',' + pts[i].y + ' ';
      if (i === 0) {
        frames.push(this._frame(pts[0], 1.2, 0, 0));
        frames.push(this._frame(pts[0], 1, 1, lead / total));
      } else {
        frames.push(this._frame(pts[i], 1, 1, (lead + i) / total));
      }
    }
    var last = pts[pts.length - 1];
    frames.push(this._frame(last, 1.2, 0, (lead * 2 + pts.length - 1) / total));
    frames.push(this._frame(last, 1.2, 0, 1));
    this._trail.setAttribute('points', line);
    this._playHand(frames, total * this.cfg.handNodeSec * 1000);
  };

  // 손이 한 곳을 톡톡 누르는 모습. 누르는 순간 손끝에서 원이 퍼진다
  TutorialGuide.prototype._playTap = function (r) {
    var p = { x: r.x + r.w * 0.5, y: r.y + r.h * 0.5 };
    this._playHand([this._frame(p, 1.25, 1, 0), this._frame(p, 0.95, 1, 0.45), this._frame(p, 1.25, 1, 1)], 900);
    this._ripple.style.left = p.x / this.view.width * 100 + '%';
    this._ripple.style.top = p.y / this.view.height * 100 + '%';
    this._ripple.style.display = 'block';
    this._rippleAnim = this._ripple.animate([
      { transform: 'translate(-50%, -50%) scale(0.2)', opacity: 0, offset: 0 },
      { transform: 'translate(-50%, -50%) scale(0.2)', opacity: 0, offset: 0.4 },
      { transform: 'translate(-50%, -50%) scale(0.35)', opacity: 1, offset: 0.45 },
      { transform: 'translate(-50%, -50%) scale(1)', opacity: 0, offset: 1 }
    ], { duration: 900, iterations: Infinity });
  };

  TutorialGuide.prototype._frame = function (p, scale, opacity, offset) {
    return { left: p.x / this.view.width * 100 + '%', top: p.y / this.view.height * 100 + '%',
      transform: 'translate(-22%, -6%) scale(' + scale + ')', opacity: opacity, offset: offset };
  };

  TutorialGuide.prototype._playHand = function (frames, ms) {
    this._hand.style.display = 'block';
    this._handAnim = this._hand.animate(frames, { duration: ms, iterations: Infinity });
  };

  TutorialGuide.prototype._stopHand = function () {
    if (this._handAnim) this._handAnim.cancel();
    this._handAnim = null;
    this._hand.style.display = 'none';
    if (this._rippleAnim) this._rippleAnim.cancel();
    this._rippleAnim = null;
    this._ripple.style.display = 'none';
    this._trail.setAttribute('points', '');
    for (var i = 0; i < this._keyAnims.length; i++) this._keyAnims[i].cancel();
    this._keyAnims.length = 0;
    this._keys.textContent = '';
  };

  // 사람이 긋기 편한 순서: 위에서 아래로, 같은 줄이면 왼쪽에서 오른쪽으로 (2027-01-01 사용자 결정)
  var READ_ORDER = [7, 8, 9, 4, 5, 6, 1, 2, 3];

  // 무리 대형(순서 없는 노드 묶음)을 한 번에 이을 수 있는 가장 짧은 순서. 길이가 같으면 READ_ORDER가 앞선 쪽. 대형에 없는 노드는 지나지 않는다
  TutorialGuide.traceOrder = function (set) {
    var nodes = READ_ORDER.filter(function (n) { return set.indexOf(n) >= 0; });
    var best = null;
    var bestLen = Infinity;
    var order = [];
    function dist(a, b) {
      var dx = (a - 1) % 3 - (b - 1) % 3;
      var dy = ((a - 1) / 3 | 0) - ((b - 1) / 3 | 0);
      return Math.sqrt(dx * dx + dy * dy);
    }
    function dfs(len) {
      if (len >= bestLen - 1e-9) return; // 길이가 같으면 먼저 찾은 순서를 쓴다
      if (order.length === set.length) {
        best = order.slice();
        bestLen = len;
        return;
      }
      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        if (order.indexOf(n) >= 0) continue;
        var step = 0;
        if (order.length > 0) {
          var last = order[order.length - 1];
          var mid = POF.PatternGrid.middleOf(last, n);
          if (mid !== 0 && order.indexOf(mid) < 0) continue; // 건너뛴 노드도 함께 이어지므로 먼저 지난 노드만 넘는다
          step = dist(last, n);
        }
        order.push(n);
        dfs(len + step);
        order.pop();
      }
    }
    dfs(0);
    return best || set.slice();
  };

  POF.TutorialGuide = TutorialGuide;
})(window.POF = window.POF || {});
