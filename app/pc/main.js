// PC 실행 파일의 창 (Electron). 게임은 dist/www를 그대로 연다 (app_build.py로 만든다)
'use strict';

const { app, BrowserWindow, Menu, screen } = require('electron');
const path = require('path');

const GAME_W = 540; // 게임 화면 비율 9:16
const GAME_H = 960;
const www = app.isPackaged ? path.join(process.resourcesPath, 'www') : path.join(__dirname, '..', '..', 'dist', 'www');
let win = null;

// 한 번에 하나만 실행한다 (저장 데이터를 두 창이 함께 쓰지 않게)
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!win) return;
    if (win.isMinimized()) win.restore();
    win.focus();
  });
  app.whenReady().then(open);
}
app.on('window-all-closed', () => app.quit());

function open() {
  Menu.setApplicationMenu(null); // 새로고침·확대 단축키도 함께 없어진다
  const area = screen.getPrimaryDisplay().workAreaSize;
  const h = Math.round(Math.min(area.height - 60, 1280)); // 화면 안에 들어오는 가장 큰 크기
  win = new BrowserWindow({
    width: Math.round(h * GAME_W / GAME_H),
    height: h,
    useContentSize: true,
    minWidth: 300,
    minHeight: 480,
    center: true,
    backgroundColor: '#0B0B1A',
    icon: path.join(__dirname, 'icon.ico'),
    show: false,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, devTools: !app.isPackaged }
  });
  win.once('ready-to-show', () => win.show());
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') { // 전체 화면 전환
      win.setFullScreen(!win.isFullScreen());
      e.preventDefault();
    }
  });
  win.loadFile(path.join(www, 'index.html'));
}
