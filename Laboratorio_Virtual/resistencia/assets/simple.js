/* Compresión simple · motor de cálculo, sin interfaz.
   Unidades: mm, mm², kPa, N, min, %, y E₅₀ en MPa. Perfiles: rigido (frágil), medio y ductil. */
(() => {
'use strict';
function record(e,c){
 let x=e/c.peak,q=c.profile==='ductil'?c.qu*(1-Math.exp(-3*e/15))/(1-Math.exp(-3)):c.qu*x*Math.exp(1-x)
 let A=c.A0/(1-e/100),d=c.height*e/100
 return {e,q,A,F:q*A/1000,time:e/c.rate,d,h:c.height-d}
}
function bisecar(f,lo,hi){for(let i=0;i<60;i++){let m=(lo+hi)/2;f(m)?hi=m:lo=m}return hi}
function parada(c){ // ISO 17892-7, 6.4: lo que ocurra antes
 let e=15,por='deformación axial del 15 %'
 if(c.profile!=='ductil'){
  if(record(15,c).q<=.8*c.qu){let x=bisecar(v=>record(v,c).q<=.8*c.qu,c.peak,15);if(x<e){e=x;por='descenso del 20 % respecto a la tensión de pico'}}
  if(c.peak+5<e){e=c.peak+5;por='5 puntos porcentuales de deformación tras el pico'}
 }
 return {e,por}
}

/* Ensayo completo. q: {profile, diameter, height, qu, peak, rate}. Una lectura cada 0,025 % hasta la parada */
function ensayo(q){
 let c={...q,A0:Math.PI*q.diameter**2/4};c.fin=parada(c)
 let rows=[];for(let k=0;k*.025<c.fin.e-1e-8;k++)rows.push(record(Math.round(k*25)/1000,c))
 rows.push(record(c.fin.e,c))
 c.rot=record(c.profile==='ductil'?c.fin.e:Math.min(c.peak,c.fin.e),c)
 c.E50=c.rot.q/2/(bisecar(v=>record(v,c).q>=c.rot.q/2,0,c.rot.e)/100)/1000
 return {p:c,rows,rotura:rows.findIndex(r=>r.e>=c.rot.e-1e-8)}
}

const SIM = {record, parada, bisecar, ensayo};
if (typeof module !== 'undefined') module.exports = SIM; else window.SIM = SIM;
})();
