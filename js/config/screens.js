// 초기 화면과 로비의 배경·연출 데이터 (2026-12-29 사용자 요청)
(function (POF) {
  'use strict';

  POF.Screens = {
    logo: 'assets/ui/logo.png',               // logo_bake.py로 굽는다
    pressStart: 'assets/ui/press_start.png',
    leaveSec: 0.7,                            // 초기 화면을 누른 뒤 다음 화면까지 밝아지는 시간
    // 화면별 배경과 떠다니는 입자. 입자 값은 [임시값]
    // count: 개수, size·vx·vy·life: [최소, 최대] (논리 좌표 px, px/초, 초), sway: 좌우 흔들림 폭, colors: 섞어 쓰는 색, from: 나타나는 높이 구간 (0 위 ~ 1 아래)
    title: {
      bg: 'assets/backgrounds/bg_title.png',
      layers: [
        // 정원에서 떠오르는 반딧불
        { count: 26, size: [5, 13], vx: [-8, 8], vy: [-26, -9], life: [4, 8], sway: 16, from: [0.55, 1], colors: ['#FFF3A6', '#FFD86B', '#D8FF9E'] },
        // 하늘에서 반짝이는 별가루
        { count: 22, size: [3, 7], vx: [0, 0], vy: [-2, 2], life: [1.6, 3.6], sway: 0, from: [0, 0.42], colors: ['#FFFFFF', '#CFE0FF'] }
      ]
    },
    lobby: {
      bg: 'assets/backgrounds/bg_lobby.png',
      layers: [
        // 회오리에서 흩어져 떠오르는 공허의 빛
        { count: 30, size: [4, 12], vx: [-16, 16], vy: [-42, -14], life: [3, 6], sway: 22, from: [0.35, 0.95], colors: ['#C79BFF', '#8E5BFF', '#E9D6FF'] },
        // 주인공 둘레의 요정 가루
        { count: 14, size: [3, 8], vx: [-6, 6], vy: [-14, -4], life: [2.5, 5], sway: 10, from: [0.25, 0.75], colors: ['#BFEFFF', '#FFE9A8'] }
      ]
    }
  };
})(window.POF = window.POF || {});
