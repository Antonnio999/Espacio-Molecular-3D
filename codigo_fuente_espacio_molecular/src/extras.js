// Pantalla de inicio, ajustes, modo presentación y capturas
import { h, aviso, segmentado, interruptor, interruptorSonido, boton, abrirDialogo, cerrarDialogo, copiarTexto, pestanasTeclado } from './ui.js';
import { MAC, rotulo } from './plataforma.js';
import { dosDedos } from './gestos.js';
import { leer, escribir, borrar, guardarComo, fechaArchivo } from './almacen.js';
import { ajustesTeclas, ajusteCasa, soltarEspera } from './controles.js';
import { GRUPOS_AJUSTES, grupoDe } from './ajustes_calc.js';
import { ESCALAS } from './momentos_calc.js';
import { gruposAcceso, propuestaColores } from './ajustes_acceso.js';
import { acceso } from './accesibilidad.js';
import { TEMAS } from './temas.js';
import { ponerTema3D, tema3D } from './graficos.js';
import logoUOH from './img/logo_uoh.png';
import { SOFTWARE, NAVEGADOR, NOMBRE_GPU, ES_ESCRITORIO } from './dispositivo.js'; // logo oficial de la Universidad de O'Higgins (va dentro de la app)
import { VERSION, botonesNovedad } from './novedad.js';
import { ES_WEB, INSTALADA, botonInstalar, tarjetaInstalar, senalSinInternet, prepararCurso } from './sin_internet.js';
import { NIVELES } from './letreros.js';
import { borrarProgreso } from './progreso.js';
import { armarCurriculo, barraAvance, chipsOA } from './portada_curriculo.js';
import { ponerOpciones, redibujarTodo, bloqueCalculo, dato, cociente } from './notacion_vista.js';
import { opciones as opcionesNotacion } from './notacion_mat.js';
import { DERECHOS, AVISO_USO, AVISO_PERMISO } from './aviso_uso.js';

// versión instalada: la pone tools/build.mjs al armar (la de tauri.conf.json); en Tauri, la del ejecutable
export { VERSION };
export const AUTORIA = 'Espacio Molecular 3D · © 2026 Sebastián Ramírez · Todos los derechos reservados';
// ¿Se abrió desde Espacio Molecular 3D.exe? (el lanzador agrega ?exe=1)
export const EN_EXE = /[?&]exe=1/.test(location.search);
export function cerrarApp() {
  if (window.escritorio && window.escritorio.cerrar) { window.escritorio.cerrar(); return; }
  window.close();
  setTimeout(() => aviso(`Para cerrar la aplicación, apriete <b>${MAC ? '⌘ Q' : 'Alt + F4'}</b>.`, 'info', 4000), 400);
}

const AJ_DEF = { calidad: 'auto', fps: '60', escala: 'normal', polvo: true, piso: false, directo: false, tema: 'claro', v: 2 };

// Cuando el navegador dibuja sin la tarjeta de video: qué es y cómo arreglarlo, paso a paso
export function ayudaSinTarjeta() {
  if (!SOFTWARE) return null;
  const ff = NAVEGADOR === 'firefox';
  const pre = NAVEGADOR === 'edge' ? 'edge' : 'chrome';
  const nombre = NAVEGADOR === 'edge' ? 'Edge' : NAVEGADOR === 'chrome' ? 'Chrome' : ff ? 'Firefox' : 'el navegador';
  const copiar = (t) => {
    const b = h('button', { class: 'btn mini' }, 'Copiar');
    b.addEventListener('click', () => {
      const ok = () => { b.textContent = '✓ Copiada'; setTimeout(() => { b.textContent = 'Copiar'; }, 1800); };
      copiarTexto(t).then((copiado) => { if (copiado) ok(); else aviso(`Escriba la dirección a mano: ${t}`, 'info'); });
    });
    return b;
  };
  const dir = (t) => [h('code', {}, t), ' ', copiar(t)];
  const cerrar = h('li', {}, `Cierre ${nombre} por completo (todas sus ventanas, también la app instalada) y vuelva a abrirlo: si la tarjeta de video falló una vez, el navegador la deja apagada hasta reiniciarse.`);
  if (ES_ESCRITORIO) {
    return h('div', { class: 'sin-tarjeta', role: 'note' },
      h('b', {}, 'La app no pudo usar la tarjeta de video'),
      h('p', {}, `Windows le entregó “${NOMBRE_GPU || 'dibujo por software'}”, que dibuja con el procesador. Suele pasar cuando el controlador de video está desactualizado o falló.`),
      h('ol', {},
        h('li', {}, 'Cierre la aplicación y reinicie el computador.'),
        h('li', {}, 'Si sigue igual, actualice el controlador de video (en computadores con AMD, desde el programa “AMD Software: Adrenalin Edition”; con NVIDIA, desde “GeForce Experience”; con Intel, desde Windows Update).')),
      h('p', { class: 'suave' }, 'Mientras tanto, la app usa un modo liviano para moverse lo mejor posible.'));
  }
  const pasos = ff ? [
    cerrar,
    h('li', {}, 'Si sigue igual, abra Firefox, escriba ', ...dir('about:preferences'), ' en la barra, busque “Rendimiento” y active “Usar aceleración de hardware cuando esté disponible”. Cierre Firefox y ábralo de nuevo.'),
  ] : [
    cerrar,
    h('li', {}, `Si sigue igual, abra ${nombre} (la ventana normal, no la app instalada), pegue en la barra `, ...dir(`${pre}://settings/system`), ' y active “Usar aceleración de gráficos cuando esté disponible”. Apriete “Reiniciar”.'),
    h('li', {}, 'Si sigue igual, pegue ', ...dir(`${pre}://flags/#ignore-gpu-blocklist`), ', cambie “Override software rendering list” a “Enabled” y vuelva a reiniciar.'),
    h('li', {}, 'En Windows también puede ir a Configuración → Sistema → Pantalla → Gráficos, elegir el navegador y marcar “Alto rendimiento”.'),
  ];
  return h('div', { class: 'sin-tarjeta', role: 'note' },
    h('b', {}, 'La app se está dibujando sin la tarjeta de video'),
    h('p', {}, `${nombre} está usando “${NOMBRE_GPU || 'dibujo por software'}”, que dibuja con el procesador: por eso se mueve lento. Para que use la tarjeta de video de este computador:`),
    h('ol', {}, ...pasos,
      h('li', {}, 'Si aún no cambia, actualice el controlador de video (en computadores con AMD, desde el programa “AMD Software: Adrenalin Edition”) y reinicie el computador.')),
    h('p', { class: 'suave' }, 'Mientras tanto, la app usa un modo liviano para moverse lo mejor posible.'));
}

export function cargarAjustes() {
  const g = leer('ajustes', {}) || {};
  // versiones anteriores guardaban 'alta' por defecto: ahora la calidad se ajusta sola según la fluidez
  if (g.v !== 2) { if (!g.calidad || g.calidad === 'alta') g.calidad = 'auto'; g.v = 2; }
  ponerOpciones(g.notacion); // la notación de los cálculos (si lo guardado no vale, queda la de base)
  return { ...AJ_DEF, ...g };
}
export function guardarAjustes(app) { escribir('ajustes', app.ajustes); }

// Cambia la paleta de colores de toda la aplicación (paneles, fondo y etiquetas 3D)
export function aplicarTema(app, id, reconstruir) {
  const t = TEMAS.find(x => x.id === id) ? id : 'claro';
  if (t === 'claro') delete document.documentElement.dataset.tema; else document.documentElement.dataset.tema = t;
  ponerTema3D(t);
  const barra = document.querySelector('meta[name="theme-color"]'); // la barra del teléfono acompaña a la paleta (solo la web la trae)
  if (barra) barra.content = getComputedStyle(document.documentElement).getPropertyValue('--fondo').trim();
  app.luz.aplicar();
  if (app.polvo) app.polvo.material.opacity = tema3D().polvo;
  if (reconstruir && app.modoId) app.irModo(app.modoId, app.subId); // las etiquetas 3D se vuelven a dibujar con la nueva paleta
}
export function selectorTemas(app, compacto, alCambiar) {
  const cont = h('div', { class: compacto ? 'pt-temas' : 'temas', role: 'group', 'aria-label': 'Paleta de colores' });
  const nombre = h('b', { class: 'pt-tema-n' }, (TEMAS.find(t => t.id === app.ajustes.tema) || TEMAS[0]).nombre);
  if (compacto) cont.append(h('small', {}, 'Colores:'), nombre);
  const botones = TEMAS.map(t => {
    const mues = t.muestra.map(c => h('span', { style: { background: c } }));
    const b = compacto
      ? h('button', { class: 'tema-p', title: `${t.nombre}: ${t.uso}`, 'aria-label': t.nombre, 'aria-pressed': String(app.ajustes.tema === t.id) }, ...mues)
      : h('button', { class: 'tema-b', 'aria-pressed': String(app.ajustes.tema === t.id) }, h('span', { class: 'tema-mues' }, ...mues), h('b', {}, t.nombre), h('small', {}, t.uso));
    b.addEventListener('click', () => {
      app.ajustes.tema = t.id; guardarAjustes(app);
      botones.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      nombre.textContent = t.nombre;
      aplicarTema(app, t.id, true);
      if (alCambiar) alCambiar(t);
    });
    return b;
  });
  cont.append(...botones);
  return cont;
}

// Diagnóstico en vivo: cuadros por segundo, nitidez y tarjeta de video
function medidorRendimiento(app) {
  const p = h('p', { class: 'ptxt rend' });
  const pintar = () => {
    if (!p.isConnected) return;
    const c = app.calidad;
    const fps = Math.round(c.fps || 0);
    const quieto = app.reposo.quieto; // nada se mueve: no se redibuja, y un número de cuadros solo confundiría
    p.innerHTML = `Ahora: <b>${quieto ? 'en reposo (nada se mueve, se ahorra batería)' : `${fps || '…'} cuadros por segundo`}</b> · nitidez ${Math.round(c.actual * 100)} %${app.gpu ? ` · tarjeta de video: ${app.gpu.replace(/[<>&]/g, '')}` : ''}`
      
      + (!quieto && fps && fps <= 32 && c.sinMejora ? '<br>El navegador limita la app a unos 30 cuadros por segundo: revise que el “ahorro de energía” del navegador o de Windows esté apagado y que el computador esté enchufado.' : '');
    setTimeout(pintar, 1000);
  };
  setTimeout(pintar, 50);
  return p;
}

export function aplicarAjustes(app) {
  const a = app.ajustes;
  app.calidad.poner(a.calidad);
  app.polvo.visible = a.polvo && !acceso().calma;
  app.raiz.classList.toggle('grande', a.escala === 'grande');
  app.ajustar();
}

/* ---------- captura de imagen ---------- */
// La vista 3D como está, sobre el color de fondo. Se dibuja y se copia en el mismo instante (sin esperar nada):
// la tarjeta de video borra la imagen apenas la muestra. anchoMax: achica la copia (para guardarla en el cuaderno).
export function imagenDeVista(app, { anchoMax = 0 } = {}) {
  const r = app.renderer;
  const fondo = getComputedStyle(document.documentElement).getPropertyValue('--fondo').trim() || '#FFFFFF';
  r.setClearColor(fondo, 1);
  r.render(app.scene, app.camera);
  const k = anchoMax && r.domElement.width > anchoMax ? anchoMax / r.domElement.width : 1;
  const lienzo = document.createElement('canvas');
  lienzo.width = Math.round(r.domElement.width * k); lienzo.height = Math.round(r.domElement.height * k);
  lienzo.getContext('2d').drawImage(r.domElement, 0, 0, lienzo.width, lienzo.height);
  if (app.interrogar) app.interrogar.pintarEn(lienzo.getContext('2d'), lienzo.width, lienzo.height);
  if (app.pizarra) app.pizarra.pintarEn(lienzo.getContext('2d'), lienzo.width, lienzo.height);
  r.setClearColor(0x000000, 0);
  app.despertar(); // la captura dejó el fondo pintado en la pantalla
  return lienzo;
}
export function firmar(lienzo) {
  const cx = lienzo.getContext('2d');
  const t = Math.max(11, Math.round(lienzo.height * 0.014));
  cx.font = `700 ${t}px Nunito, sans-serif`; cx.textAlign = 'right'; cx.textBaseline = 'bottom';
  // letra oscura o clara según lo que haya debajo (la paleta puede ser oscura), con un borde del tono contrario por si cruza el modelo
  const ancho = Math.min(lienzo.width, Math.ceil(cx.measureText(AUTORIA).width) + t), alto = Math.ceil(t * 1.6);
  const px = cx.getImageData(lienzo.width - ancho, Math.max(0, lienzo.height - Math.ceil(t * 2.2)), ancho, alto).data;
  let luz = 0;
  for (let i = 0; i < px.length; i += 4) luz += 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2];
  const oscuro = luz / (px.length / 4) < 128;
  cx.lineJoin = 'round'; cx.lineWidth = Math.max(2, t * 0.24);
  cx.strokeStyle = oscuro ? 'rgba(12, 18, 28, 0.6)' : 'rgba(255, 255, 255, 0.7)';
  cx.strokeText(AUTORIA, lienzo.width - t, lienzo.height - t * 0.8);
  cx.fillStyle = oscuro ? 'rgba(255, 255, 255, 0.86)' : 'rgba(23, 32, 46, 0.78)';
  cx.fillText(AUTORIA, lienzo.width - t, lienzo.height - t * 0.8);
  return lienzo;
}
export async function capturar(app, nombre) {
  const lienzo = firmar(imagenDeVista(app));
  const blob = await new Promise((ok) => lienzo.toBlob(ok, 'image/png'));
  if (!blob) { aviso('No se pudo crear la imagen.', 'alerta'); return; }
  const res = await guardarComo(`${nombre || 'Espacio Molecular 3D'} ${fechaArchivo()}.png`, blob, 'image/png', '.png', 'Imagen PNG');
  if (res === 'dialogo') aviso('Imagen guardada.', 'ok', 2400);
  else if (res === 'descarga') aviso('Imagen guardada en la carpeta Descargas.', 'ok', 2600);
}

/* ---------- notación de los cálculos (Fase 9A) ---------- */
// Se guarda todo en app.ajustes.notacion = { numero, cifras, division, resta, unidades }. Al cambiar una opción solo se
// vuelve a escribir el texto de los cálculos (redibujarTodo): la escena, el reproductor y lo escrito no se tocan.
function ajustesNotacion(app) {
  const o = opcionesNotacion(app.ajustes.notacion);
  const poner = (clave, valor) => {
    app.ajustes.notacion = { ...opcionesNotacion(app.ajustes.notacion), [clave]: valor };
    ponerOpciones(app.ajustes.notacion);
    guardarAjustes(app);
    redibujarTodo();
  };
  const ejemplo = bloqueCalculo(cociente(dato('36,04', 'g'), dato('18,02', 'g/mol')), { d: 2, titulo: 'Ejemplo: 36,04 g de agua' });
  return [
    h('p', { class: 'ptxt suave' }, 'Elija cómo se escriben los cálculos que ve el estudiante. Solo cambia la forma de escribir: los resultados valen lo mismo y lo que ya escribió no se borra.'),
    h('p', { class: 'ptxt nm-rotulo' }, 'Número del resultado'),
    segmentado([['decimal', 'Decimal'], ['irreducible', 'Fracción irreducible'], ['equivalente', 'Fracción equivalente']], o.numero, (v) => poner('numero', v)),
    h('p', { class: 'ptxt nm-rotulo' }, 'Cifras significativas'),
    segmentado([['estandar', 'Estándar'], ['2', '2'], ['3', '3'], ['4', '4']], o.cifras ? String(o.cifras) : 'estandar', (v) => poner('cifras', v === 'estandar' ? null : +v)),
    h('p', { class: 'ptxt nm-rotulo' }, 'División'),
    segmentado([['fraccion', 'Fracción vertical'], ['barra', 'Barra (a/b)'], ['dospuntos', 'Dos puntos (a : b)'], ['obelo', 'Óbelo (a ÷ b)'], ['inverso', 'Inverso multiplicativo (a · b⁻¹)']], o.division, (v) => poner('division', v)),
    h('p', { class: 'ptxt nm-rotulo' }, 'Resta'),
    segmentado([['clasica', 'Clásica (a − b)'], ['opuesto', 'Suma del inverso aditivo (a + (−b))']], o.resta, (v) => poner('resta', v)),
    h('p', { class: 'ptxt nm-rotulo' }, 'Análisis dimensional'),
    segmentado([['integrada', 'Integrado'], ['separada', 'Separado']], o.unidades, (v) => poner('unidades', v)),
    ejemplo,
  ];
}

/* ---------- ajustes ---------- */
// Por categorías (ajustes_calc.js): se ve una a la vez. Lo que hay en cada una lo dice la lista; aquí se arma cada ajuste con su mismo nombre
const nota = (t) => h('p', { class: 'ptxt suave' }, t), interrs = (...l) => h('div', { class: 'interrs' }, ...l);
let ultimaCategoria = GRUPOS_AJUSTES[0].id; // se recuerda mientras la app esté abierta
/** ir: una categoría ('teclado') o un ajuste ('casa'), que queda a la vista, con el foco y marcado un momento */
export function abrirAjustes(app, origen, { ir } = {}) {
  const cuerpo = document.getElementById('ajustesCuerpo'), barra = document.getElementById('ajPestanas'), ventana = document.getElementById('ajustes');
  const a = app.ajustes;
  const cambiar = (k, v) => { a[k] = v; guardarAjustes(app); aplicarAjustes(app); };
  const propuesta = propuestaColores(app), acc = gruposAcceso(app), casa = ajusteCasa(app, () => guardarAjustes(app));
  const ARMA = {
    paleta: () => [nota('Elija la que mejor se vea en su sala. Cambia el fondo, los paneles, las letras y las etiquetas del espacio 3D.'), selectorTemas(app, false, () => propuesta.pintar()), propuesta],
    atomos: () => acc.atomos(),
    menus: () => [segmentado([['normal', 'Normal'], ['grande', 'Grande']], a.escala, (v) => cambiar('escala', v))],
    letreros: () => [segmentado(NIVELES, app.letreros.nivel, (v) => app.ponerLetreros(v)), nota('“Al pasar” muestra cada letrero solo cuando el mouse (o el dedo) está cerca. También se cambia con el botón Letreros.')],
    frases: () => [interrs(interruptor('Mostrar frases de ayuda', app.anuncio.activas(), (v) => app.anuncio.activas(v))), nota('Son las frases que acompañan a cada escena, sobre los controles. Los avisos que explican un botón se muestran igual. También se esconden y vuelven con «Frase de ayuda», en Más.')],
    escena: () => [interrs(
      interruptor('Mostrar un piso con sombras', a.piso, (v) => { cambiar('piso', v); app.ponerPiso(v); }),
      interruptor('Partículas de fondo (dan profundidad al espacio)', a.polvo, (v) => cambiar('polvo', v)))],
    leer: () => acc.leer(),
    voz: () => acc.voz(),
    sonido: () => [interrs(interruptorSonido()), nota('Sonidos suaves al tocar, armar y ver cada fenómeno. Parten apagados y la app recuerda lo que elija. También se cambia con el botón del parlante o con la tecla U.')],
    movimiento: () => acc.movimiento(),
    dedos: () => [segmentado([['orbitar', 'Orbitar (girar la vista)'], ['zoom', 'Hacer zoom']], dosDedos(app), (v) => { a.dosDedos = v; guardarAjustes(app); }), nota(`Pellizcar siempre hace zoom. Con “Orbitar”, deslizar dos dedos en el trackpad (o un dedo sobre el Magic Mouse) gira la vista; con “Hacer zoom”, los acerca o los aleja. ${MAC ? 'Para desplazar la vista, mantenga ⌥ Opción y arrastre.' : 'Para desplazar la vista, arrastre con el botón derecho. Si no usa trackpad, no cambia nada.'}`)],
    calidad: () => [segmentado([['auto', 'Automática (nítida)'], ['alta', 'Alta'], ['media', 'Media'], ['baja', 'Ahorro (batería)']], a.calidad, (v) => cambiar('calidad', v)),
      nota('En “Automática” la imagen se vuelve un poco menos nítida cuando el equipo no alcanza a moverla con fluidez, y vuelve a la nitidez completa cuando puede. Si el equipo anda lento o se calienta, elija “Ahorro (batería)”. En el teléfono, “Ahorro” además deja de suavizar los bordes desde la próxima vez que abra la app.'),
      medidorRendimiento(app), ayudaSinTarjeta()],
    cuadros: () => [segmentado([['60', '60 parejos (gasta menos)'], ['max', 'Lo máximo de la pantalla']], a.fps === 'max' ? 'max' : '60', (v) => cambiar('fps', v)),
      nota('Con 60 se ve fluido y el computador trabaja y se calienta menos. En pantallas de 120 o 144 Hz se dibuja un cuadro de cada dos, siempre parejo.')],
    sueltas: () => acc.sueltas(() => casa.pintar()),
    casa: () => [casa],
    teclas: () => [nota('Se usan en el Laboratorio libre y en Formación de enlaces. Toque una tecla para cambiarla.'), ajustesTeclas(app, () => { guardarAjustes(app); casa.pintar(); })],
    sala: () => [h('p', { class: 'ptxt nm-rotulo' }, 'Tamaño de la letra'),
      segmentado(ESCALAS.map((k, i) => [String(k), ['Más chica', 'Normal', 'Grande', 'Muy grande'][i]]), String(a.letraClase || 1), (v) => { a.letraClase = +v; guardarAjustes(app); app.momentos.alDia(); }),
      interrs(interruptor('Mostrar las respuestas de inmediato', a.ocultarRespuestas === false, (v) => { a.ocultarRespuestas = !v; guardarAjustes(app); app.momentos.alDia(); }),
        interruptor('Mostrar los minutos de la clase', a.relojClase !== false, (v) => { a.relojClase = v; guardarAjustes(app); app.secuencia.pintar(); })),
      nota('Solo cambian lo que se proyecta. En la sala también están en «⋯» y en el reloj.')],
    notacion: () => ajustesNotacion(app),
    curso: () => [nota('Una pantalla para proyectar, con el código y los pasos para que cada estudiante deje la aplicación guardada en su celular y la use sin internet.'), h('div', { class: 'acciones' }, boton('Preparar el curso', () => prepararCurso(origen)))],
    abrir: () => [interrs(interruptor('Entrar directo al último modo usado', a.directo, (v) => cambiar('directo', v)))],
    instalar: () => [h('p', { class: 'ptxt' }, senalSinInternet(VERSION)),
      nota(INSTALADA
        ? 'Ya está usando la aplicación instalada: abre sin internet. Cuando sale una versión nueva, la guarda aparte y le pregunta antes de cambiar.'
        : 'Al instalarla, se abre desde un ícono en su propia ventana, sin la barra del navegador, y funciona sin internet. En Chrome o Edge use este botón; en el iPhone, Compartir → Agregar a pantalla de inicio.'),
      h('div', { class: 'acciones' }, botonInstalar())],
    datos: () => [h('div', { class: 'acciones' },
      boton('Borrar lo construido en el laboratorio', function () { borrar('lab'); app.extra.labBorrado = true; this.textContent = '✓ Se borró lo construido en el laboratorio'; }),
      boton('Borrar el progreso de los desafíos', function () { borrar('desafios'); this.textContent = '✓ Se borró el progreso de los desafíos'; }),
      boton('Borrar el avance de las secciones', function () { borrarProgreso(); if (app.sesion) app.sesion.borrarTodo(); if (app.borrarTickets) app.borrarTickets(); this.textContent = '✓ Se borró el avance'; }),
      boton('Borrar el cuaderno', function () {
        // pide un segundo toque: las notas y las imágenes no se pueden recuperar
        if (this.dataset.seguro !== '1') { this.dataset.seguro = '1'; this.textContent = '¿Seguro? Toque otra vez para borrar notas e imágenes'; this.classList.add('peligro'); return; }
        if (app.borrarCuaderno) app.borrarCuaderno();
        this.textContent = '✓ Se borró el cuaderno'; this.classList.remove('peligro'); this.disabled = true;
      })), nota('Lo construido y los ajustes se guardan solo en este computador.')],
    uso: () => [nota(`Espacio Molecular 3D · versión ${VERSION}. Funciona sin internet.`), nota(`${DERECHOS} ${AVISO_USO} ${AVISO_PERMISO}`)],
  };
  const hay = ([, , , , solo]) => solo !== 'web' || ES_WEB;
  cuerpo.replaceChildren(...GRUPOS_AJUSTES.map((g) => h('div', { id: `aj-${g.id}`, class: 'aj-grupo', role: 'tabpanel', 'aria-labelledby': `ajt-${g.id}`, hidden: true },
    ...g.l.filter(hay).map((x) => h('section', { class: 'aj-s', 'data-aj': x[0], 'aria-label': x[1] }, h('h3', {}, x[1]), ...ARMA[x[0]]())))));
  function mostrar(id) {
    ultimaCategoria = id;
    for (const b of barra.children) b.setAttribute('aria-selected', String(b.dataset.g === id));
    for (const p of cuerpo.children) p.hidden = p.id !== `aj-${id}`;
    cuerpo.parentElement.scrollTop = 0;
  }
  if (!barra.children.length) { barra.append(...GRUPOS_AJUSTES.map((g) => h('button', { id: `ajt-${g.id}`, class: 'aj-t', role: 'tab', 'data-g': g.id, 'aria-controls': `aj-${g.id}` }, g.t))); pestanasTeclado(barra); }
  barra.onclick = (e) => { const b = e.target.closest('.aj-t'); if (b) mostrar(b.dataset.g); };
  mostrar((ir && grupoDe(ir)) || ultimaCategoria);
  const s = ir && cuerpo.querySelector(`[data-aj="${ir}"]`);
  abrirDialogo(ventana, { origen: origen || document.activeElement, alCerrar: soltarEspera });
  if (s) {
    // el foco va a lo elegido, al primer control que se vea o, si no hay, al título
    const l = [...s.querySelectorAll('button, input, select, summary')].filter((e) => e.getClientRects().length), foco = l.find((e) => e.matches('[aria-pressed="true"]:not(.interr)')) || l[0] || s.firstChild;
    if (!l.length) foco.tabIndex = -1;
    foco.focus({ preventScroll: true }); s.scrollIntoView({ block: s.offsetHeight > cuerpo.parentElement.clientHeight ? 'start' : 'center' }); s.classList.add('aj-aqui'); setTimeout(() => s.classList.remove('aj-aqui'), 2600);
  }
}

/* ---------- pantalla de inicio ---------- */
export function construirPortada(app, MODOS, GRUPOS) {
  const p = document.getElementById('portada');
  const ult = leer('ultimo', null);
  const defUlt = ult && MODOS.find(m => m.id === ult.id && m.grupo !== 'oculto');
  const subUlt = defUlt && defUlt.subs ? defUlt.subs.find(s => s.id === ult.sub) : null;
  p.innerHTML = '';
  const tarjetas = MODOS.filter(m => m.grupo !== 'oculto' && m.id !== 'libre').map(m => {
    const g = GRUPOS.find(x => x.id === m.grupo);
    const tema = g ? (g.nombre.match(/^Tema \d/) || [g.id === 'exp' ? 'Experimentos' : 'Práctica'])[0] : '';
    const el = h('button', { class: 'tarjeta', title: m.desc, onclick: () => app.irModo(m.id) },
      h('span', { class: 'tj-ico', html: m.icono }),
      h('span', { class: 'tj-txt' }, h('small', {}, tema, chipsOA(m.id)), h('b', {}, m.nombre), h('span', {}, m.desc), barraAvance(m)));
    return { el, modo: m.id };
  });
  const acciones = h('div', { class: 'pt-acc' },
    h('button', { class: 'pt-lab', onclick: () => app.irModo('libre') },
      h('b', {}, 'Laboratorio libre'), h('span', {}, 'Un espacio vacío para construir átomos y moléculas')),
    defUlt ? h('button', { class: 'pt-cont', onclick: () => app.irModo(defUlt.id, ult.sub) },
      h('small', {}, 'Continuar'), h('b', {}, subUlt ? `${defUlt.nombre} · ${subUlt.nombre}` : defUlt.nombre), h('span', {}, 'Enter')) : null);
  const cont = h('div', { class: 'pt-tarjetas' }, ...tarjetas.map(t => t.el));
  const caja = h('div', { class: 'pt-caja' });
  const cur = armarCurriculo(app, MODOS, { tarjetas, caja, cont, acciones, vista: app.subId, alEncajar: () => encajarPortada(app) });
  p.append(caja);
  caja.append(...[
      h('div', { class: 'pt-marca' },
        h('div', { class: 'pt-logo', html: '<svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><defs><linearGradient id="emF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3D85FF"/><stop offset="1" stop-color="#1443B0"/></linearGradient><radialGradient id="emO" cx="0.36" cy="0.3" r="0.78"><stop offset="0" stop-color="#FF9A8F"/><stop offset="0.5" stop-color="#E8402F"/><stop offset="1" stop-color="#A11A15"/></radialGradient><radialGradient id="emH" cx="0.36" cy="0.3" r="0.8"><stop offset="0" stop-color="#FFFFFF"/><stop offset="0.6" stop-color="#EDF1F7"/><stop offset="1" stop-color="#AEB9CB"/></radialGradient></defs><rect x="6" y="6" width="244" height="244" rx="58" fill="url(#emF)"/><path d="M64 14h128a52 52 0 0 1 52 52v10C190 52 66 52 12 76V66a52 52 0 0 1 52-52z" fill="#FFFFFF" opacity="0.09"/><ellipse cx="128" cy="214" rx="84" ry="12" fill="#0B2C7A" opacity="0.35"/><g stroke="#DCE5F5" stroke-width="20" stroke-linecap="round"><line x1="128" y1="112" x2="58" y2="170"/><line x1="128" y1="112" x2="198" y2="170"/></g><circle cx="128" cy="108" r="54" fill="url(#emO)"/><circle cx="56" cy="172" r="33" fill="url(#emH)"/><circle cx="200" cy="172" r="33" fill="url(#emH)"/></svg>' }),
        h('div', {}, h('h1', {}, 'Espacio Molecular ', h('span', {}, '3D')), h('p', {}, 'Simulador de química · Ciencias Naturales'))),
      ayudaSinTarjeta(), ES_WEB ? tarjetaInstalar() : null,
      acciones, cur.barra, cur.res, cont, cur.mapa,
      h('div', { class: 'pt-pie' },
        boton('Ideas para la clase', () => abrirDialogo(document.getElementById('guia'))),
        boton('Glosario', () => app.abrirGlosario()),
        h('button', { class: 'btn pt-docente', 'aria-pressed': String(!!app.ajustes.docente), title: `Elija la clase y proyecte: el modelo en grande, los momentos y las preguntas (${rotulo('docente')})`, onclick: (e) => app.alternarDocente(e.currentTarget) }, app.ajustes.docente ? 'Modo docente: activado' : 'Modo docente'),
        boton('Cómo se usa', () => abrirDialogo(document.getElementById('ayuda'), { tecla: 'F1' })),
        boton('Ajustes', () => abrirAjustes(app)),
        botonInstalar('primario'),
        ...botonesNovedad(), // "Actualizar a vX.Y.Z": solo aquí y solo si hay una versión oficial más nueva
        interruptor('Al abrir, entrar directo al último modo', app.ajustes.directo, (v) => { app.ajustes.directo = v; guardarAjustes(app); }),
        EN_EXE ? boton('Cerrar la aplicación', cerrarApp, 'pt-salir') : null)].filter(Boolean));
  p.append(selectorTemas(app, true));
  const logo = h('img', { class: 'pt-inst', src: logoUOH, alt: "Universidad de O'Higgins", draggable: 'false' });
  logo.addEventListener('error', () => { logo.hidden = true; }); // si el archivo del logo no está, no se muestra nada
  // abajo a la derecha: derechos de autor y, a su lado, la versión instalada (la misma que dice Ajustes)
  p.append(logo, h('div', { class: 'pt-esquina' },
    h('p', { class: 'pt-autor', title: AVISO_USO }, 'Creado por Sebastián Ramírez · © 2026 · Todos los derechos reservados'),
    ES_WEB ? senalSinInternet() : null,
    h('span', { class: 'pt-version', title: `Espacio Molecular 3D, versión ${VERSION}` }, `v${VERSION}`)));
  p.dataset.continuar = defUlt ? JSON.stringify([defUlt.id, ult.sub]) : '';
  cur.pintar();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => encajarPortada(app));
}

// Ajusta la pantalla de inicio al tamaño de la ventana: prueba con 5, 4 y 3 columnas de tarjetas y se queda con la que
// muestra todo más grande. La letra nunca baja de su tamaño normal: si no cabe entera, la pantalla se desliza (con-scroll)
export function encajarPortada(app) {
  const p = document.getElementById('portada'), caja = p && p.querySelector('.pt-caja');
  if (!caja || p.hidden) return;
  p.classList.remove('con-scroll');
  const cs = getComputedStyle(p), num = (v) => parseFloat(v) || 0, pl = num(cs.paddingLeft);
  const aw = p.clientWidth - pl - num(cs.paddingRight), ah = p.clientHeight - num(cs.paddingTop) - num(cs.paddingBottom);
  if (aw <= 40 || ah <= 40) return;
  const enMapa = caja.classList.contains('en-mapa'), cel = app.compacto();
  // en pantallas grandes se agranda un poco (se lee mejor proyectado)
  const base = (app.ajustes.escala === 'grande' ? 1.18 : 1) * (p.clientWidth > 1500 && p.clientHeight > 820 ? 1.15 : 1);
  caja.classList.remove('sin-desc', 'justa', 'apilada');
  const medir = (c, ancho) => { caja.style.width = ancho + 'px'; caja.style.setProperty('--cols', c); return caja.offsetHeight; };
  caja.style.zoom = '1';
  // al medir se cuentan todas las tarjetas: filtrar no cambia el tamaño de la pantalla
  caja.classList.add('midiendo');
  let mejor = null;
  if (cel) { // celular: a todo el ancho y siempre se desliza
    mejor = { c: aw > 520 ? 3 : 2, ancho: aw, s: 0 }; medir(mejor.c, aw);
    // con letra grande o un celular angosto, «Estequiometría» no cabe al lado de su ícono: el ícono pasa arriba (5 px se los presta el margen)
    caja.classList.toggle('apilada', [...caja.querySelectorAll('.tarjeta b')].some((b) => b.scrollWidth > b.clientWidth + 5));
  }
  else {
    const probar = () => {
      mejor = null;
      for (const [c, ancho] of enMapa ? [[3, Math.min(960, aw)]] : [5, 4, 3].map((c) => [c, c * 236 + (c - 1) * 10])) {
        if (ancho > aw && c > 3) continue;
        const s = Math.min(base, aw / ancho, ah / medir(c, ancho));
        if (!mejor || s > mejor.s + 0.03) mejor = { c, ancho: Math.min(ancho, aw), s };
      }
    };
    probar();
    // si no cabe todo, las tarjetas dejan solo su tema y su nombre: así se ven los 19 módulos de una vez
    if (mejor.s < 1 && !enMapa) { caja.classList.add('sin-desc'); probar(); }
    if (mejor.s < 1) { caja.classList.add('justa'); probar(); } // y la cabecera se achica un poco
  }
  caja.classList.remove('midiendo');
  const desliza = mejor.s < 1, s = desliza ? 1 : Math.floor(Math.max(1, mejor.s * 0.985) * 1000) / 1000;
  caja.style.width = mejor.ancho + 'px';
  caja.style.setProperty('--cols', mejor.c);
  caja.style.zoom = String(s);
  p.style.setProperty('--pt-w', mejor.ancho + 'px');
  p.classList.toggle('con-scroll', desliza);
  // el fondo se aclara justo detrás de las tarjetas y deja ver las moléculas a la derecha
  const cubre = Math.min(1, (pl + mejor.ancho * s) / p.clientWidth);
  p.style.setProperty('--pt-a', Math.round(cubre * 92) + '%');
  p.style.setProperty('--pt-b', Math.min(100, Math.round(cubre * 100 + 28)) + '%');
}
