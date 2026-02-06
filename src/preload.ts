import { contextBridge, ipcRenderer } from 'electron';

const api = {
  // Recorder
  startRecording: (url: string) => ipcRenderer.invoke('recorder:start', url),
  stopRecording: () => ipcRenderer.invoke('recorder:stop'),
  onRecordedStep: (callback: (step: unknown) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, step: unknown) => callback(step);
    ipcRenderer.on('recorder:step', listener);
    return () => ipcRenderer.removeListener('recorder:step', listener);
  },

  // Playback
  startPlayback: (steps: unknown[]) => ipcRenderer.invoke('playback:start', steps),
  stopPlayback: () => ipcRenderer.invoke('playback:stop'),
  pausePlayback: () => ipcRenderer.invoke('playback:pause'),
  resumePlayback: () => ipcRenderer.invoke('playback:resume'),
  onPlaybackProgress: (callback: (progress: unknown) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, progress: unknown) => callback(progress);
    ipcRenderer.on('playback:progress', listener);
    return () => ipcRenderer.removeListener('playback:progress', listener);
  },

  // Scripts (파일 저장/로드)
  saveScript: (script: unknown) => ipcRenderer.invoke('script:save', script),
  loadScripts: () => ipcRenderer.invoke('script:loadAll'),
  deleteScript: (id: string) => ipcRenderer.invoke('script:delete', id),
};

export type WebtorizeAPI = typeof api;

contextBridge.exposeInMainWorld('webtorize', api);
