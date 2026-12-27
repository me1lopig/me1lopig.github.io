EI = 12600;  L1 = 6;  L2 = 4;  q = 20;              % kN*m2, m, m, kN/m (hacia abajo)

% Matriz de flexion de una barra, en el orden v_I, theta_I, v_J, theta_J
viga = @(L) EI/L^3*[12 6*L -12 6*L; 6*L 4*L^2 -6*L 2*L^2; -12 -6*L 12 -6*L; 6*L 2*L^2 -6*L 4*L^2];

K = zeros(6);
K(1:4,1:4) = K(1:4,1:4) + viga(L1);
K(3:6,3:6) = K(3:6,3:6) + viga(L2);

Pe = [q*L1/2; q*L1^2/12; q*L1/2; -q*L1^2/12];       % (4.1), con la carga hacia -y'
F  = zeros(6,1);  F(1:4) = -Pe;                     % (4.10)

libres = [4 6];  fijos = [1 2 3 5];                 % giros de 2 y de 3
u = zeros(6,1);
u(libres) = K(libres,libres) \ F(libres);
R = K(fijos,:)*u - F(fijos);                        % (4.12)
P1 = viga(L1)*u(1:4) + Pe;                          % (4.13)
P2 = viga(L2)*u(3:6);

fprintf('Giros (mrad): theta2 = %.3f   theta3 = %.3f\n', 1000*u(4), 1000*u(6));
fprintf('Barra 1-2: V_I = %.2f  M_I = %.2f  V_J = %.2f  M_J = %.2f\n', P1);
fprintf('Barra 2-3: V_I = %.2f  M_I = %.2f  V_J = %.2f  M_J = %.2f\n', round(1e6*P2)/1e6 + 0);
fprintf('Reacciones: R1 = %.2f kN  M1 = %.2f kN*m  R2 = %.2f kN  R3 = %.2f kN\n', R);
