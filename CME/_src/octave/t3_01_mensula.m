nudos  = [0 3; 0 0; 4 0];                       % x, y (m)
barras = [1 3; 2 3];                            % nudos I y J
EA     = 210e6*10e-4;                           % kN

K = zeros(6);
for b = 1:2
  i = barras(b,1);  j = barras(b,2);
  d = (nudos(j,:) - nudos(i,:))';  L = norm(d);  e = d/L;
  k = EA/L * [e*e' -e*e'; -e*e' e*e'];          % (2.22)
  g = [2*i-1, 2*i, 2*j-1, 2*j];                 % filas de los nudos I y J
  K(g,g) = K(g,g) + k;                          % (3.6)
end

libres = [5 6];  fijos = 1:4;
u = zeros(6,1);
u(libres) = K(libres,libres) \ [0; -30];        % (3.10)
R = K(fijos,:)*u;                               % (3.11)

fprintf('Movimientos del nudo 3 (mm): %.3f  %.3f\n', 1000*u(libres));
fprintf('Reacciones (kN): %.1f  %.1f  %.1f  %.1f\n', round(10*R)/10 + 0);
for b = 1:2
  i = barras(b,1);  j = barras(b,2);
  d = (nudos(j,:) - nudos(i,:))';  L = norm(d);
  N = EA/L * dot(d/L, u(2*j-1:2*j) - u(2*i-1:2*i));
  fprintf('Barra %d: N = %.1f kN\n', b, N);
end
