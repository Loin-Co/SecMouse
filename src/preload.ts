import { contextBridge, ipcRenderer } from 'electron';

/**
 * Preload script for secure IPC communication
 * Exposes safe APIs to the renderer process
 */
contextBridge.exposeInMainWorld('electronAPI', {
  // Send mouse movement to main process
  sendMouseMove: (x: number, y: number) => {
    ipcRenderer.send('mouse-move', { x, y });
  },

  // Send mouse click to main process
  sendMouseClick: (button: 'left' | 'right') => {
    ipcRenderer.send('mouse-click', { button });
  },

  // Receive configuration from main process
  onConfigUpdate: (callback: (config: any) => void) => {
    ipcRenderer.on('config:update', (_event, config) => callback(config));
  }
});
