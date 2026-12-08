const { app, BrowserWindow, Tray, Menu, nativeImage, screen, ipcMain, dialog, Notification } = require('electron');
const path = require('path');

let win, tray;
let collapsed = false;
const WIDTH = 380, COLLAPSED_H = 48;

if (!app.requestSingleInstanceLock()) app.quit();
function showWin() { if (!win) return; win.setSkipTaskbar(false); if (win.isMinimized()) win.restore(); win.show(); win.focus(); }
function hideWin() { if (!win) return; win.hide(); win.setSkipTaskbar(true); }
app.on('second-instance', () => showWin());

function makeIcon() {
  const s = 32, buf = Buffer.alloc(s * s * 4);
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    const i = (y * s + x) * 4;
    const inCircle = (x - 15.5) ** 2 + (y - 15.5) ** 2 < 15 ** 2;
    // check mark
    const check = Math.abs((y - 22) + (x - 9)) < 2.2 && x >= 8 && x <= 14 && y >= 16 ||
                  Math.abs((y - 22) - (x - 14) * -1.6) < 2.2 && x >= 13 && x <= 24 && y <= 23 && y >= 9;
    const c = inCircle ? (check ? [255, 255, 255] : [99, 102, 241]) : null;
    buf[i] = c ? c[2] : 0; buf[i + 1] = c ? c[1] : 0; buf[i + 2] = c ? c[0] : 0; buf[i + 3] = c ? 255 : 0;
  }
  return nativeImage.createFromBitmap(buf, { width: s, height: s });
}

const fs = require('fs');
const stateFile = () => path.join(app.getPath('userData'), 'window.json');
let expanded = null; // tamanho/posição escolhidos pelo usuário (janela expandida)

function loadState() { try { return JSON.parse(fs.readFileSync(stateFile(), 'utf8')); } catch { return null; } }
function saveState() { if (expanded) try { fs.writeFileSync(stateFile(), JSON.stringify(expanded)); } catch {} }

function defaultBounds() {
  const wa = screen.getPrimaryDisplay().workArea;
  return { x: wa.x + wa.width - WIDTH - 12, y: wa.y + 12, width: WIDTH, height: Math.min(wa.height - 24, 720) };
}
function onScreen(r) {
  return screen.getAllDisplays().some(d => {
    const w = d.workArea;
    return r.x + 60 < w.x + w.width && r.x + r.width - 60 > w.x && r.y >= w.y - 10 && r.y + 40 < w.y + w.height;
  });
}

function createWindow() {
  const st = loadState();
  expanded = st && onScreen(st) ? st : defaultBounds();
  win = new BrowserWindow({
    ...expanded, minWidth: 300, minHeight: 300, frame: false, transparent: false, backgroundColor: '#111827',
    resizable: true, skipTaskbar: true, show: false, thickFrame: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, backgroundThrottling: false, autoplayPolicy: 'no-user-gesture-required' }
  });
  win.loadFile(path.join(__dirname, 'index.html'));
  win.once('ready-to-show', () => showWin());
  const remember = () => { if (!collapsed && !win.isMinimized()) { expanded = win.getBounds(); saveState(); } };
  win.on('resized', remember);
  win.on('moved', () => { if (collapsed) { const p = win.getBounds(); expanded = { ...expanded, x: p.x, y: p.y }; saveState(); } else remember(); });
  win.on('close', (e) => { if (!app.isQuiting) { e.preventDefault(); hideWin(); } });
}

function setCollapsed(v) {
  collapsed = v;
  if (v) {
    expanded = win.getBounds();
    win.setMinimumSize(300, COLLAPSED_H);
    win.setBounds({ ...expanded, height: COLLAPSED_H });
    win.setResizable(true);
  } else {
    win.setMinimumSize(300, 300);
    win.setBounds(expanded);
  }
}

app.whenReady().then(() => {
  app.setAppUserModelId('com.trabalho.todowidget');
  const ses = require('electron').session.defaultSession;
  ses.setPermissionRequestHandler((_, perm, cb) => cb(perm === 'media'));
  ses.setPermissionCheckHandler((_, perm) => perm === 'media');
  createWindow();
  setupUpdater();
  tray = new Tray(makeIcon());
  tray.setToolTip('Minhas Tarefas');
  const toggle = () => (win.isVisible() ? hideWin() : showWin());
  tray.on('click', toggle);
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: `Minhas Tarefas v${app.getVersion()}`, enabled: false },
    { label: 'Mostrar / Ocultar', click: toggle },
    { label: 'Verificar atualizações', click: () => checkUpdates(true) },
    { label: 'Sempre no topo', type: 'checkbox', checked: false, click: (m) => win.setAlwaysOnTop(m.checked) },
    { type: 'separator' },
    { label: 'Sair', click: () => { app.isQuiting = true; app.quit(); } }
  ]));
});

// ---- atualização automática (GitHub Releases)
let manualCheck = false;
function setupUpdater() {
  if (!app.isPackaged) return;
  const { autoUpdater } = require('electron-updater');
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.on('update-downloaded', (info) => {
    const r = dialog.showMessageBoxSync(win, {
      type: 'info', buttons: ['Reiniciar e atualizar', 'Depois'], defaultId: 0, cancelId: 1,
      title: 'Atualização disponível', message: `A versão ${info.version} foi baixada.`,
      detail: 'Reinicie o aplicativo para instalar. Se preferir, ela será instalada quando você fechar o app.'
    });
    if (r === 0) { app.isQuiting = true; autoUpdater.quitAndInstall(); }
  });
  autoUpdater.on('update-not-available', () => {
    if (manualCheck) dialog.showMessageBox({ type: 'info', message: 'Você já está na versão mais recente.' });
    manualCheck = false;
  });
  autoUpdater.on('error', (e) => {
    if (manualCheck) dialog.showMessageBox({ type: 'warning', message: 'Não foi possível verificar atualizações.', detail: String(e && e.message || e) });
    manualCheck = false;
  });
  checkUpdates.run = () => autoUpdater.checkForUpdates().catch(() => {});
  setTimeout(checkUpdates.run, 15000);
  setInterval(checkUpdates.run, 6 * 3600 * 1000);
}
function checkUpdates(manual) {
  if (!app.isPackaged) { if (manual) dialog.showMessageBox({ message: 'Atualizações só funcionam no app instalado.' }); return; }
  manualCheck = !!manual; checkUpdates.run && checkUpdates.run();
}

ipcMain.on('set-collapsed', (_, v) => setCollapsed(v));
ipcMain.on('notify', (_, { title, body }) => {
  if (!Notification.isSupported()) return;
  const n = new Notification({ title: String(title).slice(0, 120), body: String(body).slice(0, 240), silent: true });
  n.on('click', () => showWin());
  n.show();
});
ipcMain.on('expand', () => { if (!win.isVisible()) return; if (collapsed) setCollapsed(false); });
ipcMain.on('hide', () => hideWin());
app.on('before-quit', () => { app.isQuiting = true; });
app.on('window-all-closed', (e) => e.preventDefault());
