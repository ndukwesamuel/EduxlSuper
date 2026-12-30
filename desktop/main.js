// ─── EduXL Desktop — Electron main process ────────────────────────
// Hosts the Expo web build of the mobile app in a desktop window.
//
//   Production: serves the exported files in ./web over app://eduxl/
//   Development: --dev-url=http://localhost:8081 loads the Expo dev server
//                (hot reload, same as working on the phone app).
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');
const { app, BrowserWindow, Menu, net, protocol, shell } = require('electron');

const WEB_DIR = path.join(__dirname, 'web');
const APP_ORIGIN = 'app://eduxl';
const devUrl = process.argv.find((a) => a.startsWith('--dev-url='))?.split('=')[1];

// app:// behaves like https:// — persistent localStorage (login survives
// restarts), fetch/CORS to the API, and media streaming.
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'app',
    privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true },
  },
]);

function serveWebBuild() {
  protocol.handle('app', (request) => {
    const { pathname } = new URL(request.url);
    let filePath = path.normalize(path.join(WEB_DIR, decodeURIComponent(pathname)));
    if (!filePath.startsWith(WEB_DIR)) {
      return new Response('Not found', { status: 404 });
    }
    // Single-page app: anything that isn't a real file gets index.html.
    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      filePath = path.join(WEB_DIR, 'index.html');
    }
    return net.fetch(pathToFileURL(filePath).toString());
  });
}

function isAppUrl(url) {
  return url.startsWith(`${APP_ORIGIN}/`) || (devUrl && url.startsWith(devUrl));
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 832,
    minWidth: 960,
    minHeight: 640,
    title: 'EduXL',
    backgroundColor: '#F8FAFC',
    icon: path.join(__dirname, 'build', 'icon.png'),
    show: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  win.once('ready-to-show', () => win.show());

  // Links (Linking.openURL, target=_blank) open in the user's browser,
  // never inside the app window.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:|^mailto:/.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (event, url) => {
    if (!isAppUrl(url)) {
      event.preventDefault();
      if (/^https?:|^mailto:/.test(url)) shell.openExternal(url);
    }
  });

  win.loadURL(devUrl ?? `${APP_ORIGIN}/`);
  if (devUrl) win.webContents.openDevTools({ mode: 'detach' });
  return win;
}

// One EduXL window at a time; a second launch focuses the first.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const [win] = BrowserWindow.getAllWindows();
    if (win) {
      if (win.isMinimized()) win.restore();
      win.focus();
    }
  });

  app.whenReady().then(() => {
    if (process.platform === 'win32') app.setAppUserModelId('com.samheart.eduxl.desktop');
    if (!devUrl) serveWebBuild();
    Menu.setApplicationMenu(Menu.buildFromTemplate(menuTemplate()));
    createWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}

function menuTemplate() {
  const isMac = process.platform === 'darwin';
  return [
    ...(isMac ? [{ role: 'appMenu' }] : []),
    { role: 'fileMenu' },
    { role: 'editMenu' }, // copy/paste/select-all shortcuts in text fields
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
      ],
    },
    { role: 'windowMenu' },
  ];
}
