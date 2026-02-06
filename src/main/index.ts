import { app, BrowserWindow, ipcMain, net } from 'electron';
import path from 'node:path';
import { updateElectronApp } from 'update-electron-app';
import { PlaywrightEngine } from './playwright-engine';
import { saveScript, loadAllScripts, deleteScript } from './script-store';
import type { FlowStep, FlowScript } from '../renderer/types';

const engine = new PlaywrightEngine();

async function waitForDevServer(url: string, maxRetries = 30): Promise<boolean> {
  for (let i = 0; i < maxRetries; i++) {
    try {
      const response = await net.fetch(url, { method: 'HEAD' });
      if (response.ok) return true;
    } catch {
      // server not ready yet
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
}

const createWindow = async () => {
  const mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    show: false,
    titleBarStyle: 'hiddenInset',
    backgroundColor: '#0a0a0a',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  engine.setMainWindow(mainWindow);

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  if (MAIN_WINDOW_VITE_DEV_SERVER_URL) {
    // Vite dev server 준비 대기 (Node.js v18+ IPv6 이슈 대응)
    const urlVariants = [
      MAIN_WINDOW_VITE_DEV_SERVER_URL,
      MAIN_WINDOW_VITE_DEV_SERVER_URL.replace('localhost', '127.0.0.1'),
      MAIN_WINDOW_VITE_DEV_SERVER_URL.replace('localhost', '[::1]'),
    ];

    let loadedUrl = urlVariants[0];
    for (const url of urlVariants) {
      const ok = await waitForDevServer(url, 10);
      if (ok) {
        loadedUrl = url;
        break;
      }
    }

    console.log('[Webtorize] Loading dev server:', loadedUrl);
    mainWindow.loadURL(loadedUrl);
  } else {
    mainWindow.loadFile(
      path.join(__dirname, `../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`),
    );
  }

  mainWindow.webContents.openDevTools();
};

function registerIpcHandlers() {
  ipcMain.handle('recorder:start', async (_event, url: string) => {
    await engine.startRecording(url);
  });
  ipcMain.handle('recorder:stop', async () => {
    await engine.stopRecording();
  });
  ipcMain.handle('playback:start', async (_event, steps: FlowStep[]) => {
    await engine.startPlayback(steps);
  });
  ipcMain.handle('playback:stop', () => {
    engine.stopPlayback();
  });
  ipcMain.handle('playback:pause', () => {
    engine.pausePlayback();
  });
  ipcMain.handle('playback:resume', () => {
    engine.resumePlayback();
  });
  ipcMain.handle('script:save', (_event, script: FlowScript) => {
    saveScript(script);
  });
  ipcMain.handle('script:loadAll', () => {
    return loadAllScripts();
  });
  ipcMain.handle('script:delete', (_event, id: string) => {
    deleteScript(id);
  });
}

app.on('ready', () => {
  updateElectronApp();
  registerIpcHandlers();
  createWindow();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

app.on('before-quit', async () => {
  await engine.cleanup();
});
