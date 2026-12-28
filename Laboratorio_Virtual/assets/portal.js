/* Laboratorio Virtual · contenido del portal. Los ensayos salen de los catálogos de cada laboratorio
   (ENSAYOS en identificacion/assets/ident.js, compactacion/assets/compact.js, agua/assets/agua.js, assets/lab.js y deformabilidad/assets/deform.js): al añadir uno allí, aparece aquí sin tocar nada más. */
(() => {
'use strict';
const RAIZ = {identificacion: 'identificacion/', compactacion: 'compactacion/', agua: 'agua/', resistencia: 'resistencia/', deformabilidad: 'deformabilidad/'};
const GRUPOS = [
  {id: 'identificacion', nombre: 'Identificación', pregunta: '¿Qué suelo es y cómo cambia con el agua?', abrir: 'Ver los ensayos de identificación', catalogo: () => IDE.ENSAYOS},
  {id: 'compactacion', nombre: 'Compactación', pregunta: '¿Con cuánta agua queda más denso un relleno y cuánto soporta?', abrir: 'Ver los ensayos de compactación', catalogo: () => COM.ENSAYOS},
  {id: 'agua', nombre: 'Agua en el suelo', pregunta: '¿Con qué facilidad pasa el agua por el terreno?', abrir: 'Ver los ensayos con agua', catalogo: () => AGU.ENSAYOS},
  {id: 'resistencia', nombre: 'Resistencia', pregunta: '¿Cuánta carga aguanta el suelo antes de romper?', abrir: 'Comparar los ensayos de resistencia', catalogo: () => LAB.ENSAYOS},
  {id: 'deformabilidad', nombre: 'Deformabilidad y expansividad', pregunta: '¿Cuánto asienta, se hunde o se hincha?', abrir: 'Comparar los ensayos de deformabilidad', catalogo: () => DEF.ENSAYOS}
];

/* Parámetro, para qué sirve, ensayos que lo dan [grupo, id, texto, ancla] y tema de los apuntes */
const PARAMETROS = [
  ['Curva granulométrica, C<sub>u</sub> y C<sub>c</sub>', 'Qué parte hay de cada tamaño y si el suelo está bien graduado', [['identificacion', 'granulometria', 'Granulometría']], 2],
  ['Símbolo SUCS y grupo AASHTO', 'Clasificar el suelo y prever cómo se comportará', [['identificacion', 'granulometria', 'Granulometría'], ['identificacion', 'atterberg', 'Límites de Atterberg']], 2],
  ['Límites líquido y plástico, LL y LP', 'Con qué humedad fluye un suelo fino y con cuál deja de ser plástico', [['identificacion', 'atterberg', 'Límites de Atterberg']], 2],
  ['Índice de plasticidad, IP', 'Clasificar los finos y prever la expansividad', [['identificacion', 'atterberg', 'Límites de Atterberg']], 2],
  ['Densidad seca máxima y humedad óptima', 'Con cuánta agua hay que compactar un relleno', [['compactacion', 'proctor', 'Proctor']], 3],
  ['Grado de compactación, GC', 'Si una tongada queda tan densa como pide el proyecto', [['compactacion', 'proctor', 'Proctor']], 3],
  ['Índice CBR', 'Cuánto soporta un relleno o una explanada', [['compactacion', 'cbr', 'CBR']], 3],
  ['Coeficiente de permeabilidad, k', 'Cuánta agua atraviesa un terreno', [['agua', 'permeabilidad', 'Permeabilidad']], 6],
  ['Resistencia sin drenaje, s<sub>u</sub>', 'Estabilidad a corto plazo en arcilla saturada', [['resistencia', 'simple', 'Compresión simple'], ['resistencia', 'confinada', 'Compresión confinada'], ['resistencia', 'triaxial', 'Triaxial UU', '#uu']], 7],
  ['Cohesión y rozamiento efectivos, c′ y φ′', 'Estabilidad a largo plazo, empujes y cimentaciones', [['resistencia', 'triaxial', 'Triaxial CU', '#cu'], ['resistencia', 'triaxial', 'Triaxial CD', '#cd'], ['resistencia', 'corte', 'Corte directo']], 7],
  ['Índices C<sub>c</sub> y C<sub>s</sub>, y módulo E<sub>m</sub>', 'Cuánto asienta una arcilla', [['deformabilidad', 'edometrico', 'Edométrico']], 5],
  ['Presión de preconsolidación, σ′<sub>p</sub>', 'La mayor carga que ha soportado el terreno', [['deformabilidad', 'edometrico', 'Edométrico']], 5],
  ['Coeficiente de consolidación, c<sub>v</sub>', 'Cuánto tarda en asentar', [['deformabilidad', 'edometrico', 'Edométrico']], 5],
  ['Potencial de colapso, I<sub>c</sub>', 'Si un suelo seco o un relleno se hunde al mojarse', [['deformabilidad', 'colapso', 'Colapso']], 3],
  ['Hinchamiento libre', 'Si un suelo es expansivo y si vale para terraplén', [['deformabilidad', 'hinchamiento', 'Hinchamiento libre']], 3],
  ['Presión de hinchamiento, p<sub>h</sub>', 'Si una cimentación ligera se puede levantar', [['deformabilidad', 'presion', 'Presión de hinchamiento']], 5],
  ['Cambio potencial de volumen', 'Primera valoración de la expansividad', [['deformabilidad', 'lambe', 'Lambe']], 2]
];
const TEMAS = {2: 'Identificación y clasificación', 3: 'Compactación', 5: 'Consolidación y asientos', 6: 'El agua en el suelo', 7: 'Resistencia al corte'};

const PORTAL = {RAIZ, GRUPOS, PARAMETROS, TEMAS};
if (typeof module !== 'undefined') module.exports = PORTAL; else window.PORTAL = PORTAL;
})();
