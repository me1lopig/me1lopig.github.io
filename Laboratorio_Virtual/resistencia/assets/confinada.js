/* Compresión confinada sin consolidar ni drenar · motor de cálculo, sin interfaz.
   Unidades: m y kN/m³ en el terreno; mm, mm², kPa, N, min y % en la probeta; E₅₀ en MPa. */
(() => {
'use strict';
const fmt = (x, n = 2) => x.toFixed(n).replace('.', ',');

/* Tensiones a la profundidad z. layers: [[espesor, γ natural, γ saturado]…]; nf: profundidad del nivel freático */
function tensiones({z,nf,ko,layers}){
 let depth=0,sv=0
 for(let [h,g,gs] of layers){
 if(!(h>0&&h<=2000&&g>0&&g<=50&&gs>9.81&&gs<=50&&gs>=g))throw Error('Revisa los estratos. El espesor debe ser positivo y γ sat. debe ser mayor que 9,81 y al menos igual a γ natural.')
 let bottom=Math.min(depth+h,z),dz=Math.max(0,bottom-depth),dry=Math.max(0,Math.min(nf,bottom)-depth)
 sv+=dry*g+(dz-dry)*gs;depth+=h
 }
 if(depth<z-1e-8)throw Error('El perfil llega a '+fmt(depth)+' m. Añade espesor hasta cubrir la muestra.')
 let u=9.81*Math.max(0,z-nf),eff=sv-u,sh=eff*ko+u
 return {depth,sv,u,eff,sh}
}

/* Lectura j, de 0 a 190: del paso 20 al 40 se aplica la presión lateral y después se acorta un 0,1 % por paso */
function lectura(j,pressure,p){
 let S=pressure*Math.min(1,Math.max(0,(j-20)/20)),e=Math.max(0,j-40)/10,r=e/p.ep,A=p.A0/(1-e/100),d=p.H*e/100,qf=(p.N-1)*pressure+2*p.c*Math.sqrt(p.N)
 let q=qf*(r<=1?r*(2-r):1-p.loss*(e-p.ep)/(15-p.ep))
 return {S,e,A,d,qf,q,F:q*A/1000,T:S+q,h:p.H-d,min:d/p.rate,R:q/2,C:S+q/2,E:qf/2/(p.ep/100*(1-Math.sqrt(.5)))/1000}
}

/* Ensayo completo. q: {D, H, phi, c, ep, loss, rate, S}. Devuelve cada lectura con y sin presión lateral */
function ensayo(q){
 let sin=Math.sin(q.phi*Math.PI/180),p={...q,N:(1+sin)/(1-sin),A0:Math.PI*q.D**2/4}
 return {p,rows:Array.from({length:191},(_,j)=>[lectura(j,p.S,p),lectura(j,0,p)]),pico:40+Math.round(p.ep*10)}
}

const CON = {tensiones, lectura, ensayo};
if (typeof module !== 'undefined') module.exports = CON; else window.CON = CON;
})();
