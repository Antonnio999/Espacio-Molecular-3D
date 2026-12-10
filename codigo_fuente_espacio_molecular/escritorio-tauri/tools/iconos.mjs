// Íconos de la app de escritorio para macOS y Linux, a partir de exe/icono.svg (el mismo dibujo del ícono de Windows).
//   node tools/iconos.mjs
// Usa `tauri icon` en una carpeta de trabajo (verificacion\.datos-medicion\iconos) y copia a src-tauri\icons solo lo
// que se usa:
//   32x32.png, 64x64.png, 128x128.png, 128x128@2x.png, icon.png (512)   Linux (.deb y .AppImage) y ventana en macOS/Linux
//   icon.icns                                                           macOS (.app y .dmg)
// icon.ico (Windows) NO se toca: es el de siempre (exe/icono.ico).
// Para macOS el dibujo lleva el margen de los íconos de Apple (el cuerpo ocupa ~80 % del cuadro), para que en el Dock
// se vea del mismo tamaño que los demás. Solo hay que volver a correrlo si cambia el ícono.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');   // escritorio-tauri
const fuente = path.resolve(aqui, '..');                                         // codigo_fuente_espacio_molecular
const svg = fs.readFileSync(path.join(fuente, 'exe', 'icono.svg'), 'utf8');
if (!svg.includes('viewBox="0 0 256 256"')) { console.error('exe/icono.svg cambió de tamaño: revisar el margen de macOS'); process.exit(1); }

const trabajo = path.join(aqui, 'verificacion', '.datos-medicion', 'iconos');
fs.rmSync(trabajo, { recursive: true, force: true });
fs.mkdirSync(trabajo, { recursive: true });
// el cuadro con esquinas redondeadas va de 6 a 250 (244 de 256); en la grilla de Apple el cuerpo mide 824 de 1024
const lado = 244 / (824 / 1024), inicio = 128 - lado / 2;
const variantes = {
  normal: svg,
  mac: svg.replace('viewBox="0 0 256 256"', `viewBox="${inicio.toFixed(2)} ${inicio.toFixed(2)} ${lado.toFixed(2)} ${lado.toFixed(2)}"`),
};
const cli = path.join(aqui, 'node_modules', '@tauri-apps', 'cli', 'tauri.js');
for (const [nombre, contenido] of Object.entries(variantes)) {
  const archivo = path.join(trabajo, `${nombre}.svg`);
  fs.writeFileSync(archivo, contenido);
  execFileSync(process.execPath, [cli, 'icon', archivo, '--output', path.join(trabajo, nombre)], { cwd: aqui, stdio: 'ignore' });
}

const destino = path.join(aqui, 'src-tauri', 'icons');
const copiar = (variante, archivo) => {
  const origen = path.join(trabajo, variante, archivo);
  if (!fs.existsSync(origen)) { console.error('tauri icon no generó', archivo); process.exit(1); }
  fs.copyFileSync(origen, path.join(destino, archivo));
  console.log(`  icons/${archivo} (${(fs.statSync(origen).size / 1024).toFixed(0)} KB)`);
};
for (const f of ['32x32.png', '64x64.png', '128x128.png', '128x128@2x.png', 'icon.png']) copiar('normal', f);
copiar('mac', 'icon.icns');
console.log('Íconos listos (icon.ico de Windows sin cambios).');
