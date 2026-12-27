nudos  = [0 0; 0 3; 4 6; 4 0; 4 3; 4 6];                  % el 6 es el extremo cortado de la barra b
barras = [1 2; 2 3; 5 2; 5 3; 5 4];                       % a, b, c, d, e
EA = 210e6*80e-4;  EI = 210e6*6000e-8;                    % kN, kN*m2

base = barras;  base(2,2) = 6;                            % barra b cortada junto al nudo 3

% Matriz cinematica de la estructura real (1) y de la base (2), y rigidez desacoplada
B = {barras, base};  al = {zeros(15,18), zeros(15,18)};  KD = zeros(15);
for m = 1:2
  for e = 1:5                                             % elementales de cada barra: N, M_I, M_J
    i = B{m}(e,1);  j = B{m}(e,2);  f = 3*e-2:3*e;
    d = nudos(j,:) - nudos(i,:);  L = norm(d);  c = d(1)/L;  s = d(2)/L;
    al{m}(f, 3*i-2:3*i) = [-c -s 0; -s/L c/L 1; -s/L c/L 0];   % (6.23)
    al{m}(f, 3*j-2:3*j) = [c s 0; s/L -c/L 0; s/L -c/L 1];
    KD(f, f) = [EA/L 0 0; 0 4*EI/L 2*EI/L; 0 2*EI/L 4*EI/L];
  end
end

% 1. Rigidez: movimientos de los nudos 2, 3 y 5
a1 = al{1}(:, [4:9 13:15]);
K  = a1'*KD*a1;
F  = zeros(9,1);  F(1) = 30;  F(5) = -60;
u  = K \ F;
Pr = KD*a1*u;

% 2. Flexibilidad: sin el apoyo 4 y con la barra b cortada
AD = inv(KD);
b  = inv(al{2}(:,4:18)');                                 % (6.11)
g  = @(n, k) 3*n - 6 + k;                                 % columna de la fuerza k en el nudo n
b0 = b(:, [g(2,1) g(3,2)]);
bH = [b(:, g(4,1:3)), b(:, g(6,1:3)) - b(:, g(3,1:3))];
F0 = [30; -60];
AHH = bH'*AD*bH;
X  = -AHH \ (bH'*AD*b0*F0);                               % (6.21)
P  = b0*F0 + bH*X;
u0 = b0'*AD*P;

fprintf('Ecuaciones: %d por rigidez y %d por flexibilidad\n', numel(u), numel(X));
fprintf('Barra      N       M_I       M_J   (flexibilidad)\n');
letra = 'abcde';
for e = 1:5
  fprintf('  %s  %8.2f  %8.2f  %8.2f\n', letra(e), P(3*e-2:3*e));
end
fprintf('Mayor diferencia entre los dos metodos: %d (1 = menor que 1e-6)\n', max(abs(P - Pr)) < 1e-6);
fprintf('Reacciones en 4: %.2f kN, %.2f kN y %.2f kN*m\n', X(1:3));
fprintf('u2 = %.3f mm (rigidez) y %.3f mm (flexibilidad)\n', 1000*u(1), 1000*u0(1));
fprintf('Numero de condicion: %.0f (K) y %.0f (A)\n', cond(K), cond(AHH));
