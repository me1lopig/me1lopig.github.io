addpath(fullfile(fileparts(mfilename('fullpath')), 'programa'));

EA = 210e6*80e-4;  EI = 210e6*6000e-8;                           % kN, kN*m2
X5 = [0 0; 0 3; 4 6; 4 0; 4 3];                                  % portico de cinco nudos
B5 = [[1 2; 2 3; 5 2; 5 3; 5 4], repmat([EA EI 0 0], 5, 1)];
A5 = [1 1 1 1; 4 1 1 1];
F5 = [2 30 0 0; 3 0 -60 0];

c = {};
e = struct('nudos', [0 3; 0 0; 4 0], 'barras', [1 3 2.1e5 0 1 1; 2 3 2.1e5 0 1 1], ...
           'apoyos', [1 1 1 0; 2 1 1 0], 'cargas', [3 0 -30 0]);
c(end+1,:) = {'T3 Mensula, v3 (mm)', e, @(r) 1000*r.u(3,2), -3.000};
e = struct('nudos', X5, 'barras', B5, 'apoyos', A5, 'cargas', F5);
c(end+1,:) = {'T3 Portico, u2 (mm)', e, @(r) 1000*r.u(2,1), 3.787};
c(end+1,:) = {'T3 Portico, M4 (kN*m)', e, @(r) r.R(4,3), 25.75};
e = struct('nudos', [0 0; 6 0; 10 0], 'barras', [1 2 EA EI 0 0; 2 3 EA EI 0 0], ...
           'apoyos', [1 1 1 1; 2 0 1 0; 3 0 1 0], 'repartidas', [1 0 -20]);
c(end+1,:) = {'T4 Viga, M1 (kN*m)', e, @(r) r.R(1,3), 74.12};
e = struct('nudos', X5, 'barras', B5, 'apoyos', A5, 'repartidas', [3 0 -20], ...
           'termicas', [2 30 0], 'asientos', [4 0 -0.010 0]);
c(end+1,:) = {'T4 Portico, M4 (kN*m)', e, @(r) r.R(4,3), 14.84};
e = struct('nudos', [0 0; 6 0], 'barras', [1 2 EA EI 0 1], 'apoyos', [1 1 1 1; 2 1 1 0], 'repartidas', [1 0 -20]);
c(end+1,:) = {'T4 Rotula, qL2/8 (kN*m)', e, @(r) r.R(1,3), 90.00};
e = struct('nudos', X5, 'barras', B5, 'apoyos', [1 1 1 1; 4 1 1 0], 'cargas', F5, 'muelles', [4 0 0 1e4]);
c(end+1,:) = {'T5 Muelle, M4 (kN*m)', e, @(r) r.R(4,3), 13.45};
e = struct('nudos', [0 0; 0 3; 4 3], 'barras', [1 2 1e9 EI 0 0; 2 3 1e9 EI 0 0], ...
           'apoyos', [1 1 1 1; 3 0 1 0], 'cargas', [2 30 0 0]);
c(end+1,:) = {'T6 Pilar y viga, R3 (kN)', e, @(r) r.R(3,2), 7.79};

fprintf('Caso                        programa   apuntes   equilibrio\n');
si = {'NO', 'si'};
for k = 1:size(c, 1)
  r = cme_calcula(c{k,2});
  fprintf('%-27s%9.3f %9.2f   %s\n', c{k,1}, c{k,3}(r), c{k,4}, si{1 + (max(abs(cme_comprueba(r))) < 1e-6)});
end
