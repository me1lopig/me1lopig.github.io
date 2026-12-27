k1 = 210;  k2 = 140;  F = 35;        % kN/mm, kN

% Metodo del equilibrio (rigidez): la incognita es el movimiento u
u  = F/(k1 + k2);
N1 = k1*u;   N2 = -k2*u;

% Metodo de la compatibilidad (flexibilidad): la incognita es la reaccion X
u0 = F/k1;                           % movimiento del extremo liberado
f  = 1/k1 + 1/k2;                    % movimiento que produce X = 1
X  = -u0/f;
M1 = F + X;  M2 = X;

fprintf('Rigidez:       u = %.3f mm    N1 = %.1f kN   N2 = %.1f kN\n', u, N1, N2);
fprintf('Flexibilidad:  X = %.1f kN    N1 = %.1f kN   N2 = %.1f kN\n', X, M1, M2);
