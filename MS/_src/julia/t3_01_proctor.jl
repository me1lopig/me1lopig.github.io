# Tema 3 · Densidad máxima y humedad óptima por mínimos cuadrados (operador \)
w = [12.0, 14.5, 17.0, 19.0, 21.5]; γd = [16.4, 17.2, 17.5, 17.2, 16.4]      # %, kN/m³
c = [ones(5) w w.^2] \ γd
wopt = -c[2] / 2c[3]; γmax = c[1] + c[2] * wopt + c[3] * wopt^2
G, γw = 2.70, 9.81
Sr = wopt / 100 * G / (G * γw / γmax - 1)
println("w óptima = $(round(wopt, digits = 1)) %   γd máx = $(round(γmax, digits = 2)) kN/m³   Sr = $(round(100Sr, digits = 0)) %")
