// Prueba de los números de versión y de la lectura de version.json (src/versiones.js), sin navegador.
//   node --no-warnings tools/pruebas/versiones.mjs
// Revisa además que el version.json armado (dist/web/version.json) tenga los campos que leen las apps ya instaladas.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { leerVersion, esMasNueva, leerInfo, urlSegura, DESCARGAS, MAXIMO_VERSION } from '../../src/versiones.js';

let fallas = 0;
const prueba = (nombre, ok) => { console.log(`${ok ? 'BIEN ' : 'FALLA'} ${nombre}`); if (!ok) fallas++; };
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// versión semántica: mayor.menor.parche, con números (no texto)
prueba('lee 1.2.0', igual(leerVersion('1.2.0'), [1, 2, 0]));
prueba('acepta la v delante', igual(leerVersion('v1.10.3'), [1, 10, 3]));
for (const malo of ['', '1.2', '1.2.3.4', '1.2.x', ' 1.2.0', '1.2.0 ', '+1.2.0', '1.-2.0', '1.2.0-beta', '1..0', 'abc', '1234567890.0.0', null, undefined, 120, {}]) {
  prueba(`rechaza ${JSON.stringify(malo)}`, leerVersion(malo) === null);
}
prueba('1.2.0 > 1.1.0', esMasNueva('1.2.0', '1.1.0'));
prueba('1.10.0 > 1.9.0 (número, no texto)', esMasNueva('1.10.0', '1.9.0'));
prueba('2.0.0 > 1.99.99', esMasNueva('2.0.0', '1.99.99'));
prueba('1.1.1 > 1.1.0', esMasNueva('1.1.1', '1.1.0'));
prueba('1.1.0 = 1.1.0: no es más nueva', !esMasNueva('1.1.0', '1.1.0'));
prueba('1.0.9 < 1.1.0: no es más nueva', !esMasNueva('1.0.9', '1.1.0'));
prueba('instalada más nueva que la publicada: nada', !esMasNueva('1.1.0', '1.2.0'));
prueba('versión inválida: nada', !esMasNueva('9.9', '1.1.0') && !esMasNueva('1.2.0', 'x'));

// version.json
const bueno = '{"version":"2026-12-10 19:02:34","version_app":"1.2.0","fecha":"2026-12-10","url_descarga":"https://github.com/antonnio999/Espacio-Molecular-3D/releases/latest"}';
prueba('lee version.json completo', igual(leerInfo(bueno), { app: '1.2.0', url: DESCARGAS }));
prueba('version.json antiguo (solo "version"): sin versión de app', igual(leerInfo('{"version":"2026-12-10 19:02:34"}'), { app: null, url: null }));
prueba('version_app con otro tipo: se ignora', igual(leerInfo('{"version_app":120}'), { app: null, url: null }));
prueba('enlace de otro sitio: se ignora', igual(leerInfo('{"version_app":"1.2.0","url_descarga":"https://ejemplo.com/x.exe"}'), { app: '1.2.0', url: null }));
for (const malo of ['', 'no es json', '[]', 'null', '"1.2.0"', '12', '{"version_app":"1.2.0"', '\u0000']) {
  prueba(`version.json inválido ${JSON.stringify(malo)} → null`, leerInfo(malo) === null);
}
prueba('version.json demasiado grande → null', leerInfo(`{"version_app":"1.2.0","x":"${'a'.repeat(MAXIMO_VERSION)}"}`) === null);
prueba('anidado muy profundo no se cae', (() => { try { leerInfo('['.repeat(10000)); return true; } catch { return false; } })());

// enlaces de descarga
prueba('Releases oficial', urlSegura(DESCARGAS));
prueba('un Release puntual', urlSegura('https://github.com/antonnio999/Espacio-Molecular-3D/releases/tag/v1.2.0'));
for (const malo of [
  'http://github.com/antonnio999/Espacio-Molecular-3D/releases/latest',
  'https://github.com/antonnio999/Espacio-Molecular-3D.evil.com/',
  'https://github.com/otro/Espacio-Molecular-3D/releases/latest',
  'https://github.com.evil.com/antonnio999/Espacio-Molecular-3D/',
  'https://github.com/antonnio999/Espacio-Molecular-3D/releases/latest?x="><script>',
  'javascript:alert(1)',
  'https://github.com/antonnio999/Espacio-Molecular-3D/' + 'a'.repeat(300),
]) prueba(`rechaza el enlace ${malo.slice(0, 70)}`, !urlSegura(malo));

// el version.json armado (si ya se corrió tools/build.mjs)
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const armado = path.join(raiz, 'dist', 'web', 'version.json');
if (fs.existsSync(armado)) {
  const texto = fs.readFileSync(armado, 'utf8');
  const o = JSON.parse(texto);
  const conf = JSON.parse(fs.readFileSync(path.join(raiz, 'escritorio-tauri', 'src-tauri', 'tauri.conf.json'), 'utf8'));
  prueba('dist/web/version.json: "version" sigue siendo fecha y hora (Electron y Tauri 1.1.0 la comparan como texto)', /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(o.version));
  prueba(`dist/web/version.json: version_app = ${conf.version} (tauri.conf.json)`, o.version_app === conf.version);
  prueba('dist/web/version.json: fecha y url_descarga', /^\d{4}-\d{2}-\d{2}$/.test(o.fecha) && o.url_descarga === DESCARGAS);
  prueba(`dist/web/version.json pesa poco (${texto.length} bytes)`, texto.length < 1024);
  prueba('dist/web/version.json se lee bien', igual(leerInfo(texto), { app: conf.version, url: DESCARGAS }));
} else {
  console.log('(no está dist/web/version.json: correr antes node tools/build.mjs para revisarlo también)');
}

console.log(fallas ? `\n${fallas} prueba(s) con FALLA` : '\nTodo bien');
process.exit(fallas ? 1 : 0);
