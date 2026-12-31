/* Cálculo del macizo fuera del hilo de la página, para no frenar el formulario */
importScripts('../../taludes/assets/motor.js?v=2', 'macizo.js?v=1');
onmessage = ({data: {id, d, op}}) => { try { postMessage({id, r: self.MACIZO.circular(d, op)}); } catch (e) { postMessage({id, e: e.message}); } };
