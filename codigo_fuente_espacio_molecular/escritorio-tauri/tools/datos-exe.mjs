// Pone en el ejecutable los mismos datos de autor que tenía la versión Electron (escritorio/tools/icono.js):
// en especial la descripción "Espacio Molecular 3D: simulador de química", que Windows muestra en el
// Administrador de tareas y en Propiedades. Tauri solo permite poner ahí el nombre del producto.
// Lo corre `tauri build` justo antes de armar el instalador (build.beforeBundleCommand en tauri.conf.json).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as ResEdit from 'resedit';

const aqui = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const conf = JSON.parse(fs.readFileSync(path.join(aqui, 'src-tauri', 'tauri.conf.json'), 'utf8'));
const exe = path.join(aqui, 'src-tauri', 'target', 'release', `${conf.mainBinaryName}.exe`);
if (!fs.existsSync(exe)) { console.error('No está el ejecutable:', exe); process.exit(1); }

const pe = ResEdit.NtExecutable.from(fs.readFileSync(exe), { ignoreCert: true });
const res = ResEdit.NtExecutableResource.from(pe);
const vi = ResEdit.Resource.VersionInfo.fromEntries(res.entries)[0];
if (!vi) { console.error('El ejecutable no tiene datos de versión.'); process.exit(1); }
const [a, b, c] = conf.version.split('.').map(Number);
vi.setFileVersion(a, b, c, 0, 1033);
vi.setProductVersion(a, b, c, 0, 1033);
const lang = vi.getAllLanguagesForStringValues()[0] || { lang: 1033, codepage: 1200 };
vi.setStringValues(lang, {
  ProductName: conf.productName,
  FileDescription: 'Espacio Molecular 3D: simulador de química',
  CompanyName: conf.bundle.publisher,
  LegalCopyright: conf.bundle.copyright,
  OriginalFilename: `${conf.mainBinaryName}.exe`,
  InternalName: conf.productName,
  ProductVersion: conf.version,
  FileVersion: conf.version,
});
vi.outputToResourceEntries(res.entries);
res.outputResource(pe);
fs.writeFileSync(exe, Buffer.from(pe.generate()));
console.log('  datos del autor puestos en', path.basename(exe));
