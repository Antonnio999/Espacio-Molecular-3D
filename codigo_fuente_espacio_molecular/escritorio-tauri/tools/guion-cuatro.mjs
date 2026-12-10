// Pruebas del piloto de la Fase 1B, "Los cuatro elementos" (las usa verificar-v2.mjs --guion=cuatro).
export const seccion = 'modelos-cuatro';

const SIT = [['agua', false], ['madera', true], ['clavo', true], ['sal', false]]; // [id, ¿aparece una sustancia nueva?]

export async function correr({ c, esperar, captura, log, marcar }) {
  marcar('guion cuatro');
  const js = (x) => c.eval(x);
  const prueba = (nombre, ok) => log(`${ok ? 'BIEN ' : 'FALLA'} ${nombre}`);
  const q = (s) => JSON.stringify(s);
  const clic = async (sel, espera = 500) => { await js(`document.querySelector(${q(sel)}).click()`); await esperar(espera); };
  const textoDe = (sel) => js(`(()=>{const e=document.querySelector(${q(sel)});return e?e.textContent:''})()`);
  const mirada = (v, espera = 1100) => clic(`#arribaCentro .segb[data-v="${v}"]`, espera);
  const situacion = (id) => js(`document.querySelector('.cr-op[data-id="${id}"]').click()`);
  const fijar = async (seg, espera = 700) => { await js(`document.querySelector('.reproductor').fijar(${seg})`); await esperar(espera); };
  const responder = async (si) => { await js(`[...document.querySelectorAll('.preg .btn')].find(b=>b.textContent===${q(si ? 'Sí' : 'No')}).click()`); await esperar(500); };
  // punto de la pantalla donde se ve un lugar del espacio
  const enPantalla = (x, y, z = 0) => js(`(()=>{const a=__em3d,v=a.camera.position.clone().set(${x},${y},${z});a.camera.updateMatrixWorld();v.project(a.camera);
    const r=a.renderer.domElement.getBoundingClientRect();return {x:r.left+(v.x+1)/2*r.width,y:r.top+(1-v.y)/2*r.height}})()`);
  const raton = (type, p, extra = {}) => c.enviar('Input.dispatchMouseEvent', { type, x: p.x, y: p.y, ...extra });
  const tecla = async (key, code) => {
    await c.enviar('Input.dispatchKeyEvent', { type: 'keyDown', key, code, text: key });
    await c.enviar('Input.dispatchKeyEvent', { type: 'keyUp', key, code });
    await esperar(300);
  };

  await js(`localStorage.removeItem('em3d-progreso')`);
  await js(`__em3d.irModo('modelos','democrito')`); await esperar(600);
  await js(`__em3d.irModo('modelos','cuatro')`); await esperar(1500);
  await captura('cuatro_0-inicio');
  prueba('Sin elegir: el carrusel invita a elegir', (await textoDe('.cr-nom')) === 'Elija una situación');

  await mirada('actual');
  await captura('cuatro_0-inicio-actual');
  await mirada('antigua');

  // la gota se toca en el espacio 3D
  const gota = await enPantalla(-1.3, -0.2, 0.8);
  await raton('mouseMoved', gota); await esperar(350);
  prueba('Sobre la gota: cursor de mano y nombre', (await js(`__em3d.renderer.domElement.style.cursor`)) === 'pointer' && (await textoDe('.pista3d')) === 'Calentar agua');
  await raton('mousePressed', gota, { button: 'left', clickCount: 1 }); await raton('mouseReleased', gota, { button: 'left', clickCount: 1 });
  await esperar(900);
  prueba('Al tocar la gota empieza "Calentar agua"', (await textoDe('.cr-nom')) === 'Calentar agua' && (await js(`document.querySelector('.baccion').dataset.estado`)) === 'corriendo');
  await clic('.baccion');
  prueba('El botón pausa', (await js(`document.querySelector('.baccion').dataset.estado`)) === 'pausado');

  // el leño, desde el principio
  await js(`__em3d.irModo('modelos','democrito')`); await esperar(500);
  await js(`__em3d.irModo('modelos','cuatro')`); await esperar(1500);
  const leno = await enPantalla(1.3, -0.35, 0.4);
  await raton('mousePressed', leno, { button: 'left', clickCount: 1 }); await raton('mouseReleased', leno, { button: 'left', clickCount: 1 });
  await esperar(900);
  prueba('Al tocar el leño empieza "Quemar madera"', (await textoDe('.cr-nom')) === 'Quemar madera');
  await clic('.baccion');

  // de principio a fin con el botón (sin adelantar a mano), a doble velocidad
  await clic('.rp-vel', 200); await clic('.reproductor .rp-b', 200); await clic('.baccion', 6500);
  prueba('Reproducir hasta el final deja el botón con ✓ y muestra la pregunta', (await js(`document.querySelector('.baccion').dataset.estado`)) === 'hecho' && (await js(`!!document.querySelector('.preg')`)));
  await clic('.rp-vel', 200); await clic('.rp-vel', 200);

  // las cuatro situaciones: cada mirada, comparadas y la pregunta
  let n = 0;
  for (const [id, nueva] of SIT) {
    n++;
    await situacion(id); await esperar(1200);
    await mirada('antigua');
    await fijar(0.01); await captura(`cuatro_${n}-${id}-a0-inicio`);
    await fijar(9.2); await captura(`cuatro_${n}-${id}-a3-paso3`);
    await mirada('actual');
    await fijar(0.01); await captura(`cuatro_${n}-${id}-b0-inicio`);
    await fijar(6.6); await captura(`cuatro_${n}-${id}-b2-paso2`);
    await fijar(10.8); await captura(`cuatro_${n}-${id}-b3-final`);
    prueba(`${id}: al terminar aparece la pregunta`, await js(`!!document.querySelector('.preg')`));
    await responder(!nueva);
    prueba(`${id}: respuesta equivocada da una pista`, (await textoDe('.preg-res')).startsWith('Todavía no'));
    await responder(nueva);
    prueba(`${id}: respuesta correcta`, (await textoDe('.preg-res')).startsWith('✓'));
    await esperar(300);
    await captura(`cuatro_${n}-${id}-c-pregunta`);
    const av = await textoDe("#modoAvance"); prueba(`${id}: avance en el encabezado (${av})`, av === `${n} de 4` || av === "✓ 4 de 4");
    // comparar lado a lado, sincronizadas
    await clic('#barra .interr[title^="Ver la mirada"]', 1300);
    await fijar(5.4); await captura(`cuatro_${n}-${id}-d-comparar-paso2`);
    await fijar(9.4); await captura(`cuatro_${n}-${id}-d-comparar-paso3`);
    await clic('#barra .interr[title^="Ver la mirada"]', 900);
  }

  // teclas , y . en el carrusel
  await tecla('.', 'Period'); await esperar(600);
  prueba('La tecla . pasa a la situación siguiente', (await textoDe('.cr-nom')) === 'Calentar agua');
  await tecla(',', 'Comma'); await esperar(600);
  prueba('La tecla , vuelve', (await textoDe('.cr-nom')) === 'Disolver sal');

  // menú Capas
  await clic('.capas-b', 300);
  await captura('cuatro_e-capas');
  await clic('.capas-b', 200);

  // girar en vista comparada: las dos escenas siguen una a cada lado
  await situacion('clavo'); await esperar(500);
  await clic('#barra .interr[title^="Ver la mirada"]', 1300);
  await fijar(10.8);
  const centro = await enPantalla(0, 3.0, 0);
  await raton('mousePressed', centro, { button: 'left', clickCount: 1 });
  for (let i = 1; i <= 10; i++) { await raton('mouseMoved', { x: centro.x + i * 14, y: centro.y + i * 2 }, { button: 'left', buttons: 1 }); await esperar(30); }
  await raton('mouseReleased', { x: centro.x + 140, y: centro.y + 20 }, { button: 'left', clickCount: 1 });
  await esperar(1000);
  await captura('cuatro_f-comparar-girado');
  await clic('#barra .interr[title^="Ver la mirada"]', 600);

  // volver al principio
  await js(`[...document.querySelectorAll('#panel button')].find(b=>b.textContent.startsWith('Volver a los')).click()`); await esperar(1200);
  prueba('"Volver" muestra otra vez el cuadrado', (await textoDe('.cr-nom')) === 'Elija una situación');
  await captura('cuatro_g-volver');
}
