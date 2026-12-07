const {
  app,
  BrowserWindow,
  ipcMain,
  protocol,
  net,
  screen,
  session,
  systemPreferences,
} = require('electron');
const path = require('path');
const { pathToFileURL } = require('url');
const fs = require('fs');

const DIST_DIR = path.join(__dirname, '..', 'dist');
const WINDOW_ICON_PATH = path.join(__dirname, 'icon.png');

// Register secure custom protocol so React Router paths (/, /studio, /prompter)
// and WebCodecs / getUserMedia / localStorage run identically to HTTPS.
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'app',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
      stream: true,
    },
  },
]);

let mainWindow = null;
let contentProtectionEnabled = true;
let alwaysOnTopEnabled = false;
let compactModeEnabled = false;
let previousBounds = null;

function getWindowState() {
  return {
    isDesktopApp: true,
    platform: process.platform,
    contentProtection: contentProtectionEnabled,
    alwaysOnTop: alwaysOnTopEnabled,
    compactMode: compactModeEnabled,
  };
}

function broadcastState() {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('desktop:state-changed', getWindowState());
  }
}

function registerAppProtocol() {
  protocol.handle('app', async (request) => {
    const reqUrl = new URL(request.url);
    let pathname = decodeURIComponent(reqUrl.pathname || '/');
    if (pathname === '/') pathname = '/index.html';

    const resolvedPath = path.normalize(path.join(DIST_DIR, pathname));
    const insideDist =
      resolvedPath === DIST_DIR || resolvedPath.startsWith(DIST_DIR + path.sep);

    let targetFile = path.join(DIST_DIR, 'index.html');
    if (insideDist && fs.existsSync(resolvedPath) && fs.statSync(resolvedPath).isFile()) {
      targetFile = resolvedPath;
    }

    const response = await net.fetch(pathToFileURL(targetFile).toString());
    const headers = new Headers(response.headers);
    headers.set('Cross-Origin-Opener-Policy', 'same-origin');
    headers.set('Cross-Origin-Embedder-Policy', 'require-corp');
    headers.set('Permissions-Policy', 'camera=(self), microphone=(self)');

    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  });
}

async function setupMediaPermissions() {
  session.defaultSession.setPermissionRequestHandler((_webContents, permission, callback) => {
    if (permission === 'media' || permission === 'mediaKeySystem') {
      if (process.platform === 'darwin') {
        Promise.all([
          systemPreferences.askForMediaAccess('camera').catch(() => false),
          systemPreferences.askForMediaAccess('microphone').catch(() => false),
        ])
          .then(([camOk]) => callback(Boolean(camOk)))
          .catch(() => callback(false));
        return;
      }
      callback(true);
      return;
    }
    callback(false);
  });

  session.defaultSession.setPermissionCheckHandler((_webContents, permission) => {
    return permission === 'media' || permission === 'mediaKeySystem';
  });
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 420,
    minHeight: 240,
    icon: fs.existsSync(WINDOW_ICON_PATH) ? WINDOW_ICON_PATH : undefined,
    backgroundColor: '#11100E',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  // Hide from screen-sharing apps (macOS NSWindow.sharingType = .none, Windows WDA_EXCLUDEFROMCAPTURE)
  mainWindow.setContentProtection(contentProtectionEnabled);

  if (process.platform === 'darwin') {
    mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  }

  const startUrl = process.env.ELECTRON_START_URL;
  if (startUrl) {
    void mainWindow.loadURL(startUrl);
  } else {
    void mainWindow.loadURL('app://teleprompter.local/');
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

ipcMain.handle('desktop:get-state', () => getWindowState());

ipcMain.handle('desktop:set-content-protection', (_event, enabled) => {
  contentProtectionEnabled = Boolean(enabled);
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.setContentProtection(contentProtectionEnabled);
  }
  broadcastState();
  return contentProtectionEnabled;
});

ipcMain.handle('desktop:set-always-on-top', (_event, enabled) => {
  alwaysOnTopEnabled = Boolean(enabled);
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.setAlwaysOnTop(alwaysOnTopEnabled, 'floating');
  }
  broadcastState();
  return alwaysOnTopEnabled;
});

ipcMain.handle('desktop:set-compact-mode', (_event, compact) => {
  compactModeEnabled = Boolean(compact);
  if (mainWindow && !mainWindow.isDestroyed()) {
    if (compactModeEnabled) {
      previousBounds = mainWindow.getBounds();
      const display = screen.getDisplayNearestPoint(mainWindow.getBounds());
      const workArea = display.workArea;
      const width = Math.min(700, workArea.width - 32);
      const height = 290;
      const x = Math.round(workArea.x + (workArea.width - width) / 2);
      const y = workArea.y + 12;
      mainWindow.setBounds({ x, y, width, height }, true);
    } else if (previousBounds) {
      mainWindow.setBounds(previousBounds, true);
      previousBounds = null;
    } else {
      mainWindow.setSize(1200, 800, true);
      mainWindow.center();
    }
  }
  broadcastState();
  return compactModeEnabled;
});

app.whenReady().then(async () => {
  if (process.platform === 'darwin' && app.dock && fs.existsSync(WINDOW_ICON_PATH)) {
    app.dock.setIcon(WINDOW_ICON_PATH);
  }
  registerAppProtocol();
  await setupMediaPermissions();
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
