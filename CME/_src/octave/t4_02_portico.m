1;  % archivo con una funcion auxiliar (en MATLAB, pasa la funcion al final y borra esta linea)

function [r, P] = resuelve(K, bs, gs, Pe, us, fijos, libres)
  % Pe: fuerzas de empotramiento de cada barra, en locales;  us: movimientos de los apoyos
  F = zeros(15,1);  u = zeros(15,1);  u(fijos) = us;  P = cell(5,1);
  for k = 1:5, F(gs{k}) = F(gs{k}) - bs{k}.Lb*Pe{k}; end                      % (4.10)
  u(libres) = K(libres,libres) \ (F(libres) - K(libres,fijos)*us);            % (4.5)
  r = K(fijos,:)*u - F(fijos);                                                % (4.12)
  for k = 1:5
    P{k} = bs{k}.Kl*bs{k}.Lb'*u(gs{k}) + Pe{k};                               % (4.13)
    r = [r; -P{k}(3); P{k}(6)];
  end
end

nudos  = [0 0; 0 3; 4 6; 4 0; 4 3];                       % x, y (m)
barras = [1 2; 2 3; 5 2; 5 3; 5 4];                       % a, b, c, d, e
EA = 210e6*80e-4;  EI = 210e6*6000e-8;  alfa = 1.2e-5;    % kN, kN*m2, 1/C
filas = @(n) 3*n-2:3*n;

K = zeros(15);  bs = cell(5,1);  gs = cell(5,1);
for k = 1:5
  i = barras(k,1);  j = barras(k,2);
  d = nudos(j,:) - nudos(i,:);  L = norm(d);  c = d(1)/L;  s = d(2)/L;
  n = EA/L;  a = 12*EI/L^3;  b = 6*EI/L^2;  r = EI/L;
  bs{k}.Kl = [ n  0  0 -n  0  0;  0  a  b  0 -a  b;  0  b 4*r  0 -b 2*r
              -n  0  0  n  0  0;  0 -a -b  0  a -b;  0  b 2*r  0 -b 4*r];
  LD = [c -s 0; s c 0; 0 0 1];  bs{k}.Lb = blkdiag(LD, LD);
  g = [filas(i) filas(j)];  gs{k} = g;
  K(g,g) = K(g,g) + bs{k}.Lb*bs{k}.Kl*bs{k}.Lb';
end
fijos = [filas(1) filas(4)];  libres = setdiff(1:15, fijos);

nada = repmat({zeros(6,1)}, 5, 1);
q = 20;  Lc = 4;
H1 = nada;  H1{3} = [0; -q*Lc/2; -q*Lc^2/12; 0; -q*Lc/2; q*Lc^2/12];          % (4.1): y' de c, hacia abajo
H3 = nada;  H3{2} = EA*alfa*30*[1; 0; 0; -1; 0; 0];                           % (4.8)

r1 = resuelve(K, bs, gs, H1, zeros(6,1), fijos, libres);
r2 = resuelve(K, bs, gs, nada, [0; 0; 0; 0; -0.010; 0], fijos, libres);
[r3, P3] = resuelve(K, bs, gs, H3, zeros(6,1), fijos, libres);

nombres = {'R1x', 'R1y', 'M1', 'R4x', 'R4y', 'M4', 'a M_I', 'a M_J', 'b M_I', 'b M_J', ...
           'c M_I', 'c M_J', 'd M_I', 'd M_J', 'e M_I', 'e M_J'};
fprintf('             H1       H2       H3     suma\n');
for k = 1:16
  fprintf('%-6s %8.2f %8.2f %8.2f %8.2f\n', nombres{k}, r1(k), r2(k), r3(k), r1(k)+r2(k)+r3(k));
end
fprintf('Axil de b en H3: %.2f kN (con los nudos bloqueados, %.1f kN)\n', P3{2}(4), H3{2}(4));
