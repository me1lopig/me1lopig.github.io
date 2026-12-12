# Comprobación del equilibrio interno (1.14) para el campo de tensiones del ejemplo.
# Julia sin paquetes simbólicos: las derivadas se escriben a mano.
#   σx = 3x²y − 2y³,  σy = x³,  τxy = −3xy² + 2x³,  resto nulas
∂sx_∂x(x, y)  = 6x*y
∂txy_∂y(x, y) = -6x*y
∂txy_∂x(x, y) = -3y^2 + 6x^2
∂sy_∂y(x, y)  = 0.0

X(x, y) = 0.0 - (∂sx_∂x(x, y) + ∂txy_∂y(x, y))
Y(x, y) = 0.0 - (∂txy_∂x(x, y) + ∂sy_∂y(x, y))

for (x, y) in [(0.0, 0.0), (1.0, 2.0), (2.0, -1.0)]
    println("x = $x, y = $y  →  X = $(X(x, y)),  Y = $(Y(x, y))   (3y² − 6x² = $(3y^2 - 6x^2))")
end
