const { chromium } = require('playwright');
const salida = process.argv[2];
const rutas = (process.argv[3] || 'libre,entorno-universo,entorno-aire,entorno-corteza,entorno-chon,entorno-bio,modelos-democrito,modelos-dalton,modelos-thomson,modelos-rutherford,modelos-bohr,modelos-cuantico,atomo,tabla,enlace-octeto,enlace-prediccion,enlace-covalente,enlace-ionico,enlace-metalico,enlace-redes,fuerzas-geometria,fuerzas-polaridad,fuerzas-puentes,fuerzas-dipolo,reacciones,desafios').split(',');
const W = +(process.argv[4] || 1440), H = +(process.argv[5] || 900);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  for (const r of rutas) {
    const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    const errs = [];
    p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text().slice(0, 300)); });
    p.on('pageerror', e => errs.push('pageerror: ' + e.message + ' ' + (e.stack || '').split('\n').slice(0, 3).join(' | ')));
    await p.goto('file:///home/claude/espacio_molecular/dist/Espacio_Molecular_3D.html#' + r);
    await p.waitForTimeout(+(process.env.ESPERA || 4500));
    await p.screenshot({ path: `${salida}/${r}.png` });
    console.log(r, errs.length ? '\n  ' + errs.join('\n  ') : 'ok');
    await p.close();
  }
  await b.close();
})();
