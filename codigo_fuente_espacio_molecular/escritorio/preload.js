// Puente mínimo entre la página y la ventana de la app de escritorio (sin dar acceso al computador)
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('escritorio', {
  // pantalla completa de la ventana: la tecla Esc no la quita (Esc abre los Ajustes de la app)
  pantallaCompleta: () => ipcRenderer.invoke('em3d:pantalla-completa'),
  estado: () => ipcRenderer.invoke('em3d:estado'),
  alCambiar: (fn) => { ipcRenderer.on('em3d:pantalla', (_e, v) => fn(!!v)); },
  cerrar: () => ipcRenderer.send('em3d:cerrar'),
});
