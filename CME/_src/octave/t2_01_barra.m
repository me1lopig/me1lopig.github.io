EA = 210e6*80e-4;  EI = 210e6*6000e-8;  L = 5;  % kN, kN*m2, m
c = 0.8;  s = 0.6;                              % cosenos de la barra 2-3

n = EA/L;  a = 12*EI/L^3;  b = 6*EI/L^2;  d = EI/L;
Kl = [ n   0    0   -n   0    0                 % (2.9), en ejes locales
       0   a    b    0  -a    b
       0   b   4*d   0  -b   2*d
      -n   0    0    n   0    0
       0  -a   -b    0   a   -b
       0   b   2*d   0  -b   4*d ];

LD = [c -s 0; s c 0; 0 0 1];                    % (2.18)
Lb = blkdiag(LD, LD);
K  = Lb*Kl*Lb';                                 % (2.21)

delta  = [0; 0; 0; 0.002; -0.001; 0.001];       % movimientos globales (m, rad)
deltal = Lb'*delta;
Pl     = Kl*deltal;

fprintf('Bloque JJ de K en ejes globales (kN, m):\n');
fprintf('%12.2f %12.2f %12.2f\n', K(4:6,4:6)');
if norm(K - K') < 1e-9*norm(K), sim = 'si'; else, sim = 'no'; end
fprintf('Simetrica: %s   rango: %d de 6\n', sim, rank(K, 1e-9*norm(K)));
fprintf('Movimientos locales en J: %.1f mm, %.1f mm, %.1f mrad\n', 1000*deltal(4:6));
fprintf('Fuerzas locales en I: %9.3f %9.3f %9.3f\n', Pl(1:3));
fprintf('Fuerzas locales en J: %9.3f %9.3f %9.3f\n', Pl(4:6));
