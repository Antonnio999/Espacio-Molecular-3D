// Arma la app de escritorio Tauri a partir del frontend único (src/).
//
//   node tools/armar.mjs --solo-html   arma la página con tools/build.mjs y la copia en app/index.html
//                                      (lo que el ejecutable lleva dentro)
//   node tools/armar.mjs               además compila y deja salida\Instalar Espacio Molecular 3D <versión>.exe
//
// No sube ni publica nada. (La primera vez, Tauri descarga NSIS para armar el instalador: es una herramienta.)
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');   // escritorio-tauri
const fuente = path.resolve(aqui, '..');                                         // codigo_fuente_espacio_molecular
const soloHtml = process.argv.includes('--solo-html');

// 1) la misma página de siempre (web, archivo suelto y escritorio salen del mismo armado)
execFileSync(process.execPath, [path.join(fuente, 'tools', 'build.mjs')], { cwd: fuente, stdio: 'inherit' });

// 2) la variante de escritorio (sin manifiesto de la web) va dentro del ejecutable
const origen = path.join(fuente, 'escritorio', 'app', 'index.html');
const destino = path.join(aqui, 'app', 'index.html');
fs.mkdirSync(path.dirname(destino), { recursive: true });
fs.copyFileSync(origen, destino);
const html = fs.readFileSync(destino, 'utf8');
const version = (/<meta name="em3d-version" content="([^"]+)">/.exec(html) || [])[1];
if (!version || html.length <= 500000 || !html.includes('<title>Espacio Molecular 3D</title>')) {
  console.error('La página armada no es válida (versión, tamaño o título).');
  process.exit(1);
}
console.log(`app/index.html listo (versión ${version}, ${(fs.statSync(destino).size / 1024).toFixed(0)} KB)`);

if (soloHtml) process.exit(0);

// 3) ejecutable + instalador NSIS (tauri build corre antes tools/datos-exe.mjs: datos del autor en el .exe)
const conf = JSON.parse(fs.readFileSync(path.join(aqui, 'src-tauri', 'tauri.conf.json'), 'utf8'));
const cli = path.join(aqui, 'node_modules', '@tauri-apps', 'cli', 'tauri.js');
const carpetaNsis = path.join(aqui, 'src-tauri', 'target', 'release', 'bundle', 'nsis');
fs.rmSync(carpetaNsis, { recursive: true, force: true });
execFileSync(process.execPath, [cli, 'build'], { cwd: aqui, stdio: 'inherit' });

// 4) el nombre de siempre: "Instalar Espacio Molecular 3D <versión>.exe"
const armado = fs.readdirSync(carpetaNsis).find((f) => f.endsWith('-setup.exe'));
if (!armado) { console.error('No se encontró el instalador armado en', carpetaNsis); process.exit(1); }
const salida = path.join(aqui, 'salida');
fs.mkdirSync(salida, { recursive: true });
const final = path.join(salida, `Instalar ${conf.productName} ${conf.version}.exe`);
fs.copyFileSync(path.join(carpetaNsis, armado), final);
const mb = (f) => (fs.statSync(f).size / 1e6).toFixed(2);
console.log(`\nInstalador listo: ${final} (${mb(final)} MB)`);
console.log(`Ejecutable: ${mb(path.join(aqui, 'src-tauri', 'target', 'release', `${conf.mainBinaryName}.exe`))} MB`);
