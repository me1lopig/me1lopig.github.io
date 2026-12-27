EA = 210e6*10e-4;  P = 30;                      % kN
c = 0.8;  s = 0.6;                              % plano inclinado

% Bloque del nudo 3, con las dos barras (tema 3)
e1 = [0.8; -0.6];  e2 = [1; 0];
K33 = EA/5*(e1*e1') + EA/4*(e2*e2');
F3  = [0; -P];

LD = [c -s; s c];                               % (5.1)
Kn = LD'*K33*LD;                                % (5.3)
Fn = LD'*F3;

un = [Fn(1)/Kn(1,1); 0];                        % eje yn impedido
u3 = LD*un;
Rn = Kn*un - Fn;                                % reaccion, en los ejes del apoyo

fprintf('K en los ejes del apoyo (kN/m):\n');
fprintf('%10.1f %10.1f\n', Kn');
fprintf('Movimiento segun el plano: %.4f mm   (u = %.4f, v = %.4f)\n', 1000*un(1), 1000*u3);
fprintf('Reaccion perpendicular al plano: %.2f kN\n', Rn(2));
fprintf('Axiles: N1 = %.2f kN   N2 = %.2f kN\n', EA/5*(e1'*u3), EA/4*(e2'*u3));
