// 도움말 창 내용 만들기 (기획서 3.1). 내용은 config/help.js, 창 열고 닫기는 MenuUI가 맡는다.
// 예시 그림은 SVG 애니메이션이라 게임 루프와 무관하게 창이 열려 있는 동안만 움직인다.
(function (POF) {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';
  var STEP = 60;       // 노드 간격
  var PAD = 38;        // 그림 가장자리 여백
  var SIZE = STEP * 2 + PAD * 2;
  var DRAW_TO = 0.55;  // 한 바퀴 중 선 긋기가 끝나는 시점
  var DRAW_FROM = 0.1;
  var START_COLORS = '#FF4D4D;#FFB84D;#F4FF4D;#4DFF88;#4DC8FF;#B34DFF;#FF4D4D'; // 전투 화면의 무지개색 순환

  function nodeX(n) { return PAD + ((n - 1) % 3) * STEP; }
  function nodeY(n) { return PAD + (2 - Math.floor((n - 1) / 3)) * STEP; }

  function svg(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) if (attrs.hasOwnProperty(k)) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  function el(tag, cls, text, parent) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }

  function animate(parent, attr, values, times, sec) {
    svg('animate', { attributeName: attr, values: values, keyTimes: times, dur: sec + 's', repeatCount: 'indefinite' }, parent);
  }

  function pathD(nodes) {
    var d = '';
    for (var i = 0; i < nodes.length; i++) d += (i ? ' L' : 'M') + nodeX(nodes[i]) + ' ' + nodeY(nodes[i]);
    return d;
  }

  function pathLength(nodes) {
    var len = 0;
    for (var i = 1; i < nodes.length; i++) {
      var dx = nodeX(nodes[i]) - nodeX(nodes[i - 1]);
      var dy = nodeY(nodes[i]) - nodeY(nodes[i - 1]);
      len += Math.sqrt(dx * dx + dy * dy);
    }
    return len;
  }

  // 손가락 표시: 이동 경로를 따라 움직인 뒤 끝에서 머문다
  function finger(root, d, sec, keepOn) {
    var f = svg('circle', { r: 11, class: 'help-finger' }, root);
    svg('animateMotion', { path: d, dur: sec + 's', repeatCount: 'indefinite', calcMode: 'linear',
      keyPoints: '0;0;1;1', keyTimes: '0;' + DRAW_FROM + ';' + DRAW_TO + ';1' }, f);
    animate(f, 'opacity', keepOn ? '1;1;1;1;0' : '1;1;1;0;0', keepOn ? '0;0.1;0.5;0.95;1' : '0;0.1;0.6;0.75;1', sec);
  }

  // 보스 시작 지점: 전투 화면처럼 색이 바뀌며 맥동하는 고리 (FieldRenderer._drawBossMarkers)
  function startRing(root, n) {
    var ring = svg('circle', { cx: nodeX(n), cy: nodeY(n), r: 24, class: 'help-start' }, root);
    animate(ring, 'r', '23;27;23', '0;0.5;1', 1);
    animate(ring, 'stroke', START_COLORS, '0;0.17;0.33;0.5;0.67;0.83;1', 2);
  }

  // 키 누름 표시: 선이 닿는 순서대로 그 자리의 키가 눌린다 (누르고 있기는 마지막 키가 눌린 채 남는다)
  function keyPresses(root, demo, sec) {
    var len = pathLength(demo.path);
    for (var i = 0; i < demo.path.length; i++) {
      var n = demo.path[i];
      var at = DRAW_FROM + (DRAW_TO - DRAW_FROM) * pathLength(demo.path.slice(0, i + 1)) / len;
      var end = demo.hold && i === demo.path.length - 1 ? 0.95 : at + 0.1;
      var key = svg('circle', { cx: nodeX(n), cy: nodeY(n), r: 21, class: 'help-press', opacity: 0 }, root);
      svg('animate', { attributeName: 'opacity', values: '0;1;0;0', keyTimes: '0;' + at + ';' + end + ';1', calcMode: 'discrete',
        dur: sec + 's', repeatCount: 'indefinite' }, key);
    }
  }

  function buildDemo(demo, cfg, labels) {
    var wrap = el('div', 'help-demo');
    var root = svg('svg', { viewBox: '0 0 ' + SIZE + ' ' + SIZE }, wrap);
    var sec = demo.hold ? cfg.drawSec * 1.5 : cfg.drawSec;
    var n, i;
    if (demo.track) svg('path', { d: pathD(demo.track), class: 'help-track' }, root);
    for (n = 1; n <= 9; n++) {
      var on = demo.track && demo.track.indexOf(n) >= 0;
      svg('circle', { cx: nodeX(n), cy: nodeY(n), r: demo.labels ? 19 : 15, class: 'help-node' + (on ? ' on' : '') }, root);
    }
    if (demo.track) startRing(root, demo.track[0]);
    if (demo.track) startRing(root, demo.track[demo.track.length - 1]);
    if (demo.monsters) {
      for (i = 0; i < demo.monsters.length; i++) {
        svg('image', { href: cfg.monsterImage, x: nodeX(demo.monsters[i]) - 25, y: nodeY(demo.monsters[i]) - 27, width: 50, height: 50 }, root);
      }
    }
    if (demo.path) {
      var len = pathLength(demo.path);
      var line = svg('path', { d: pathD(demo.path), class: 'help-line', 'stroke-dasharray': len + ' ' + len }, root);
      animate(line, 'stroke-dashoffset', len + ';' + len + ';0;0', '0;' + DRAW_FROM + ';' + DRAW_TO + ';1', sec);
    }
    if (demo.labels) {
      if (demo.path) keyPresses(root, demo, sec);
      for (n = 1; n <= 9; n++) {
        svg('text', { x: nodeX(n), y: nodeY(n) + 6, class: 'help-key' }, root).textContent = labels.digit[n] + ' ' + labels.letter[n];
      }
    }
    if (demo.hold) {
      var last = demo.path[demo.path.length - 1];
      var c = 2 * Math.PI * 25;
      var ring = svg('circle', { cx: nodeX(last), cy: nodeY(last), r: 25, class: 'help-ring', 'stroke-dasharray': c + ' ' + c,
        transform: 'rotate(-90 ' + nodeX(last) + ' ' + nodeY(last) + ')' }, root);
      animate(ring, 'stroke-dashoffset', c + ';' + c + ';0;0', '0;' + DRAW_TO + ';0.95;1', sec);
    }
    if (demo.path && !demo.labels) finger(root, pathD(demo.path), sec, demo.hold);
    if (demo.taps) {
      // 여러 자리를 번갈아 빠르게 두드린다
      for (i = 0; i < demo.taps.length; i++) {
        var at = i / demo.taps.length;
        var end = (i + 1) / demo.taps.length;
        var hit = svg('circle', { cx: nodeX(demo.taps[i]), cy: nodeY(demo.taps[i]), r: 11, class: 'help-finger', opacity: 0 }, root);
        svg('animate', { attributeName: 'opacity', values: '0;1;0;0', keyTimes: '0;' + at + ';' + end + ';1', calcMode: 'discrete',
          dur: sec / 2 + 's', repeatCount: 'indefinite' }, hit);
      }
      svg('text', { x: SIZE / 2, y: PAD + STEP / 2 + 6, class: 'help-key' }, root).textContent = 'TOUCH!';
    }
    if (demo.tapSide !== undefined) {
      // 판 양옆의 동료 게이지: 누를 쪽은 가득 차서 빛나고, 손가락이 눌렀다 뗀다
      for (i = 0; i < 2; i++) {
        var gx = i === 0 ? 5 : SIZE - 19;
        var ready = i === demo.tapSide;
        svg('rect', { x: gx, y: 12, width: 14, height: SIZE - 24, rx: 4, class: 'help-gauge' }, root);
        var fillH = (SIZE - 24) * (ready ? 1 : 0.35);
        var bar = svg('rect', { x: gx, y: SIZE - 12 - fillH, width: 14, height: fillH, rx: 4, class: 'help-gauge-fill' }, root);
        if (ready) {
          animate(bar, 'opacity', '1;0.6;1;0;0;1', '0;0.2;0.4;0.45;0.9;1', sec);
          var tap = svg('circle', { cx: gx + 7, cy: SIZE / 2, r: 11, class: 'help-finger' }, root);
          animate(tap, 'r', '18;18;11;18;18', '0;0.25;0.4;0.55;1', sec);
          animate(tap, 'opacity', '0;0;1;0;0', '0;0.2;0.4;0.6;1', sec);
        }
      }
    }
    if (demo.caption) el('div', 'help-caption', demo.caption, wrap);
    return wrap;
  }

  // 밸런스 값 끼워 넣기
  function fill(text, vars) {
    return text.replace(/\{(\w+)\}/g, function (all, key) { return vars[key] !== undefined ? vars[key] : all; });
  }

  // 탭 하나의 내용. opts: { labels: 노드별 키 표시, vars: { hold, miss, lock } }
  function buildTab(tab, cfg, opts) {
    var box = el('div', 'help-body');
    for (var b = 0; b < tab.blocks.length; b++) {
      var block = tab.blocks[b];
      var sec = el('div', 'help-block', '', box);
      el('div', 'help-title', block.title, sec);
      var i;
      if (block.demos) {
        var row = el('div', 'help-demos', '', sec);
        for (i = 0; i < block.demos.length; i++) row.appendChild(buildDemo(block.demos[i], cfg, opts.labels));
      }
      if (block.keys) {
        var table = el('div', 'help-keys', '', sec);
        for (i = 0; i < block.keys.length; i++) {
          for (var k = 0; k < block.keys[i].length; k++) {
            el('div', i > 0 && k > 0 ? 'help-cap' : 'help-head', block.keys[i][k], table);
          }
        }
      }
      var list = el('ul', '', '', sec);
      for (i = 0; i < block.lines.length; i++) el('li', '', fill(block.lines[i], opts.vars), list);
    }
    return box;
  }

  // 처음 열 탭: 터치 기기면 터치 조작, 아니면 PC 조작
  function defaultTab(cfg) {
    var touch = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    for (var i = 0; i < cfg.tabs.length; i++) if (cfg.tabs[i].id === (touch ? 'touch' : 'pc')) return i;
    return 0;
  }

  POF.HelpWindow = { buildTab: buildTab, defaultTab: defaultTab, fill: fill };
})(window.POF = window.POF || {});
