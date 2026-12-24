// Pruebas de las funciones generales de la Fase 1A (las usa verificar-v2.mjs --guion=1a).
export const seccion = 'modelos-dalton';

export async function correr({ c, esperar, captura, log, marcar }) {
  marcar('guion 1A');
  const eval_ = (x) => c.eval(x);
  const tecla = async (key, code) => {
    await c.enviar('Input.dispatchKeyEvent', { type: 'keyDown', key, code, text: key.length === 1 ? key : undefined });
    await c.enviar('Input.dispatchKeyEvent', { type: 'keyUp', key, code });
    await esperar(300);
  };
  const prueba = (nombre, ok) => log(`${ok ? 'BIEN ' : 'FALLA'} ${nombre}`);
  const visible = (sel) => eval_(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});return !!(e&&!e.hidden&&e.offsetParent!==null)})()`);

  // H: oculta y devuelve toda la interfaz
  await tecla('h', 'KeyH');
  prueba('H oculta la interfaz', !(await visible('#vistaCtl')) && !(await visible('#barra')) && (await visible('#verUI')));
  await captura('1a_sin-interfaz');
  await tecla('h', 'KeyH');
  prueba('H la devuelve', (await visible('#vistaCtl')) && (await visible('#barra')));

  // secciones del módulo: se abren desde el título
  prueba('Las secciones parten cerradas', !(await visible('#secciones')));
  await eval_(`document.getElementById('btnSecciones').click()`); await esperar(400);
  const partes = await eval_(`[...document.querySelectorAll('#secciones .hito')].filter(b=>b.offsetParent).length`);
  prueba(`El título abre la lista de secciones (${partes})`, partes === 11 && (await eval_(`document.activeElement.getAttribute('aria-selected')`)) === 'true');
  await captura('1a_secciones');
  await eval_(`[...document.querySelectorAll('#secciones .hito')].find(b=>b.textContent.includes('Thomson')).click()`); await esperar(1500);
  prueba('Elegir otra sección lleva a ella y cierra la lista', (await eval_('location.hash')) === '#modelos-thomson' && !(await visible('#secciones')));
  await eval_(`__em3d.irModo('modelos','dalton')`); await esperar(1200);

  // letreros: Todos → Al pasar → Ninguno → Todos
  const opacidades = () => eval_(`(()=>{const o=[];__em3d.scene.traverseVisible(s=>{if(s.isSprite&&s.userData.letrero&&s.material.sizeAttenuation)o.push(Math.round(s.material.opacity*100)/100)});return o})()`);
  prueba('Todos: letreros a la vista', (await opacidades()).some(v => v > 0.9));
  // el mouse se lleva a una esquina, lejos de todo letrero
  await c.enviar('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1340, y: 640 });
  await eval_(`document.getElementById('btnLetreros').click()`); await esperar(700);
  const alPasar = await opacidades();
  prueba(`Al pasar: ocultos sin mouse encima (${alPasar.length} letreros)`, alPasar.every(v => v < 0.05));
  await eval_(`document.getElementById('btnLetreros').click()`); await esperar(700);
  prueba('Ninguno: ocultos', (await opacidades()).every(v => v < 0.05));
  await captura('1a_letreros-ninguno');
  await eval_(`document.getElementById('btnLetreros').click()`); await esperar(700);
  prueba('Vuelven a verse', (await opacidades()).some(v => v > 0.9));

  // avance en el menú: la sección visitada queda marcada
  await eval_(`document.getElementById('btnMenu').click()`); await esperar(300);
  prueba('El menú marca las secciones visitadas', await eval_(`document.querySelectorAll('#menu .m-av').length > 0`));
  await eval_(`document.getElementById('btnMenu').click()`); await esperar(200);

  // atenuación al girar la cámara
  const mouse = (type, x, y, buttons = 1) => c.enviar('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons, clickCount: 1 });
  // desde un punto del espacio que no tape ningún recuadro, en cualquier tamaño de pantalla
  const [gx, gy] = await eval_(`(()=>{ const L=document.querySelector('#lienzo canvas'), libre=(x,y)=>document.elementFromPoint(x,y)===L;
    for (let y=innerHeight*0.25; y<innerHeight*0.8; y+=12) for (let x=innerWidth-20; x>innerWidth*0.4; x-=12) if (libre(x,y) && libre(x-60,y+10) && libre(x-100,y+20)) return [Math.round(x), Math.round(y)]; return [innerWidth/2, innerHeight/2]; })()`);
  await mouse('mousePressed', gx, gy); await mouse('mouseMoved', gx - 60, gy + 10); await mouse('mouseMoved', gx - 100, gy + 20); await esperar(300);
  prueba('La barra se atenúa al girar', await eval_(`document.getElementById('app').classList.contains('girando')`));
  await mouse('mouseReleased', 900, 270, 0); await esperar(600);
  prueba('Y vuelve al soltar', !(await eval_(`document.getElementById('app').classList.contains('girando')`)));
}
