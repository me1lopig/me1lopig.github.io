nudos  = [0 0; 0 3; 4 6; 4 0; 4 3];                       % x, y (m)
barras = [1 2; 2 3; 5 2; 5 3; 5 4];                       % a, b, c, d, e
EA = 210e6*80e-4;  EI = 210e6*6000e-8;                    % kN, kN*m2
filas = @(n) 3*n-2:3*n;

Kb = cell(5,1);                                           % matriz de 15 x 15 con una sola barra
for k = 1:5
  i = barras(k,1);  j = barras(k,2);
  d = nudos(j,:) - nudos(i,:);  L = norm(d);  c = d(1)/L;  s = d(2)/L;
  n = EA/L;  a = 12*EI/L^3;  b = 6*EI/L^2;  r = EI/L;
  Kl = [ n  0  0 -n  0  0;  0  a  b  0 -a  b;  0  b 4*r  0 -b 2*r
        -n  0  0  n  0  0;  0 -a -b  0  a -b;  0  b 2*r  0 -b 4*r];
  LD = [c -s 0; s c 0; 0 0 1];  Lb = blkdiag(LD, LD);
  g = [filas(i) filas(j)];
  Kb{k} = zeros(15);  Kb{k}(g,g) = Lb*Kl*Lb';
end
F = zeros(15,1);  F(4) = 30;  F(8) = -60;
muestra = @(t, u) fprintf('%-22s u2 = %.3f mm   u5 = %.3f mm   theta2 = %.3f mrad\n', t, 1000*u(4), 1000*u(13), 1000*u(6));

% 1. Subestructuras: S1 (barras b y d) se condensa en los nudos 2 y 5
K1 = Kb{2} + Kb{4};  K2 = Kb{1} + Kb{3} + Kb{5};
p = [filas(2) filas(5)];  c = filas(3);
Ks = K1(p,p) - K1(p,c)*(K1(c,c)\K1(c,p));                 % (5.9)
Fs = -K1(p,c)*(K1(c,c)\F(c));                             % (5.10)
u = zeros(15,1);
u(p) = (Ks + K2(p,p)) \ (F(p) + Fs);
u(c) = K1(c,c) \ (F(c) - K1(c,p)*u(p));                   % (5.8)
fprintf('Fuerzas que S1 transmite a los nudos 2 y 5:\n');
fprintf('  nudo 2: %8.2f %8.2f %8.2f\n  nudo 5: %8.2f %8.2f %8.2f\n', Fs);
fprintf('Rango de la matriz condensada de S1: %d de 6\n', rank(Ks, 1e-9*norm(Ks)));
muestra('Subestructuras', u);

% 2. Apoyo 4 con un muelle de giro en lugar del empotramiento
K = K1 + K2;  kt = 10000;
Ke = K;  Ke(12,12) = Ke(12,12) + kt;                      % (5.5)
l = setdiff(1:15, [1 2 3 10 11]);
u = zeros(15,1);  u(l) = Ke(l,l) \ F(l);
muestra('Muelle en 4', u);
fprintf('  M1 = %.2f kN*m   M4 = -kt*theta4 = %.2f kN*m\n', K(3,:)*u, -kt*u(12));

% 3. Ligadura u5 = u2 (viga sin alargamiento)
l = [4 5 6 7 8 9 13 14 15];
II = [1 2 3 4 5 6 8 9];                                   % se elimina u5, el septimo de la lista
T = eye(9);  T = T(:,II);  T(7,1) = 1;                    % (5.13)
Kl = K(l,l);  Fl = F(l);
u = zeros(15,1);  u(l) = T*((T'*Kl*T) \ (T'*Fl));         % (5.15)
Q = Kl*u(l) - Fl;
muestra('Ligadura u5 = u2', u);
fprintf('  Fuerzas de ligadura: %.2f kN en 2 y %.2f kN en 5\n', Q(1), Q(7));
