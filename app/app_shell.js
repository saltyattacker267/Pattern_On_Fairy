// 안드로이드 앱에서만 쓰는 뒤로 가기 버튼 처리 (app_build.py가 게임 폴더에 넣는다. PC와 HTML에서는 아무것도 하지 않는다)
// - 창이 열려 있으면 닫기, 전투 중이면 일시정지, 메뉴 화면이면 로비로, 로비·타이틀이면 한 번 더 눌러 종료
(function () {
  'use strict';

  var cap = window.Capacitor;
  var App = cap && cap.isNativePlatform && cap.isNativePlatform() && cap.Plugins && cap.Plugins.App;
  if (!App) return;

  var EXIT_MS = 2000;
  var CLOSE_TEXTS = ['닫기', '취소', '진행']; // 뒤로 가기로 눌러도 되는 버튼. 확인·판매처럼 결정하는 버튼은 누르지 않는다
  var lastBack = 0;
  var toast = document.createElement('div');
  toast.textContent = '한 번 더 누르면 종료됩니다';
  toast.style.cssText = 'position:fixed;left:50%;bottom:14%;transform:translateX(-50%);padding:10px 18px;border-radius:20px;' +
    'background:rgba(0,0,0,0.82);color:#fff;font-size:14px;white-space:nowrap;pointer-events:none;z-index:99;display:none';
  document.body.appendChild(toast);

  function shown(e) {
    return !!e && e.offsetParent !== null;
  }

  function onBack() {
    var modal = document.querySelector('#ui .ui-modal:not(.hidden)');
    if (modal) {
      var buttons = modal.querySelectorAll('button');
      for (var i = 0; i < buttons.length; i++) {
        if (CLOSE_TEXTS.indexOf(buttons[i].textContent.trim()) >= 0) {
          buttons[i].click();
          return;
        }
      }
      return;
    }
    if (document.querySelector('#ui .ui-layer.ui-battle')) {
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' })); // 전투 중 Esc = 일시정지 (main.js)
      return;
    }
    var home = document.querySelector('#ui .ui-home');
    if (shown(home)) {
      home.click();
      return;
    }
    var now = Date.now();
    if (now - lastBack < EXIT_MS) {
      App.exitApp();
      return;
    }
    lastBack = now;
    toast.style.display = 'block';
    setTimeout(function () { toast.style.display = 'none'; }, EXIT_MS);
  }

  App.addListener('backButton', onBack);
})();
