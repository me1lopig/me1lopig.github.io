function s = cme_comprueba(r)
% Resultante de las cargas y las reacciones: tiene que ser nula
  Q = r.F + r.R;  x = r.nudos(:,1);  y = r.nudos(:,2);
  s = [sum(Q(:,1)), sum(Q(:,2)), sum(Q(:,3) + x.*Q(:,2) - y.*Q(:,1))];
end
