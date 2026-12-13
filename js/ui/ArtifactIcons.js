// 아티팩트 아이콘 (코드로 그린 단순 SVG 실루엣, 등급 색으로 칠한다)
// 2026-12-13 사용자 결정: 이미지 생성 대신 간단한 아이콘으로 하고 등급별로 색만 다르게.
// Asset Bridge Protocol의 임의 대체재 금지 규칙에 대한 사용자 승인 예외 (docs/art_style_guide.md 1.2.1).
// 메뉴 화면을 만들 때만 호출한다 (프레임 루프에서 쓰지 않음).
(function (POF) {
  'use strict';

  var LINE = '#1B1530';   // 외곽선
  var SILVER = '#E3E8F2'; // 칼날
  var LIGHT = '#FFE9A0';  // 빛 (랜턴 유리, 반짝임)

  // 4방향 반짝임 별 경로 (중심 x, y, 반지름 r)
  function sparkle(x, y, r) {
    var k = r * 0.3;
    return 'M' + x + ' ' + (y - r) + 'L' + (x + k) + ' ' + (y - k) + 'L' + (x + r) + ' ' + y + 'L' + (x + k) + ' ' + (y + k) +
      'L' + x + ' ' + (y + r) + 'L' + (x - k) + ' ' + (y + k) + 'L' + (x - r) + ' ' + y + 'L' + (x - k) + ' ' + (y - k) + 'Z';
  }

  var SHAPES = {
    crown: function (c) {
      return '<path d="M10 46 L8 20 L22 32 L32 11 L42 32 L56 20 L54 46 Z" fill="' + c + '"/>' +
        '<rect x="9" y="45" width="46" height="9" rx="2" fill="' + c + '"/>' +
        '<circle cx="8" cy="19" r="3.5" fill="' + LIGHT + '"/><circle cx="32" cy="10" r="3.5" fill="' + LIGHT + '"/>' +
        '<circle cx="56" cy="19" r="3.5" fill="' + LIGHT + '"/><circle cx="32" cy="49.5" r="3" fill="#FFFFFF" opacity="0.85"/>' +
        '<circle cx="20" cy="49.5" r="2" fill="#FFFFFF" opacity="0.6"/><circle cx="44" cy="49.5" r="2" fill="#FFFFFF" opacity="0.6"/>';
    },
    sword: function (c) {
      return '<path d="M32 3 L37.5 11 L37.5 40 L26.5 40 L26.5 11 Z" fill="' + SILVER + '"/>' +
        '<path d="M32 9 L32 38" stroke="#9AA3B5" stroke-width="2" fill="none"/>' +
        '<rect x="15" y="39" width="34" height="7" rx="3.5" fill="' + c + '"/>' +
        '<rect x="28.5" y="46" width="7" height="10" fill="#6B4527"/>' +
        '<circle cx="32" cy="59" r="4.5" fill="' + c + '"/><circle cx="32" cy="42.5" r="2.5" fill="' + LIGHT + '"/>';
    },
    pendant: function (c) {
      return '<path d="M13 5 Q32 30 51 5" fill="none" stroke="' + c + '" stroke-width="3.5"/>' +
        '<circle cx="32" cy="24" r="3.5" fill="none"/>' +
        '<path d="M32 27 C44 38 47 46 41 53 C37 58 27 58 23 53 C17 46 20 38 32 27 Z" fill="' + c + '"/>' +
        '<ellipse cx="27.5" cy="44" rx="3" ry="5.5" fill="#FFFFFF" opacity="0.6"/>';
    },
    pouch: function (c) {
      return '<path d="M22 21 C9 31 10 57 32 58 C54 57 55 31 42 21 Z" fill="' + c + '"/>' +
        '<path d="M22 21 L42 21 L47 11 L17 11 Z" fill="' + c + '"/>' +
        '<rect x="19" y="18" width="26" height="6" rx="3" fill="' + LIGHT + '"/>' +
        '<path d="' + sparkle(52, 9, 6) + '" fill="' + LIGHT + '"/><path d="' + sparkle(10, 34, 4.5) + '" fill="' + LIGHT + '"/>' +
        '<path d="' + sparkle(32, 41, 5) + '" fill="#FFFFFF" opacity="0.8" stroke="none"/>';
    },
    lantern: function (c) {
      return '<circle cx="32" cy="8" r="4.5" fill="none"/>' +
        '<path d="M19 21 L32 12 L45 21 Z" fill="' + c + '"/>' +
        '<rect x="21" y="21" width="22" height="27" rx="4" fill="' + LIGHT + '"/>' +
        '<circle cx="32" cy="34" r="6" fill="#FFFBE6" stroke="none"/>' +
        '<path d="M27 21 L27 48 M37 21 L37 48" stroke="' + c + '" stroke-width="2.5" fill="none"/>' +
        '<rect x="17" y="47" width="30" height="7" rx="2" fill="' + c + '"/>';
    }
  };

  // SVG 문자열 (id: 아티팩트 슬롯 아이디, color: 등급 색)
  POF.ArtifactIcons = {
    svg: function (id, color) {
      var shape = SHAPES[id];
      return '<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" stroke="' + LINE +
        '" stroke-width="2.5" stroke-linejoin="round">' + (shape ? shape(color) : '') + '</svg>';
    }
  };
})(window.POF = window.POF || {});
