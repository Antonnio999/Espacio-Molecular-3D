// Química OA 15 · Elementos y vida: qué elementos forman la Tierra y los seres vivos, sus ciclos, por qué el
// carbono, los elementos traza y los recursos de Chile.
import { seccionDeEscenas } from './comun.js';
import { escenaTierra } from './escenas/tierra_vida.js';
import { escenaCarbono } from './escenas/ciclos.js';
import { escenaNitrogeno } from './escenas/ciclo_nitrogeno.js';
import { escenaCadenas } from './escenas/cadenas.js';
import { escenaTraza } from './escenas/traza.js';
import { escenaRecursos } from './escenas/recursos.js';

const ESCENAS = { tierra: escenaTierra, carbono: escenaCarbono, nitrogeno: escenaNitrogeno, cadenas: escenaCadenas, traza: escenaTraza, recursos: escenaRecursos };
const PARTES = [
  ['tierra', 'Tierra y vida', 'Porcentajes'], ['carbono', 'Carbono', 'Su ciclo'], ['nitrogeno', 'Nitrógeno', 'Su ciclo'],
  ['cadenas', 'C y Si', 'Cadenas'], ['traza', 'Traza', 'Poco, pero vital'], ['recursos', 'Chile', 'Cobre, litio y más'],
];
export const vida = seccionDeEscenas('vida', ESCENAS, PARTES);
