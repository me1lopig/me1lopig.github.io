% Matriz de rigidez de la barra a partir de la flexibilidad del voladizo.
% Con EI = 1 y L = 1 salen los numeros que multiplican a EI/L^3, EI/L^2 y EI/L.
EI = 1;  L = 1;

A   = [L^3/(3*EI)  L^2/(2*EI); L^2/(2*EI)  L/EI];   % (2.5): v y theta en J
Kjj = inv(A);
H   = [1 0; L 1];                                   % (2.7): P_I = -H*P_J
Kij = -H*Kjj;
K   = [H*Kjj*H'  Kij; Kij'  Kjj];                   % orden: v_I, theta_I, v_J, theta_J

% Articulacion en I: se anula el momento M_I (segunda fila) y se elimina theta_I
Ka  = K - K(:,2)*K(2,:)/K(2,2);

fprintf('Rigida en los dos extremos:\n');
fprintf('%5.0f %5.0f %5.0f %5.0f\n', round(K') + 0);
fprintf('Articulada en I:\n');
fprintf('%5.0f %5.0f %5.0f %5.0f\n', round(Ka') + 0);
