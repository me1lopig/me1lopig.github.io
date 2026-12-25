using Printf

D, H = 54.0, 135.0          # mm
Ms, Msat = 803.0, 812.0     # g
P = 252.0                   # kN

V  = π*D^2/4 * H / 1000     # cm³
ρd = Ms / V                 # (1.1)
n  = (Msat - Ms) / V        # (1.2), 1 g de agua = 1 cm³
σc = 1000P / (π*D^2/4)      # (1.4), MPa

# Ensayo brasileño con un disco del mismo testigo
t, Pb = 27.0, 18.0          # mm, kN
σt = 2000Pb / (π*D*t)       # (1.11), MPa

@printf("ρd = %.2f g/cm³   n = %.1f %%\n", ρd, 100n)
@printf("σc = %.0f MPa     σt = %.1f MPa     σc/σt = %.0f\n", σc, σt, σc/σt)
