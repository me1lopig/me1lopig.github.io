/* Triaxial UU, CU y CD · motor de cálculo, sin interfaz.
   Unidades: mm, cm³, kPa, N, min y %. w: 0 simulación, 1 interpretación de lecturas. m: UU, CU o CD.
   criterion: 0 máximo de q, 1 máximo de σ′₁/σ′₃, 2 deformación eps. */
(() => {
'use strict';
const modes = ['UU', 'CU', 'CD'], fmt = (x, n = 2) => Number.isFinite(x) ? x.toFixed(n).replace('.', ',') : '—';

/* Proyecto nuevo: tres probetas por modalidad, en simulación y en interpretación */
function create(){return [0,1].map(k=>Object.fromEntries(modes.map(M=>[M,{criterion:0,eps:15,items:[0,1,2].map(j=>({id:M+'-P'+(j+1),soil:'',initial:0,system:0,sensors:0,split:0,bp:200,net:0,D:50,H:100,P:[50,100,200][j],su:50,c:5,phi:28,a:.35,dv:3,peak:8+j,soft:10,speed:M==='UU'?1:M==='CU'?.1:.02,t90:30,du:k?'':19.6,ds:k?'':20,minB:'',maxRate:'',tc:'',need:'',raw:'',demo:false,pos:0}))}])) )}
function check(ok,msg){if(!ok)throw Error(msg)}

/* Lecturas propias: cabecera, unidades y comprobaciones */
const factors=[[1,1,1,1],[10,9.80665,98.0665,1],[25.4,4.44822161526,6.894757293,16.387064]]
function header(x,m){let uu=m==='UU',cd=m==='CD', [l,f,p,v]=[['mm','N','kPa','cm3'],['cm','kgf','kgfcm2','cm3'],['in','lbf','psi','in3']][x.system]
 return ['min','dh_'+l,'F_'+f,'s3_'+p,...uu?[]:x.sensors?['uSup_'+p,'uInf_'+p]:['u_'+p],...cd?['dV_'+v]:[],'corr_'+f,...x.split?['mem_'+p,'filtro_'+p]:['corr_'+p]]}
function parse(x,m){
 let uu=m==='UU',cd=m==='CD',lines=x.raw.trim().replace(/^\uFEFF/,'').split(/\r?\n/),h=header(x,m)
 check(x.raw.trim(),'Sin lecturas. Importa o pega una tabla con cabecera.')
 check(lines.shift().trim().split(/[;\t]/).map(y=>y.trim()).join(';')===h.join(';'),'Cabecera incorrecta. Usa la plantilla de '+m+'.')
 check(lines.length>=2&&lines.length<=20000,'Introduce entre 2 y 20 000 lecturas.')
 let last
 return lines.map((l,j)=>{
 let a=l.split(/[;\t]/).map(v=>v.trim().replace(',','.')),msg='Fila '+(j+2)+' · '
 check(a.length===h.length&&a.every(v=>v!==''&&Number.isFinite(+v)),msg+'revisa columnas y números.')
 let [time,d,F,S,...rest]=a.map(Number),[len,f,p,v]=factors[x.system]
 d*=len;F*=f;S*=p
 let upper=uu?null:rest.shift()*p,lower=uu||!x.sensors?null:rest.shift()*p
 let u=uu?null:x.sensors===1?(upper+lower)/2:x.sensors===3?lower:upper,V=cd?rest.shift()*v:0,cn=rest.shift()*f,mem=rest.shift()*p,filter=x.split?rest.shift()*p:0,ck=mem+filter
 check(j?time>last.time&&d>=last.d:time===0&&d===0&&V===0,msg+'usa tiempo creciente, desplazamiento no decreciente y origen a cero.')
 check(S>0&&S>u,msg+'confinamiento o tensión efectiva no positiva.')
 return last={time,d,F,S,u,V,cn,ck,upper,lower,mem:x.split?mem:null,filter:x.split?filter:null}
 })
}

/* Una probeta: fases previas, lecturas de corte, avisos y rotura */
function calculate(x,{w,m,criterion=0,eps=15}){
 let uu=m==='UU',cd=m==='CD',warnings=[],pre=[],B=null
 if(w&&['Hostun · A. Comtet','Yamuna · G1'].includes(x.id))warnings.push('Práctica CD. Tiempo estimado y u de referencia sin sensor. Los controles de B y consolidación necesitan registros que no figuran en la tabla de corte.')
 check(x.id.trim(),'Falta identificar la probeta.')
 check(x.D>0&&x.H>0,'Revisa el diámetro y la altura.')
 if(x.maxRate!=='' )check(x.maxRate>0,'El límite de velocidad debe ser positivo.')
 if(!uu){
 check(x.minB===''||x.minB>=0&&x.minB<=1,'El umbral B debe estar entre 0 y 1.')
 if(w)check([x.tc,x.need,x.ds,x.du].every(y=>y===''||y>=0),'No introduzcas tiempos o incrementos negativos.')
 if(x.ds>0&&x.du!==''&&x.du>=0)B=x.du/x.ds
 else if(w)warnings.push('Falta el control B completo.')
 else check(false,'Introduce un pulso positivo y Δu ≥ 0.')
 if(B!==null&&(B>1||x.minB!==''&&B<x.minB))warnings.push('Revisar B y el pulso registrado.')
 if(w&&(!(x.tc>0)||!(x.need>0)||x.tc<x.need))warnings.push('Fin de consolidación pendiente de justificar.')
 if(w&&x.minB==='')warnings.push('Sin umbral propio para B.')
 }
 let H=+x.H,V=Math.PI*x.D**2*H/4000,raw
 if(w){
 raw=parse(x,m)
 if(x.initial===1){let offset=raw[0].F-raw[0].cn;raw.forEach(z=>{z.cn+=offset});warnings.push('Tara adicional constante de '+fmt(offset,3)+' N. Comprueba que sea instrumental.')}
 if(x.initial>=2)warnings.push('Se conserva la carga inicial tras las correcciones declaradas. Revisa si corresponde a un estado isótropo.')
 if(!uu&&x.sensors)warnings.push('Diferencia máxima entre sensores '+fmt(Math.max(...raw.map(z=>Math.abs(z.upper-z.lower))))+' kPa. Verifica equilibrio y calibración.')
 if(x.split)warnings.push('Correcciones de membrana y filtros introducidas por separado. Verifica signos y unidades.')
 if(!uu&&x.net){
 check(Number.isFinite(x.bp)&&x.bp>=0,'Introduce la contrapresión original para reconstruir las presiones de célula.')
 check(Math.abs(raw[0].u)<1e-8,'En datos corregidos, u representa Δu y debe empezar en cero.')
 raw=raw.map(z=>({...z,S:z.S+x.bp,u:z.u+x.bp}))
 }
 if(!uu)check(raw[0].u>=0,'Revisa la presión intersticial inicial.')
 }
 else{
 if(!uu)check(Number.isFinite(x.bp)&&x.bp>=0,"Introduce una contrapresión no negativa.");check(x.P>(uu?0:20)&&x.speed>0&&x.peak>0&&x.peak<15&&x.soft>=0&&x.soft<=100&&x.soft!=='','Revisa presión, velocidad, pico (0–15 %) y pérdida (0–100 %).')
 check(uu?x.su>0:x.t90>0&&x.c!==''&&x.c>=0&&x.phi!==''&&x.phi>=0&&x.phi<80&&(x.c>0||x.phi>0)&&(cd?x.dv!==''&&Math.abs(x.dv)<50:x.a!==''&&x.a>=0&&x.a<=1),'Parámetros de resistencia o consolidación fuera del dominio.')
 function stage(name,S,u,v=0,time=null){pre.push({phase:name,S,u,T:S,q:0,p:S-(u??0),h:H*Math.cbrt(1-v),vol:V*(1-v),A:V*1000/H*(1-v)**(2/3),ev:100*v,time,F:0})}
 stage('Preparación',0,null);stage('Montaje',0,null)
 if(uu)stage('Confinamiento',x.P,null)
 else{
 for(let j=0;j<=10;j++)stage('Saturación',20+x.bp*j/10,x.bp*j/10)
 stage('Pulso B',20+x.bp+x.ds,x.bp+x.du);stage('Descarga',20+x.bp,x.bp)
 let v=(x.P-20)/5000
 check(v<.5&&x.du<20+x.ds,'Consolidación o pulso fuera del dominio.')
 for(let j=0;j<=30;j++){let U=j===30?1:1-10**(-j/10);stage('Consolidación',x.bp+x.P,x.bp+(x.P-20)*(1-U),v*U,x.t90*j/10)}
 H*=Math.cbrt(1-v);V*=1-v
 }
 let sin=Math.sin(x.phi*Math.PI/180),N=(1+sin)/(1-sin),Q=uu?2*x.su:((N-1)*x.P+2*x.c*Math.sqrt(N))/(1+(cd?0:x.a)*(N-1))
 raw=[...new Set([...Array.from({length:151},(_,j)=>j/10),x.peak])].sort((a,b)=>a-b).map(e=>{
 let r=e/x.peak,q=Q*(r<=1?r*(2-r):1-x.soft/100*(e-x.peak)/(15-x.peak)),d=H*e/100,L=cd?V*x.dv/100*e/15:0
 return {time:d/x.speed,d,F:q*(V-L)/(H-d),S:uu?x.P:x.bp+x.P,u:uu?null:x.bp+(cd?0:x.a*q),V:L,cn:0,ck:0}
 })
 }
 function derive(z,j){
 let h=H-z.d,vol=V-z.V,A=1000*vol/h,q=(z.F-z.cn)*1000/A-z.ck,s3=minor(z.S,z.u)
 check(h>0&&vol>0&&s3>0&&Number.isFinite(q)&&q>=-1e-8,'Revisa altura, volumen, fuerza corregida y tensión efectiva en lectura '+(j+1)+'.')
 return {...z,phase:'Corte',h,vol,A,q,T:z.S+q,s3,s1:major(s3,q),p:s3+q/3,e:100*z.d/H,ev:100*z.V/V,ratio:(s3+q)/s3,rate:j?(z.d-raw[j-1].d)/(z.time-raw[j-1].time):null}
 }
 if(!uu)check(raw.every(z=>z.S>raw[0].u),'La presión de célula debe superar uB. Comprueba la referencia de entrada.')
 let data=raw.map(derive),f=null,k=criterion
 if(!w||x.initial===0)check(Math.abs(data[0].q)<1e-6,'Carga inicial no nula. Identifica su origen en Preparar las lecturas.')
 else warnings.push('q inicial = '+fmt(data[0].q)+' kPa.')
 if(w&&x.maxRate==='')warnings.push('Sin límite de velocidad documentado.')
 if(x.maxRate!==''&&data.some(z=>z.rate>x.maxRate+1e-8))warnings.push('Se supera el límite propio de velocidad.')
 if(cd&&w&&data.some(z=>Math.abs(z.u-data[0].u)>.001))warnings.push('u variable en CD. Verifica drenaje y referencia.')
 if(w&&data.some(z=>z.S!==data[0].S))warnings.push('Presión de célula variable. Revisar trayectoria.')
 if(k===2){
 let E=eps,n=data.findIndex(z=>z.e>=E-1e-9)
 if(E>0&&n>0){let a=raw[n-1],b=raw[n],r=(E-data[n-1].e)/(data[n].e-data[n-1].e)
 f=derive(Object.fromEntries(Object.keys(a).map(y=>[y,a[y]===null?null:a[y]+r*(b[y]-a[y])])),n)}
 else warnings.push('Deformación objetivo fuera de las lecturas.')
 }else{
 let key=k?'ratio':'q',max=Math.max(...data.map(z=>z[key]))
 f=data.find(z=>Math.abs(z[key]-max)<=1e-9)
 if(w&&f===data.at(-2)&&f!==data[0]){warnings.push('Máximo penúltimo con un único descenso. Revisa la resolución del equipo. No se asigna rotura automáticamente.');f=null}
 else if(f===data.at(-1)||f===data[0]||!data.slice(data.indexOf(f)+1).some(z=>z[key]<max-1e-9)){
 warnings.push('Sin pico interior confirmado. El máximo observado se conserva solo como lectura. Elige una deformación documentada si procede.');f=null}
 }
 if(f&&f.q<=0){f=null;warnings.push('Sin resistencia movilizada.')}
 if(f&&k===2&&!data.some(z=>Math.abs(z.e-f.e)<1e-8))warnings.push('Rotura interpolada entre dos lecturas.')
 return {x,data,all:pre.concat(data),warnings,f,B,H,V}
}

/* Ajuste de σ₁ = N·σ₃ + K. fixed: c′ = 0 */
function minor(S,u){return S-(u??0)}
function major(S,q){return S+q}
function suFromQ(q){return q/2}
function translated(z,b){return [z.S-b,z.T-b]}
function fitPoints(points,fixed=false){
 if(points.some(x=>!x))return null
 let X=points.map(z=>z[0]),Y=points.map(z=>z[1]),mean=a=>a.reduce((u,v)=>u+v)/a.length,x=mean(X),y=mean(Y),v=mean(X.map(a=>(a-x)**2))
 if(v<1e-8||new Set(X.map(a=>a.toFixed(5))).size<3)return null
 let N=mean(X.map((a,j)=>(a-x)*(Y[j]-y)))/v,K=y-N*x
 if(fixed){N=mean(X.map((v,j)=>v*Y[j]))/mean(X.map(v=>v*v));K=0}
 if(N<1-1e-9)return null
 let raw=K/(2*Math.sqrt(N)),negative=raw< -1e-8
 return {raw,negative,N,K,c:negative?null:Math.max(0,raw),phi:Math.asin((N-1)/(N+1)),rmse:Math.sqrt(mean(X.map((a,j)=>(N*a+K-Y[j])**2)))}
}

/* Fichas de laboratorio publicadas */
const lab={"uu": [[0, 0, 0.01, 0, 6.344, 0], [0.5, 14, 0.038, 0.005, 6.376, 2], [1, 24, 0.068, 0.005, 6.378, 4], [1.5, 34, 0.095, 0.005, 6.375, 5], [2, 42, 0.123, 0.005, 6.376, 7], [2.5, 51, 0.152, 0.005, 6.377, 8], [3, 58, 0.18, 0.005, 6.376, 9], [3.5, 65, 0.208, 0.005, 6.376, 10], [4, 73, 0.237, 0.005, 6.377, 11], [4.5, 79, 0.266, 0.005, 6.377, 12], [5, 86, 0.295, 0.005, 6.377, 13], [6, 98, 0.352, 0.01, 6.41, 15], [7, 107, 0.41, 0.01, 6.411, 17], [8, 117, 0.47, 0.011, 6.413, 18], [8.5, 122, 0.493, 0.004, 6.37, 19], [9, 125, 0.523, 0.005, 6.378, 20], [9.5, 129, 0.551, 0.005, 6.376, 20], [10, 133, 0.581, 0.005, 6.378, 21], [10.5, 136, 0.61, 0.005, 6.377, 21], [11, 140, 0.638, 0.005, 6.376, 22], [11.5, 143, 0.667, 0.005, 6.377, 22], [12, 145, 0.696, 0.005, 6.377, 23], [12.5, 148, 0.724, 0.005, 6.376, 23], [13, 151, 0.752, 0.005, 6.376, 24], [13.5, 153, 0.782, 0.005, 6.378, 24], [14, 156, 0.81, 0.005, 6.376, 24], [14.5, 158, 0.838, 0.005, 6.376, 25], [15, 160, 0.868, 0.005, 6.378, 25], [15.5, 162, 0.896, 0.005, 6.376, 25], [16, 164, 0.924, 0.005, 6.376, 26], [16.5, 166, 0.952, 0.005, 6.376, 26], [17, 168, 0.98, 0.005, 6.376, 26], [17.5, 170, 1.008, 0.005, 6.376, 27], [18, 171, 1.036, 0.005, 6.376, 27]], "cu": [[0, 0, 2.36, 4.7, 3.56, 3.6, 31.87, 0, 0, 1.12, 1.07, 0.07], [0.015, 0.1, 16.69, 4.7, 3.79, 3.82, 31.9, 0, 0.22, 0.89, 1.59, 0.52], [0.03, 0.2, 27.26, 4.7, 3.99, 3.99, 31.93, 0, 0.43, 0.71, 2.2, 0.85], [0.046, 0.3, 34.61, 4.7, 4.16, 4.12, 31.97, 0, 0.6, 0.56, 2.94, 1.08], [0.062, 0.4, 38.15, 4.7, 4.24, 4.19, 32, 0, 0.68, 0.49, 3.44, 1.19], [0.079, 0.5, 42.55, 4.7, 4.35, 4.27, 32.04, 0, 0.79, 0.38, 4.46, 1.33], [0.099, 0.6, 44.27, 4.7, 4.39, 4.32, 32.08, 0, 0.83, 0.34, 5.04, 1.38], [0.109, 0.7, 45.36, 4.7, 4.42, 4.34, 32.1, 0, 0.86, 0.32, 5.46, 1.41], [0.127, 0.8, 45.45, 4.7, 4.42, 4.34, 32.13, 0, 0.86, 0.32, 5.37, 1.41], [0.137, 0.9, 46.4, 4.7, 4.45, 4.36, 32.16, 0, 0.89, 0.29, 5.94, 1.44], [0.152, 1, 46.67, 4.7, 4.46, 4.37, 32.19, 0, 0.9, 0.28, 6.15, 1.45], [0.31, 2, 49.67, 4.7, 4.53, 4.42, 32.53, 0, 0.97, 0.22, 7.77, 1.52], [0.46, 3, 52.66, 4.7, 4.56, 4.42, 32.86, -0.01, 1, 0.21, 8.7, 1.6], [0.612, 4, 54.66, 4.7, 4.58, 4.43, 33.2, -0.01, 1.02, 0.2, 9.32, 1.64], [0.765, 5, 56.74, 4.7, 4.6, 4.42, 33.55, -0.01, 1.04, 0.19, 9.7, 1.68], [0.917, 6, 58.88, 4.7, 4.61, 4.41, 33.91, -0.01, 1.05, 0.2, 9.76, 1.72], [1.072, 7, 60.65, 4.7, 4.61, 4.39, 34.28, -0.01, 1.05, 0.2, 9.76, 1.76], [1.222, 8, 62.37, 4.7, 4.61, 4.38, 34.64, -0.02, 1.05, 0.2, 9.75, 1.78], [1.377, 9, 63.87, 4.7, 4.6, 4.36, 35.03, -0.02, 1.04, 0.22, 9.02, 1.81], [1.534, 10, 65.14, 4.7, 4.58, 4.33, 35.43, -0.02, 1.02, 0.25, 8.39, 1.82], [1.681, 11, 66.09, 4.7, 4.56, 4.3, 35.81, -0.02, 1, 0.27, 7.74, 1.82], [1.834, 12, 67.22, 4.7, 4.53, 4.27, 36.22, -0.02, 0.97, 0.3, 7.13, 1.83], [1.989, 13, 68.18, 4.7, 4.52, 4.25, 36.64, -0.03, 0.96, 0.32, 6.8, 1.83], [2.144, 14, 69.35, 4.7, 4.5, 4.23, 37.08, -0.03, 0.94, 0.34, 6.41, 1.84], [2.301, 15.1, 70.9, 4.7, 4.49, 4.2, 37.53, -0.03, 0.93, 0.35, 6.29, 1.86]], "urls": ["www.fairfieldtwp.org/media/meetings-and-minutes/20-114-1002.pdf#page=71", "sitesreservoirproject.riptideweb.com/references/REMAINDER/03.0%20Other%20Documents%20Reviewed%20but%20Not%20Cited%20in%20EIR/_Other%20Documents%20Reviewed%20but%20not%20Cited%20-%20for%20Upload/DWR%202002_Sites%20Reservoir%20Feasibility%20Study%2C%20Materials%20Investigation%2C%20Testing%2C%20and%20Evaluation%20Program.pdf#page=200", "registry.mvlwb.ca/Documents/W2007L2-0003/W2007L2-0003%20-%20Diavik%20-%20A21%20Dike%20Design%20Report%20-%20Appendix%20C%20-%20Jan%205_15.pdf#page=193", "nsip-documents.planninginspectorate.gov.uk/published-documents/EN010012-002984-SZC_Bk6_6.14_ESAdd_V3_Ch2_Appx2.13.A_Geo-Environmental_Part%2023%20of%2025.pdf#page=42", "www.segro.com/media/afanhbrg/133-2-appendix-14b-fairhurst-ground-investigation-report-emg2-2-of-2.pdf#page=134"]}
const cdSets=[[[0, 0, 0, 0, 0, 0, 9.194], [25, 23.568, 0, 0.331, 25.548, 0, 9.225], [50, 33.668, 0, 0.662, 36.375, 0, 9.256], [75, 31.985, 0, 0.994, 34.441, 0, 9.287], [100, 30.301, 0, 1.325, 32.519, 0, 9.318], [125, 33.668, -0.05, 1.656, 36.037, -0.072, 9.343], [150, 42.085, -0.05, 1.987, 44.895, -0.072, 9.374], [175, 143.089, -0.1, 2.318, 152.237, -0.144, 9.399], [200, 225.575, -0.2, 2.65, 239.529, -0.288, 9.417], [225, 291.228, -0.3, 2.981, 308.636, -0.432, 9.436], [250, 348.463, -0.35, 3.312, 368.299, -0.504, 9.461], [275, 393.915, -0.35, 3.643, 414.911, -0.504, 9.494], [300, 434.316, -0.2, 3.974, 454.906, -0.288, 9.547], [325, 466.301, -0.1, 4.306, 486.02, -0.144, 9.594], [350, 491.552, 0, 4.637, 509.83, 0, 9.641], [375, 515.119, 0.1, 4.968, 531.652, 0.144, 9.689], [400, 530.27, 0.3, 5.299, 543.817, 0.432, 9.751], [425, 545.42, 0.4, 5.63, 556.599, 0.576, 9.799], [450, 557.204, 0.6, 5.962, 565.01, 0.865, 9.862], [475, 570.671, 0.8, 6.293, 574.985, 1.153, 9.925], [500, 580.772, 0.95, 6.624, 581.851, 1.369, 9.981], [525, 585.822, 1.2, 6.955, 582.758, 1.729, 10.053], [550, 589.189, 1.3, 7.286, 583.195, 1.873, 10.103], [575, 589.189, 1.5, 7.618, 579.472, 2.161, 10.168], [600, 589.189, 1.7, 7.949, 575.771, 2.449, 10.233], [625, 589.189, 1.9, 8.28, 572.09, 2.738, 10.299], [650, 589.189, 2.1, 8.611, 568.43, 3.026, 10.365], [675, 589.189, 2.2, 8.942, 565.579, 3.17, 10.417], [700, 589.189, 2.45, 9.274, 561.561, 3.53, 10.492], [725, 589.189, 2.6, 9.605, 558.345, 3.746, 10.552], [750, 589.189, 2.8, 9.936, 554.759, 4.034, 10.621], [775, 589.189, 3, 10.267, 551.192, 4.323, 10.689], [800, 589.189, 3.15, 10.598, 548.022, 4.539, 10.751], [825, 589.189, 3.3, 10.929, 544.865, 4.755, 10.813], [850, 589.189, 3.4, 11.261, 542.094, 4.899, 10.869], [875, 589.189, 3.6, 11.592, 538.591, 5.187, 10.939], [900, 589.189, 3.7, 11.923, 535.839, 5.331, 10.996], [925, 580.772, 3.8, 12.254, 525.479, 5.475, 11.052], [950, 577.405, 3.95, 12.585, 519.397, 5.691, 11.117], [975, 572.355, 4, 12.917, 512.554, 5.763, 11.167], [1000, 563.938, 4.2, 13.248, 501.729, 6.052, 11.24]], [[0, 0, 0, 0, 0, 0], [0.02, 0.127, -0.36, 0.12, 16.8, 0.05], [0.04, 0.319, -0.67, 0.22, 42, 0.09], [0.08, 0.529, -1.36, 0.43, 69.6, 0.18], [0.14, 0.692, -2.43, 0.71, 91, 0.33], [0.18, 0.799, -3.17, 0.94, 104.8, 0.43], [0.24, 0.915, -4.01, 1.23, 119.9, 0.54], [0.29, 1.003, -4.82, 1.51, 131.2, 0.65], [0.37, 1.112, -5.58, 1.89, 145, 0.76], [0.45, 1.212, -6.24, 2.33, 157.6, 0.84], [0.59, 1.317, -7.22, 3.05, 170.1, 0.98], [0.72, 1.412, -7.91, 3.67, 181.4, 1.07], [0.79, 1.446, -8.33, 4.06, 185.1, 1.13], [0.91, 1.513, -8.76, 4.67, 192.6, 1.19], [1.03, 1.571, -9.16, 5.27, 198.8, 1.24], [1.19, 1.614, -9.59, 6.12, 202.6, 1.3], [1.32, 1.665, -9.84, 6.76, 207.5, 1.33], [1.48, 1.699, -9.97, 7.58, 210, 1.35], [1.63, 1.733, -10.03, 8.36, 212.4, 1.36], [1.76, 1.746, -10.01, 9.02, 212.4, 1.36], [1.83, 1.774, -9.99, 9.4, 214.9, 1.35], [1.97, 1.787, -9.95, 10.1, 214.8, 1.35]]]
function cdSample(idx,literal=false){
 const h=idx===7,H=h?194.9:75.484,V=h?738.77:69.40319,rate=h?2:.19,S=h?200:100
 const x=create()[1].CD.items[0]
 Object.assign(x,{H,D:Math.sqrt(4000*V/(Math.PI*H)),id:h?'Hostun · A. Comtet':'Yamuna · G1',soil:(h?'Bardet, fig. 14. Δh en cm deducidos por ε. B publicado 0,99.':'A. Kumar, grupo 1. Δh en divisiones de 0,01 mm. Drenaje a presión de referencia supuesta cero.')+' Tiempos estimados con la velocidad nominal. Sin registro de u durante el corte. D equivalente calculado con Vc y Hc.'})
 let ref=[],rows=[]
 for(let a of cdSets[idx-6]){
 let [d,F,dV,e,q,ev,A]=h?[a[0]*(literal?1:10),a[1]*1000,-a[2],a[3],2*a[4],a[5],null]:[a[0]/100,a[1],-a[2],a[3],a[4],-a[5],a[6]*100]
 rows.push([d/rate,d,F,S,0,dV,0,0]);ref.push({e,q,ev,A})
 }
 x.raw=[['min','dh_mm','F_N','s3_kPa','u_kPa','dV_cm3','corr_N','corr_kPa'],...rows].map(a=>a.join(';')).join('\n')
 return {x,ref}
}
/* Reproduce una práctica CD publicada: idx 6, Yamuna; idx 7, Hostun. ref: valores de la ficha */
function cdCalculate(idx,literal=false){let {x,ref}=cdSample(idx,literal);return {...calculate(x,{w:1,m:'CD'}),ref}}
function realSample(idx){
 if(idx>=6)return cdSample(idx).x
 let x=create()[1][idx?'CU':'UU'].items[0]
 if(idx)Object.assign(x,{id:'DWR 1419B1',D:63.67,H:152.75,initial:3,system:1,sensors:1,split:1,soil:'Sites · carga original conservada como hipótesis. Tiempo estimado a 0,0762 mm/min. Dos sensores promediados. B publicado 0,96. No hay pulso bruto.'})
 else Object.assign(x,{id:'Fairfield 18-043',D:2.842*25.4,H:5.534*25.4,system:2,soil:'Arcilla limosa con arena. Altura de la ficha dimensional. Se resta la lectura inicial del comparador, 0,010 in.'})
 let rows=idx?lab.cu.map(([h,e,F,S,u1,u2,A,c])=>[h*10/.0762,h,F,S,u1,u2,0,-c,0]):lab.uu.map(([t,F,h])=>[t,+(h-.01).toFixed(6),F,5,0,0])
 x.raw=[idx?['min','dh_cm','F_kgf','s3_kgfcm2','uSup_kgfcm2','uInf_kgfcm2','corr_kgf','mem_kgfcm2','filtro_kgfcm2']:['min','dh_in','F_lbf','s3_psi','corr_lbf','corr_psi'],...rows].map(a=>a.join(';')).join('\n')
 return x
}

const TRI = {modes, create, header, parse, calculate, minor, major, suFromQ, translated, fitPoints, lab, cdSets, cdSample, cdCalculate, realSample};
if (typeof module !== 'undefined') module.exports = TRI; else window.TRI = TRI;
})();
