// Espacio Molecular 3D · aplicación de escritorio para Windows
// © 2026 Sebastián Ramírez · Todos los derechos reservados.
// Trae su propio motor (Electron), así que no depende de la configuración de Chrome o Edge.
const { app, BrowserWindow, Menu, shell, net, ipcMain } = require('electron');
const path = require('node:path');
const fs = require('node:fs');

// Usar siempre la tarjeta de video de este computador, aunque los navegadores la tengan bloqueada,
// y en notebooks con dos tarjetas, la más potente
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('enable-gpu-rasterization');
app.commandLine.appendSwitch('enable-zero-copy');
app.commandLine.appendSwitch('force_high_performance_gpu');
Menu.setApplicationMenu(null);

const WEB = process.env.EM3D_WEB || 'https://antonnio999.github.io/Espacio-Molecular-3D/';
const LOCAL = path.join(__dirname, 'app', 'index.html');
const dirNueva = () => path.join(app.getPath('userData'), 'version-nueva');
const versionDe = (html) => { const m = /<meta name="em3d-version" content="([^"]+)">/.exec(html || ''); return m ? m[1] : ''; };
const leer = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch (_) { return ''; } };

let ventana = null, version = '';

// Se abre la versión más nueva que haya en el computador: la que vino con el instalador o una descargada después
function archivoAUsar() {
  const local = leer(LOCAL), nueva = leer(path.join(dirNueva(), 'index.html'));
  const vl = versionDe(local), vn = versionDe(nueva);
  if (vn && vn > vl && nueva.length > 500000) { version = vn; return path.join(dirNueva(), 'index.html'); }
  version = vl; return LOCAL;
}

// Busca en GitHub si hay una versión nueva; si la hay, la descarga para la próxima vez que se abra la app
async function buscarActualizacion() {
  try {
    const r = await net.fetch(WEB + 'version.json?t=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) return;
    const info = await r.json();
    if (!info || !info.version || info.version <= version) return;
    const h = await net.fetch(WEB + 'index.html?v=' + encodeURIComponent(info.version), { cache: 'no-store' });
    if (!h.ok) return;
    const html = await h.text();
    if (versionDe(html) !== info.version || html.length < 500000 || !html.includes('<title>Espacio Molecular 3D</title>')) return;
    fs.mkdirSync(dirNueva(), { recursive: true });
    fs.writeFileSync(path.join(dirNueva(), 'index.tmp'), html);
    fs.renameSync(path.join(dirNueva(), 'index.tmp'), path.join(dirNueva(), 'index.html'));
    if (ventana && !ventana.isDestroyed()) {
      ventana.webContents.executeJavaScript(`window.__em3dAviso && window.__em3dAviso('Se descargó una versión nueva de Espacio Molecular 3D: se usará la próxima vez que abra la aplicación.', 'ok', 7000)`).catch(() => {});
    }
  } catch (_) { /* sin internet: se sigue usando la versión del computador */ }
}

function crearVentana() {
  ventana = new BrowserWindow({
    width: 1366, height: 820, minWidth: 900, minHeight: 600,
    show: false, backgroundColor: '#F3F6FA', title: 'Espacio Molecular 3D',
    icon: path.join(__dirname, 'app', 'icono.ico'),
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false, backgroundThrottling: true, devTools: false, preload: path.join(__dirname, 'preload.js') },
  });
  ventana.maximize();
  ventana.once('ready-to-show', () => ventana.show());
  // los enlaces a páginas de internet se abren en el navegador, no dentro de la app
  ventana.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  // la ventana solo muestra la app: nunca navega a otra página ni a un archivo soltado encima
  const archivo = archivoAUsar();
  const propia = require('node:url').pathToFileURL(archivo).href;
  ventana.webContents.on('will-navigate', (e, url) => {
    if (url.split(/[?#]/)[0] === propia) return;
    e.preventDefault();
    if (/^https?:/.test(url)) shell.openExternal(url);
  });
  // cerrar siempre cierra, aunque la página pida confirmación (eso es solo para el navegador)
  ventana.webContents.on('will-prevent-unload', (e) => e.preventDefault());
  // sin zoom de página ni con dos dedos ni con Ctrl + rueda: la app tiene su propio tamaño de letra en Ajustes
  ventana.webContents.on('did-finish-load', () => { ventana.webContents.setVisualZoomLevelLimits(1, 1).catch(() => {}); ventana.webContents.setZoomFactor(1); });
  ventana.webContents.on('zoom-changed', () => ventana.webContents.setZoomFactor(1));
  // los botones laterales del mouse (atrás y adelante) no hacen nada
  ventana.on('app-command', (e) => e.preventDefault());
  // avisar a la página cuando la ventana entra o sale de pantalla completa
  ventana.on('enter-full-screen', () => ventana.webContents.send('em3d:pantalla', true));
  ventana.on('leave-full-screen', () => ventana.webContents.send('em3d:pantalla', false));
  // si algo pidiera la pantalla completa "de página", se cambia por la de la ventana (que Esc no quita)
  ventana.webContents.on('enter-html-full-screen', () => { ventana.webContents.executeJavaScript('document.fullscreenElement && document.exitFullscreen()').catch(() => {}); ventana.setFullScreen(true); });
  ventana.loadFile(archivo, { query: { exe: '1' } });
  ventana.on('closed', () => { ventana = null; });
}

ipcMain.handle('em3d:pantalla-completa', () => { if (!ventana) return false; ventana.setFullScreen(!ventana.isFullScreen()); return ventana.isFullScreen(); });
ipcMain.handle('em3d:estado', () => !!(ventana && ventana.isFullScreen()));
ipcMain.on('em3d:cerrar', () => app.quit());

if (!app.requestSingleInstanceLock()) {
  app.quit(); // ya estaba abierta: se trae al frente esa ventana
} else {
  app.on('second-instance', () => { if (ventana) { if (ventana.isMinimized()) ventana.restore(); ventana.focus(); } });
  app.whenReady().then(() => {
    crearVentana();
    setTimeout(buscarActualizacion, 8000);
  });
  app.on('window-all-closed', () => app.quit());
}
