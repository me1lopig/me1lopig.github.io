function [N, V, M, u, v] = cme_leyes(b, x)
% Axil, cortante, flector y movimientos locales de la barra b a las distancias x del extremo I
  P = b.P;  d = b.d;
  N = -P(1) - b.px*x;
  V = P(2) + b.py*x;
  M = -P(3) + P(2)*x + b.py*x.^2/2;
  u = d(1) - (P(1)*x + b.px*x.^2/2)/b.EA + b.aT(1)*x;
  v = d(2) + (d(5) - d(2) - w(b, b.L))*x/b.L + w(b, x);   % (7.3)
end

function y = w(b, x)
  y = -b.aT(2)*x.^2/2;
  if b.EI > 0, y = y + (-b.P(3)*x.^2/2 + b.P(2)*x.^3/6 + b.py*x.^4/24)/b.EI; end
end
