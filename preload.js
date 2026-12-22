const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('prioAPI', {
  getPriorityClasses: () => ipcRenderer.invoke('get-priority-classes'),
  getRules: () => ipcRenderer.invoke('get-rules'),
  getMonitoring: () => ipcRenderer.invoke('get-monitoring'),
  checkAdmin: () => ipcRenderer.invoke('check-admin'),
  getProcessList: () => ipcRenderer.invoke('get-process-list'),
  addRule: (processName, priority) => ipcRenderer.invoke('add-rule', { processName, priority }),
  removeRule: (processName) => ipcRenderer.invoke('remove-rule', processName),
  updateRule: (processName, priority) => ipcRenderer.invoke('update-rule', { processName, priority }),
  setMonitoring: (enabled) => ipcRenderer.invoke('set-monitoring', enabled),
  tickNow: () => ipcRenderer.invoke('tick-now'),
  getAutoLaunch: () => ipcRenderer.invoke('get-auto-launch'),
  setAutoLaunch: (enabled) => ipcRenderer.invoke('set-auto-launch', enabled),
  onMonitorUpdate: (callback) => {
    const handler = (_event, data) => callback(data);
    ipcRenderer.on('monitor-update', handler);
    return () => ipcRenderer.off('monitor-update', handler);
  },
});
