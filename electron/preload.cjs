const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktopBridge', {
  isDesktopApp: true,
  getState: () => ipcRenderer.invoke('desktop:get-state'),
  setContentProtection: (enabled) =>
    ipcRenderer.invoke('desktop:set-content-protection', Boolean(enabled)),
  setAlwaysOnTop: (enabled) =>
    ipcRenderer.invoke('desktop:set-always-on-top', Boolean(enabled)),
  setCompactMode: (compact) =>
    ipcRenderer.invoke('desktop:set-compact-mode', Boolean(compact)),
  onStateChange: (callback) => {
    if (typeof callback !== 'function') return () => {};
    const listener = (_event, state) => callback(state);
    ipcRenderer.on('desktop:state-changed', listener);
    return () => {
      ipcRenderer.removeListener('desktop:state-changed', listener);
    };
  },
});
