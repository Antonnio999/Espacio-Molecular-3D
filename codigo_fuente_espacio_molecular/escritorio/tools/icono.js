// Pone el ícono y los datos del autor al ejecutable de Windows (sin necesitar Wine)
const fs = require('node:fs');
const path = require('node:path');
const ResEdit = require('resedit');

exports.default = async function (ctx) {
  if (ctx.electronPlatformName !== 'win32') return;
  const info = ctx.packager.appInfo;
  const exe = path.join(ctx.appOutDir, `${info.productFilename}.exe`);
  const pe = ResEdit.NtExecutable.from(fs.readFileSync(exe), { ignoreCert: true });
  const res = ResEdit.NtExecutableResource.from(pe);
  const ico = ResEdit.Data.IconFile.from(fs.readFileSync(path.join(__dirname, '..', 'recursos', 'icono.ico')));
  const grupos = ResEdit.Resource.IconGroupEntry.fromEntries(res.entries);
  const g = grupos[0];
  ResEdit.Resource.IconGroupEntry.replaceIconsForResource(res.entries, g ? g.id : 1, g ? g.lang : 1033, ico.icons.map((i) => i.data));
  const vi = ResEdit.Resource.VersionInfo.fromEntries(res.entries)[0] || ResEdit.Resource.VersionInfo.createEmpty();
  const [a, b, c] = info.version.split('.').map(Number);
  vi.setFileVersion(a, b, c, 0, 1033);
  vi.setProductVersion(a, b, c, 0, 1033);
  const lenguas = vi.getAllLanguagesForStringValues();
  const lang = lenguas[0] || { lang: 1033, codepage: 1200 };
  vi.setStringValues(lang, {
    ProductName: 'Espacio Molecular 3D',
    FileDescription: 'Espacio Molecular 3D: simulador de química',
    CompanyName: 'Sebastián Ramírez',
    LegalCopyright: '© 2026 Sebastián Ramírez. Todos los derechos reservados.',
    OriginalFilename: `${info.productFilename}.exe`,
    InternalName: 'Espacio Molecular 3D',
    ProductVersion: info.version,
    FileVersion: info.version,
  });
  vi.outputToResourceEntries(res.entries);
  res.outputResource(pe);
  fs.writeFileSync(exe, Buffer.from(pe.generate()));
  console.log('  • ícono y datos del autor puestos en', path.basename(exe));
};
