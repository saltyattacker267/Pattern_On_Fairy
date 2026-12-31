// 전투 상태 아이콘: 칼(공격력 버프) / 방패(방어력 버프) / 깨진 방패(적이 받는 피해 증가) / 녹십자(회복) (2026-12-28 사용자 요청)
// 처음 한 번만 그려 두고 이후에는 이미지처럼 쓴다. 캔버스를 만들 수 없으면 null
(function (POF) {
  'use strict';

  var SIZE = 96; // 그려 두는 크기 (px), 좌표는 가운데가 0,0
  var OUTLINE = '#14101E';

  function icon(draw) {
    if (typeof document === 'undefined') return null;
    var c = document.createElement('canvas');
    if (!c.getContext) return null;
    c.width = SIZE;
    c.height = SIZE;
    var g = c.getContext('2d');
    if (!g) return null;
    g.translate(SIZE / 2, SIZE / 2);
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.strokeStyle = OUTLINE;
    draw(g);
    return c;
  }

  function shape(g, pts, fill, line) {
    g.beginPath();
    for (var i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
    g.closePath();
    g.fillStyle = fill;
    if (line) {
      g.lineWidth = line;
      g.stroke();
    }
    g.fill();
  }

  function drawSword(g) {
    g.rotate(Math.PI / 4);
    shape(g, [0, -46, 9, -32, 9, 14, -9, 14, -9, -32], '#DDE6F2', 8);
    shape(g, [0, -46, 9, -32, 9, 14, 0, 14], '#93A3BC', 0);
    shape(g, [-22, 13, 22, 13, 18, 22, -18, 22], '#F2B53A', 8);
    shape(g, [-5, 22, 5, 22, 5, 38, -5, 38], '#8A3B22', 8);
    g.beginPath();
    g.arc(0, 40, 6, 0, Math.PI * 2);
    g.fillStyle = '#F2B53A';
    g.lineWidth = 6;
    g.stroke();
    g.fill();
  }

  function shieldPath(g, s) {
    g.beginPath();
    g.moveTo(0, -40 * s);
    g.quadraticCurveTo(18 * s, -30 * s, 34 * s, -30 * s);
    g.quadraticCurveTo(36 * s, 18 * s, 0, 42 * s);
    g.quadraticCurveTo(-36 * s, 18 * s, -34 * s, -30 * s);
    g.quadraticCurveTo(-18 * s, -30 * s, 0, -40 * s);
    g.closePath();
  }

  function drawShield(g) {
    shieldPath(g, 1);
    g.lineWidth = 8;
    g.stroke();
    g.fillStyle = '#E2B44A';
    g.fill();
    shieldPath(g, 0.76);
    g.fillStyle = '#5C8FD6';
    g.fill();
    g.save();
    g.clip();
    g.fillStyle = '#8FBAF2'; // 왼쪽 절반은 밝게
    g.fillRect(-40, -40, 40, 90);
    g.restore();
  }

  function drawBroken(g) {
    shieldPath(g, 1);
    g.lineWidth = 8;
    g.stroke();
    g.fillStyle = '#8C93A6';
    g.fill();
    shieldPath(g, 0.76);
    g.fillStyle = '#C9335E';
    g.fill();
    g.beginPath(); // 위에서 아래로 갈라진 금
    g.moveTo(4, -40);
    g.lineTo(-8, -16);
    g.lineTo(9, -3);
    g.lineTo(-7, 16);
    g.lineTo(1, 42);
    g.lineWidth = 9;
    g.stroke();
  }

  function drawCross(g) {
    var pts = [-13, -38, 13, -38, 13, -13, 38, -13, 38, 13, 13, 13, 13, 38, -13, 38, -13, 13, -38, 13, -38, -13, -13, -13];
    shape(g, pts, '#3FD06A', 9);
    g.fillStyle = '#A6F5B8';
    g.fillRect(-9, -34, 7, 24);
    g.fillRect(-34, -9, 24, 7);
  }

  POF.StatusIcons = {
    create: function () {
      return { sword: icon(drawSword), shield: icon(drawShield), broken: icon(drawBroken), cross: icon(drawCross) };
    }
  };
})(window.POF = window.POF || {});
