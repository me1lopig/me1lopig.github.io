nudos  = [0 0; 0 3; 4 6; 4 0; 4 3];                       % x, y (m)
barras = [1 2; 2 3; 5 2; 5 3; 5 4];                       % a, b, c, d, e
EA = 210e6*80e-4;  EI = 210e6*6000e-8;                    % kN, kN*m2
filas = @(n) 3*n-2:3*n;                                   % (3.7)

K = zeros(15);  Kl = cell(5,1);  Lb = cell(5,1);
for k = 1:5
  i = barras(k,1);  j = barras(k,2);
  d = nudos(j,:) - nudos(i,:);  L = norm(d);  c = d(1)/L;  s = d(2)/L;
  n = EA/L;  a = 12*EI/L^3;  b = 6*EI/L^2;  r = EI/L;
  Kl{k} = [ n  0  0 -n  0  0;  0  a  b  0 -a  b;  0  b 4*r  0 -b 2*r
           -n  0  0  n  0  0;  0 -a -b  0  a -b;  0  b 2*r  0 -b 4*r];   % (2.9)
  LD = [c -s 0; s c 0; 0 0 1];  Lb{k} = blkdiag(LD, LD);
  g = [filas(i) filas(j)];
  K(g,g) = K(g,g) + Lb{k}*Kl{k}*Lb{k}';                   % (3.6)
end

F = zeros(15,1);  F(4) = 30;  F(8) = -60;                 % kN
fijos  = [filas(1) filas(4)];
libres = setdiff(1:15, fijos);
u = zeros(15,1);
u(libres) = K(libres,libres) \ F(libres);                 % (3.10)
R = K(fijos,:)*u - F(fijos);                              % (3.11)

Kll = K(libres,libres);
fprintf('Rango de K: %d de 15\n', rank(K, 1e-9*norm(K)));
fprintf('Menor autovalor de Kll: %.1f\n', min(eig((Kll + Kll')/2)));
fprintf('Nudo   u (mm)   v (mm)  giro (mrad)\n');
for n = [2 3 5]
  fprintf('%4d %8.3f %8.3f %8.3f\n', n, 1000*u(filas(n)));
end
fprintf('Reacciones (kN, kN*m)\n');
fprintf('   1 %8.2f %8.2f %8.2f\n', R(1:3));
fprintf('   4 %8.2f %8.2f %8.2f\n', R(4:6));
fprintf('Barra      N        V       M_I      M_J\n');
nombres = 'abcde';
for k = 1:5
  P = Kl{k}*Lb{k}'*u([filas(barras(k,1)) filas(barras(k,2))]);            % (3.14)
  fprintf('  %s %9.2f %8.2f %8.2f %8.2f\n', nombres(k), P(4), P(2), -P(3), P(6));
end
