function r = cme_calcula(e)
% Calculo de celosias y porticos planos por el metodo directo de la rigidez.
% Unidades: kN, m, rad y grados centigrados. Nudos y barras se numeran desde 1.
% e.nudos      [x y]                       e.barras  [i j EA EI rI rJ]
% e.apoyos     [nudo u v giro], con 1 en cada movimiento impedido
% Opcionales:
% e.cargas     [nudo Fx Fy M]              e.repartidas [barra qx qy], en ejes globales
% e.termicas   [barra Tm Tg]               e.asientos   [nudo du dv dgiro]
% e.muelles    [nudo kx ky kgiro]
% https://me1lopig.github.io/CME/tema7.html
% Licencia MIT. (c) 2026 Germán López Pineda
  alfa = 1.2e-5;                                          % dilatacion del acero, 1/C
  for f = {'cargas', 'repartidas', 'termicas', 'asientos', 'muelles'}
    if ~isfield(e, f{1}), e.(f{1}) = []; end
  end
  n = 3*size(e.nudos, 1);  gdl = @(k) 3*k-2:3*k;          % filas del nudo k (3.7)

  % 1. Matriz y fuerzas de empotramiento de cada barra, y ensamblaje
  K = zeros(n);  F = zeros(n,1);  B = cell(size(e.barras, 1), 1);
  for m = 1:numel(B)
    i = e.barras(m,1);  j = e.barras(m,2);  EA = e.barras(m,3);  EI = e.barras(m,4);
    d = e.nudos(j,:) - e.nudos(i,:);  L = norm(d);  c = d(1)/L;  s = d(2)/L;
    q = suma(e.repartidas, m);  T = suma(e.termicas, m);
    px = c*q(1) + s*q(2);  py = -s*q(1) + c*q(2);         % carga en ejes locales
    Kl = matriz_local(EA, EI, L);
    Pe = empotramiento(EA, EI, L, px, py, alfa*T(1), alfa*T(2));
    if e.barras(m,5), [Kl, Pe] = libera(Kl, Pe, 3); end
    if e.barras(m,6), [Kl, Pe] = libera(Kl, Pe, 6); end
    G = kron(eye(2), [c -s 0; s c 0; 0 0 1]);  g = [gdl(i) gdl(j)];
    K(g,g) = K(g,g) + G*Kl*G';                            % (3.6)
    F(g) = F(g) - G*Pe;                                   % (4.10)
    B{m} = struct('X', e.nudos(i,:), 'L', L, 'c', c, 's', s, 'EA', EA, 'EI', EI, ...
                  'px', px, 'py', py, 'aT', alfa*T, 'Kl', Kl, 'Pe', Pe, 'G', G, 'g', g);
  end
  for f = e.cargas', F(gdl(f(1))) = F(gdl(f(1))) + f(2:4); end

  % 2. Apoyos: fijos, con asiento y elasticos
  u = zeros(n,1);  fijo = false(n,1);  ks = zeros(n,1);
  for f = e.apoyos',   fijo(gdl(f(1))) = f(2:4) == 1; end
  for f = e.asientos', u(gdl(f(1))) = f(2:4); end
  for f = e.muelles',  ks(gdl(f(1))) = ks(gdl(f(1))) + f(2:4); end
  Ks = K + diag(ks);                                      % (5.5)
  if any(u(~fijo)), error('Hay un asiento en un movimiento no impedido'); end

  % 3. Solucion. Los giros sin rigidez (nudos de celosia) no se resuelven
  suelto = ~fijo & diag(Ks) == 0;
  if any(F(suelto)), error('Hay una carga en un movimiento sin rigidez'); end
  l = find(~fijo & ~suelto);  s = find(fijo);
  if ~isempty(l)
    if cond(Ks(l,l)) > 1e14, error('La estructura es un mecanismo'); end
    u(l) = Ks(l,l) \ (F(l) - Ks(l,s)*u(s));               % (4.5)
  end

  % 4. Reacciones y fuerzas en los extremos de las barras
  R = K*u - F;                                            % (4.12)
  for m = 1:numel(B)
    B{m}.d = B{m}.G'*u(B{m}.g);
    B{m}.P = B{m}.Kl*B{m}.d + B{m}.Pe;                    % (4.13)
  end
  tabla = @(v) reshape(v, 3, [])';
  r = struct('nudos', e.nudos, 'u', tabla(u), 'R', tabla(R), 'F', tabla(F), 'K', K);
  r.B = B;
end

function K = matriz_local(EA, EI, L)                      % (2.9)
  n = EA/L;  a = 12*EI/L^3;  b = 6*EI/L^2;  r = EI/L;
  K = [ n  0   0  -n  0   0
        0  a   b   0 -a   b
        0  b  4*r  0 -b  2*r
       -n  0   0   n  0   0
        0 -a  -b   0  a  -b
        0  b  2*r  0 -b  4*r];
end

function P = empotramiento(EA, EI, L, px, py, eT, cT)     % (4.1) y (4.8)
  N = EA*eT;  M = EI*cT;
  P = [-px*L/2 + N; -py*L/2; -py*L^2/12 - M; -px*L/2 - N; -py*L/2; py*L^2/12 + M];
end

function [K, P] = libera(K, P, r)                         % rotula: condensa el giro r (5.9) y (5.11)
  if K(r,r) > 0
    P = P - K(:,r)*P(r)/K(r,r);
    K = K - K(:,r)*K(r,:)/K(r,r);
  end
  K(r,:) = 0;  K(:,r) = 0;  P(r) = 0;                     % ceros exactos
end

function q = suma(tabla, m)                               % suma las acciones de la barra m
  q = [0 0];
  if ~isempty(tabla), q = sum(tabla(tabla(:,1) == m, 2:3), 1); end
end
