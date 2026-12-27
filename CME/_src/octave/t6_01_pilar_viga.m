h = 3;  L = 4;  EI = 12600;  H = 30;                      % m, kN*m2, kN

% Coordenadas generales: u2, theta2, v3, theta3. Elementales: pilar (1, 2) y viga (2, 3)
al = [1/h 0 0 0; 1/h 1 0 0; 0 1 -1/L 0; 0 0 -1/L 1];      % cinematica (6.7)
b  = [h -1 -L -1; 0 1 L 1; 0 0 -L -1; 0 0 0 1];           % estatica (6.9)
fprintf('Error de al''*b = I: %.1e\n', norm(al'*b - eye(4)));

k  = @(L) EI/L*[4 2; 2 4];                                % (6.4)
KD = blkdiag(k(h), k(L));
AD = inv(KD);
muestra = @(n, P, u, R) fprintf('%-12s P = %.2f  %.2f  %.2f  %.2f kN*m   u2 = %.3f mm   R3 = %.3f kN\n', n, P, 1000*u, R);

% 1. Metodo indirecto de la rigidez: v3 = 0
K = al'*KD*al;                                            % (6.13)
l = [1 2 4];
u = zeros(4,1);  u(l) = K(l,l) \ [H; 0; 0];
P = KD*(al*u);                                            % (6.14)
muestra('Rigidez', round(P*1e9)/1e9 + 0, u(1), K(3,:)*u);

% 2. Metodo indirecto de la flexibilidad: la hiperestatica es la reaccion en 3
b0 = b(:,1);  bH = b(:,3);
AHH = bH'*AD*bH;  AH0 = bH'*AD*b0;                        % (6.20)
X = -AH0*H/AHH;                                           % (6.21)
P = b0*H + bH*X;
muestra('Flexibilidad', P + 0, b0'*AD*P, X);
