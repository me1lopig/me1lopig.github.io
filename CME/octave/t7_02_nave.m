addpath(fullfile(fileparts(mfilename('fullpath')), 'programa'));

E = 210e6;  A = 62.6e-4;  I = 11770e-8;  At = 4.91e-4;           % kPa; IPE 330 y redondo de 25 mm (m2, m4)
marco   = [[1 2; 2 3; 3 4; 5 4], repmat([E*A E*I 0 0], 4, 1)];
tirante = [2 4 E*At 0 1 1];
e = struct('nudos', [0 0; 0 5; 6 7; 12 5; 12 0], 'apoyos', [1 1 1 0; 5 1 1 0], ...
           'repartidas', [1 4 0; 2 0 -6; 3 0 -6]);               % viento y carga en la cubierta (kN/m)

nombre = {'Sin tirante', 'Con tirante'};  lista = {marco, [marco; tirante]};
for k = 1:2
  e.barras = lista{k};
  r = cme_calcula(e);  Mmax = 0;
  for m = 1:numel(r.B)
    [~, ~, M] = cme_leyes(r.B{m}, linspace(0, r.B{m}.L, 101));
    Mmax = max(Mmax, max(abs(M)));
  end
  fprintf('%s\n', nombre{k});
  fprintf('  Descenso de la cumbrera: %.1f mm   Desplome en 4: %.1f mm\n', -1000*r.u(3,2), 1000*r.u(4,1));
  fprintf('  Reacciones en 1: %.2f y %.2f kN   En 5: %.2f y %.2f kN\n', r.R(1,1:2), r.R(5,1:2));
  fprintf('  Flector maximo: %.1f kN*m\n', Mmax);
  if k == 2, fprintf('  Axil del tirante: %.1f kN\n', cme_leyes(r.B{5}, 0)); end
end
