const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('api', {
  setCollapsed: (v) => ipcRenderer.send('set-collapsed', v),
  hide: () => ipcRenderer.send('hide'),
  notify: (title, body) => ipcRenderer.send('notify', { title, body }),
  expand: () => ipcRenderer.send('expand')
});
