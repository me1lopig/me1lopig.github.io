using Printf

const σci, mi, MR = 120.0, 32.0, 425.0                 # granito, matriz (MPa)
const H, γ = 200.0, 0.027                              # profundidad (m) y peso específico (MN/m³)

function macizo(GSI, D=0.0)
    mb = mi * exp((GSI - 100)/(28 - 14D))              # (7.2)
    s  = exp((GSI - 100)/(9 - 3D))                     # (7.3)
    a  = 1/2 + (exp(-GSI/15) - exp(-20/3))/6           # (7.4)
    σcm = σci*(mb + 4s - a*(mb - 8s))*(mb/4 + s)^(a - 1)/(2*(1 + a)*(2 + a))   # (7.7)
    σ3m = σcm * 0.47*(σcm/(γ*H))^(-0.94)               # (7.8), túnel
    q = (s + mb*σ3m/σci)^(a - 1)
    k = 6a*mb*q
    p = (1 + a)*(2 + a)
    φ = asind(k/(2p + k))                              # (7.10)
    c = σci*((1 + 2a)*s + (1 - a)*mb*σ3m/σci)*q/(p*sqrt(1 + k/p))              # (7.11)
    E = MR*σci/1000*(0.02 + (1 - D/2)/(1 + exp((60 + 15D - GSI)/11)))          # (7.12)
    (; mb, s, a, σcm, σ3m, φ, c, E)
end

println(" GSI   D     mb      s      a    σcm   σ3max    c     φ     Em")
for (GSI, D) in ((60, 0), (65, 0), (70, 0), (65, 1))
    m = macizo(GSI, D)
    @printf("%4d  %2d  %5.2f  %.4f  %.3f  %4.1f  %5.2f  %5.2f  %4.1f  %4.1f\n",
            GSI, D, m.mb, m.s, m.a, m.σcm, m.σ3m, m.c, m.φ, m.E)
end
