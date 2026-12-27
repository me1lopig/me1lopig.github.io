E = 210;                         % kN/mm2 (GPa)
A = [2000; 1000];                % mm2
L = [2000; 1500];                % mm
F = [35; 70];                    % kN, en los nudos 1 y 2

k = E*A./L;                      % kN/mm
n = numel(k);

% Matriz de rigidez con los tres nudos: cada barra suma en sus dos nudos
Kc = zeros(n+1);
for e = 1:n
    Kc(e:e+1, e:e+1) = Kc(e:e+1, e:e+1) + k(e)*[1 -1; -1 1];
end
K = Kc(2:end, 2:end);            % sin la fila y la columna del apoyo

Af = zeros(n);                   % flexibilidad
for i = 1:n
    for j = 1:n
        Af(i,j) = sum(1./k(1:min(i,j)));
    end
end

u = K\F;
N = k.*diff([0; u]);             % axiles

fprintf('k = %.0f y %.0f kN/mm\n', k);
fprintf('u = %.3f y %.3f mm   (con A: %.3f y %.3f)\n', u, Af*F);
fprintf('N = %.0f y %.0f kN\n', N);
if norm(K*Af - eye(n)) < 1e-9, bien = 'si'; else, bien = 'no'; end
fprintf('K*A = I: %s   rango de la matriz completa: %d de %d\n', bien, rank(Kc), n+1);
