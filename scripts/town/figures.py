"""Hand-modelled figures. Run: python figures.py <out dir> [names...]"""
import sys, numpy as np
from sdf import *

SAL, IVORY, VERM, BLACK, GOLD = "#4a2a1a", "#efe3c4", "#b3200f", "#120d0b", "#c98f2c"

def grainy(axis=1, f=9):
    def paint(P, N, C, occ):
        q = P * f; q[:, axis] *= 0.12; g = noise(q * 7, 1, 3) * 0.5 + 0.5; return C * (0.74 + 0.4 * g)[:, None]
    return paint

def lakhey():
    """Majipa Lakhey: broad face, long pierced ears, splayed tusks. The paint is a separate texture (panels.py mask)."""
    s = Sculpt(); E = lambda c, r: (lambda P: ell(P, c, r)); mir = lambda P: np.concatenate([np.abs(P[..., :1]), P[..., 1:]], -1); both = lambda f: (lambda P: f(mir(P))); W = "#ffffff"
    s.add(E((0, 0.035, -0.02), (0.292, 0.3, 0.17)), W).add(E((0, -0.13, 0.0), (0.262, 0.2, 0.155)), W, 0.06)
    s.add(both(E((0.145, -0.09, 0.085), (0.095, 0.085, 0.07))), W, 0.05).add(both(lambda P: path(P, [(0.035, 0.125, 0.135), (0.11, 0.17, 0.125), (0.21, 0.16, 0.055)], [0.024, 0.032, 0.02])), W, 0.03)
    s.cut(both(E((0.136, 0.06, 0.185), (0.098, 0.05, 0.05))), None, 0.02).add(both(E((0.13, 0.06, 0.088), (0.083, 0.044, 0.056))), W, 0.004)
    s.add(both(lambda P: path(P, [(0.05, 0.045, 0.142), (0.085, 0.098, 0.146), (0.145, 0.108, 0.128), (0.215, 0.062, 0.07)], [0.007, 0.009, 0.009, 0.006])), W, 0.006).add(both(lambda P: path(P, [(0.05, 0.045, 0.142), (0.09, 0.018, 0.142), (0.15, 0.018, 0.12), (0.215, 0.062, 0.07)], [0.007, 0.008, 0.008, 0.006])), W, 0.006)
    s.add(E((0, 0.2, 0.125), (0.053, 0.053, 0.03)), W, 0.006).add(lambda P: cap(P, (0, 0.105, 0.13), (0, -0.025, 0.19), 0.02, 0.036), W, 0.025).add(both(E((0.04, -0.045, 0.165), (0.032, 0.026, 0.032))), W, 0.014).cut(both(E((0.03, -0.066, 0.188), (0.012, 0.009, 0.016))), None, 0.005)
    s.add(both(lambda P: path(P, [(0, -0.095, 0.176), (0.07, -0.088, 0.168), (0.14, -0.105, 0.13), (0.168, -0.15, 0.105)], [0.019, 0.022, 0.021, 0.016])), W, 0.012).add(both(lambda P: path(P, [(0, -0.222, 0.172), (0.07, -0.216, 0.162), (0.135, -0.19, 0.13), (0.168, -0.15, 0.105)], [0.022, 0.022, 0.02, 0.016])), W, 0.012)
    s.cut(E((0, -0.157, 0.19), (0.135, 0.04, 0.06)), None, 0.008)
    for i in range(8): x = -0.105 + i * 0.03; s.add(lambda P, x=x: box(P, (x, -0.142, 0.15 - x * x * 2.2), (0.0135, 0.02, 0.012), 0.005), W, 0.002).add(lambda P, x=x: box(P, (x, -0.181, 0.146 - x * x * 2.2), (0.0135, 0.016, 0.012), 0.005), W, 0.002)
    s.add(both(lambda P: path(P, [(0.062, -0.122, 0.185), (0.1, -0.15, 0.205), (0.15, -0.195, 0.2), (0.205, -0.225, 0.165)], [0.021, 0.021, 0.017, 0.005])), W, 0.004)
    s.add(both(lambda P: box(P, (0.298, -0.075, 0.0), (0.05, 0.195, 0.03), 0.028)), W, 0.03).add(both(lambda P: path(P, [(0.25, 0.09, 0.02), (0.3, 0.115, 0.022), (0.333, 0.06, 0.022), (0.338, -0.1, 0.022), (0.35, -0.23, 0.02), (0.28, -0.262, 0.015)], 0.017)), W, 0.012).cut(both(lambda P: box(P, (0.297, 0.01, 0.0), (0.013, 0.07, 0.08), 0.012)), None, 0.006)
    s.add(both(lambda P: np.maximum(np.hypot(P[..., 0] - 0.3, P[..., 1] + 0.175) - 0.045, np.abs(P[..., 2] - 0.035) - 0.02)), W, 0.004).add(both(lambda P: torus(P, (0.3, -0.175, 0.055), 0.036, 0.007)), W, 0.003).add(both(E((0.3, -0.175, 0.056), (0.015, 0.015, 0.01))), W, 0.003).add(both(lambda P: cap(P, (0.3, -0.07, 0.03), (0.3, -0.135, 0.045), 0.006)), W, 0.003)
    s.cut(lambda P: P[..., 2] + 0.06, None, 0.004)
    return s.mesh((-0.4, -0.38, -0.08), (0.4, 0.4, 0.26), 0.0042, None, 0.024, lambda P: 0.0009 * noise(P, 45, 2))

def naga():
    """Nagini bracket: three cobra hoods above a crowned figure who holds a vessel; scaled tail below."""
    s = Sculpt(); W = "#8a705a"; mir = lambda P: np.concatenate([np.abs(P[..., :1]), P[..., 1:]], -1); both = lambda f: (lambda P: f(mir(P))); E = lambda c, r: (lambda P: ell(P, c, r))
    s.add(lambda P: box(P, (0, 0.03, -0.02), (0.19, 0.33, 0.022), 0.01), W)
    s.add(both(lambda P: path(P, [(0.105, -0.02, 0.02), (0.15, 0.15, 0.03), (0.13, 0.32, 0.05), (0.115, 0.375, 0.1)], [0.05, 0.062, 0.05, 0.036])), W, 0.02).add(lambda P: path(P, [(0, 0.1, -0.05), (0, 0.34, -0.02), (0, 0.42, 0.1)], [0.075, 0.075, 0.046]), W, 0.02)
    for x, y in ((0, 0.415), (0.115, 0.37), (-0.115, 0.37)): s.add(E((x, y, 0.135), (0.036, 0.024, 0.036)), W, 0.012); [s.add(E((x + q * 0.022, y + 0.018, 0.14), (0.009, 0.008, 0.009)), W, 0.002) for q in (-1, 1)]; s.cut(lambda P, x=x, y=y: box(P, (x, y - 0.008, 0.17), (0.03, 0.002, 0.012)), W, 0.002)
    first = len(s.parts); s.add(E((0, 0.19, 0.075), (0.052, 0.068, 0.055)), W, 0.008).add(E((0, 0.15, 0.09), (0.033, 0.03, 0.034)), W, 0.01).add(lambda P: cap(P, (0, 0.2, 0.125), (0, 0.178, 0.136), 0.005, 0.009), W, 0.006).add(E((0, 0.157, 0.124), (0.014, 0.005, 0.006)), W, 0.002).add(both(E((0.021, 0.197, 0.121), (0.012, 0.005, 0.007))), W, 0.002).add(both(lambda P: path(P, [(0.007, 0.212, 0.126), (0.022, 0.219, 0.122), (0.038, 0.21, 0.108)], 0.003)), W, 0.002)
    for i, (r, y) in enumerate(((0.058, 0.235), (0.05, 0.255), (0.043, 0.275), (0.045, 0.295))): s.add(E((0, y, 0.062), (r, 0.015, r * 0.95)), W, 0.004)
    s.add(both(lambda P: torus(P, (0.064, 0.145, 0.075), 0.02, 0.007)), W, 0.003).add(both(E((0.064, 0.145, 0.078), (0.009, 0.009, 0.008))), W, 0.002)
    s.add(lambda P: path(P, [(0, 0.09, 0.05), (0, 0.0, 0.055), (0, -0.1, 0.05)], [0.066, 0.05, 0.06]), W, 0.02).add(lambda P: cap(P, (-0.1, 0.088, 0.045), (0.1, 0.088, 0.045), 0.036), W, 0.025).add(lambda P: ell(P, (0, 0.045, 0.075), (0.078, 0.038, 0.035)), W, 0.03).add(lambda P: smax(torus(P, (0, 0.02, 0.055), 0.066, 0.008, 1), -P[..., 2] + 0.03, 0.004), W, 0.003)
    for r in (0.052, 0.068, 0.083): s.add(lambda P, r=r: smax(smax(np.abs(np.hypot(P[..., 0], P[..., 1] - 0.135) - r) - 0.004, np.abs(P[..., 2] - 0.075) - 0.025, 0.002), P[..., 1] - 0.112, 0.002), W, 0.003)          # collars and a wrapped bodice
    for y in (-0.005, -0.025, -0.045): s.add(lambda P, y=y: torus(P, (0, y, 0.055), 0.068, 0.0055, 1), W, 0.003)
    s.add(both(lambda P: path(P, [(0.115, 0.07, 0.045), (0.15, -0.03, 0.06), (0.05, -0.075, 0.13)], [0.034, 0.027, 0.019])), W, 0.01).add(both(lambda P: torus(P, (0.135, 0.02, 0.052), 0.029, 0.005, 1)), W, 0.002).add(both(E((0.03, -0.075, 0.145), (0.024, 0.017, 0.016))), W, 0.006)
    s.add(E((0, -0.075, 0.14), (0.028, 0.026, 0.024)), W, 0.003).add(lambda P: cap(P, (0, -0.05, 0.14), (0, -0.015, 0.14), 0.02, 0.005), W, 0.003)
    s.add(lambda P: path(P, [(0, -0.12, 0.05), (0.02, -0.23, 0.06), (-0.03, -0.31, 0.05), (-0.15, -0.35, 0.03)], [0.072, 0.078, 0.062, 0.03]), W, 0.02)
    s.parts[first:] = [((lambda P, f=f: f(P - V(0, 0, 0.04))), *r) for f, *r in s.parts[first:]]                       # the figure stands clear of the hoods
    def paint(P, N, C, occ): g = noise(P * V(30, 3.4, 30), 1, 2); return C * np.clip(occ * 1.5 - 0.25, 0.12, 1)[:, None] * (0.72 + 0.5 * g + 0.35 * np.clip(N[:, 2], 0, 1) * 0.6)[:, None]
    def bump(P):
        x, y = P[..., 0], P[..., 1]; sc = np.sin(x * 190 + (np.floor(y * 55) % 2) * np.pi) * np.sin(y * 55 * np.pi * 2) * 0.0022 * (y < -0.13) ; rib = np.sin(y * 210) * 0.0022 * (np.abs(x) > 0.085) * (y > 0.08) * (y < 0.33); leaf = 0.004 * np.sin(np.hypot(np.abs(x) - 0.17, (y + 0.08) % 0.12 - 0.06) * 260) * (np.abs(x) > 0.155) * (P[..., 2] < 0.02); return sc + rib + leaf + 0.0022 * noise(P * V(70, 5, 70), 1, 1)
    return s.mesh((-0.24, -0.4, -0.06), (0.24, 0.47, 0.24), 0.0036, paint, 0.022, bump)

def lion():
    s = Sculpt(); st = "#a39c8d"; m = lambda f: (lambda P: f(np.concatenate([np.abs(P[..., :1]), P[..., 1:]], -1)))
    s.add(lambda P: path(P, [(0, 0.42, -0.3), (0, 0.72, -0.08), (0, 0.98, 0.12)], [0.27, 0.25, 0.22]), st, 0.08).add(lambda P: ell(P, (0, 0.88, 0.2), (0.23, 0.27, 0.2)), st, 0.08)
    s.add(m(lambda P: ell(P, (0.21, 0.36, -0.24), (0.15, 0.27, 0.29))), st, 0.04).add(m(lambda P: cap(P, (0.24, 0.2, -0.05), (0.25, 0.1, 0.12), 0.09, 0.09)), st, 0.04)
    s.add(m(lambda P: path(P, [(0.17, 0.85, 0.2), (0.18, 0.45, 0.32), (0.18, 0.14, 0.35)], [0.12, 0.085, 0.075])), st, 0.05).add(m(lambda P: ell(P, (0.18, 0.085, 0.43), (0.1, 0.075, 0.14))), st, 0.03)
    for t in (-0.055, 0.0, 0.055): s.add(m(lambda P, t=t: cap(P, (0.18 + t, 0.08, 0.5), (0.18 + t, 0.05, 0.57), 0.032, 0.025)), st, 0.008)
    s.add(lambda P: ell(P, (0, 1.24, 0.24), (0.25, 0.23, 0.24)), st, 0.06).add(lambda P: box(P, (0, 1.21, 0.46), (0.15, 0.055, 0.12), 0.05), st, 0.05).add(lambda P: box(P, (0, 1.055, 0.42), (0.13, 0.035, 0.12), 0.03), st, 0.03)
    s.cut(lambda P: box(P, (0, 1.118, 0.5), (0.125, 0.03, 0.12), 0.025), "#3c362e", 0.015)
    for x in np.linspace(-0.09, 0.09, 6): s.add(lambda P, x=x: ell(P, (x, 1.142, 0.545), (0.014, 0.022, 0.013)), st, 0.004)
    s.add(m(lambda P: cap(P, (0.105, 1.15, 0.54), (0.11, 1.08, 0.55), 0.02, 0.006)), st, 0.006).add(lambda P: ell(P, (0, 1.275, 0.555), (0.065, 0.04, 0.04)), st, 0.02)
    s.add(m(lambda P: ell(P, (0.105, 1.335, 0.42), (0.05, 0.045, 0.045))), st, 0.008).add(m(lambda P: path(P, [(0.03, 1.36, 0.46), (0.11, 1.41, 0.42), (0.19, 1.4, 0.32)], [0.026, 0.033, 0.016])), st, 0.012).add(m(lambda P: ell(P, (0.21, 1.42, 0.2), (0.05, 0.09, 0.04))), st, 0.02)
    rng = np.random.default_rng(2)
    for row in range(6):
        for i in range(9):
            a = np.radians(-118 + i * 29.5 + (row % 2) * 14); r = 0.265 - 0.008 * row; y = 1.38 - row * 0.105; z = 0.13 + np.cos(a) * r * (0.55 if np.cos(a) > 0 else 1.0) - row * 0.012; x = np.sin(a) * r
            if z > 0.27: continue
            s.add(lambda P, c=(x, y, z): ell(P, c, (0.058, 0.055, 0.058)), st, 0.008)
    s.add(lambda P: path(P, [(0, 0.3, -0.5), (0.0, 0.55, -0.6), (0, 0.85, -0.5), (0, 1.0, -0.42)], [0.06, 0.07, 0.09, 0.03]), st, 0.03).add(lambda P: torus(P - 0, (0, 0.93, 0.2), 0.225, 0.025, 1), st, 0.008)
    for i in range(7): a = np.radians(-66 + i * 22); s.add(lambda P, c=(np.sin(a) * 0.235, 0.88 - 0.05 * np.cos(a), 0.2 + np.cos(a) * 0.225): ell(P, c, (0.026, 0.036, 0.02)), st, 0.005)
    s.add(lambda P: box(P, (0, -0.02, 0), (0.42, 0.06, 0.66), 0.015), st, 0.01)
    def paint(P, N, C, occ):
        l = fbm(P, 5, 4); C *= (0.9 + 0.35 * l)[:, None]; up = np.clip(N[:, 1], 0, 1) * (l > 0.05); C = C * (1 - 0.3 * up[:, None]) + srgb("#6d6b3c") * 0.3 * up[:, None]; red = (np.hypot(P[:, 0], P[:, 1] - 1.41) < 0.05) & (P[:, 2] > 0.3); C[red] = srgb("#a5281a"); return C
    return s.mesh((-0.5, -0.09, -0.74), (0.5, 1.6, 0.74), 0.0105, paint, 0.06, lambda P: 0.004 * noise(P, 30, 1))

def dog():
    s = Sculpt(); c, l = "#a8713f", "#d7bd94"
    s.add(lambda P: path(P, [(-0.24, 0.1, 0.02), (-0.2, 0.125, -0.13), (-0.02, 0.135, -0.2), (0.17, 0.125, -0.15), (0.25, 0.11, 0.0)], [0.105, 0.125, 0.12, 0.12, 0.095]), c, 0.05)
    s.add(lambda P: path(P, [(0.25, 0.12, 0.0), (0.2, 0.1, 0.13), (0.1, 0.075, 0.17)], [0.08, 0.066, 0.06]), c, 0.04).add(lambda P: ell(P, (0.065, 0.08, 0.165), (0.078, 0.062, 0.064)), c, 0.03).add(lambda P: cap(P, (0.02, 0.066, 0.17), (-0.065, 0.045, 0.165), 0.04, 0.024), l, 0.02).add(lambda P: ell(P, (-0.088, 0.052, 0.163), (0.014, 0.012, 0.015)), BLACK, 0.004)
    for z in (0.118, 0.213): s.add(lambda P, z=z: path(P, [(0.105, 0.125, z), (0.125, 0.12, z + (0.03 if z > .17 else -0.03)), (0.115, 0.075, z + (0.045 if z > .17 else -0.04))], [0.02, 0.024, 0.008]), "#7d4e2a", 0.01)
    s.add(lambda P: path(P, [(-0.24, 0.09, 0.05), (-0.14, 0.05, 0.16), (-0.02, 0.03, 0.1)], [0.085, 0.045, 0.024]), c, 0.03).add(lambda P: path(P, [(0.2, 0.07, 0.03), (0.06, 0.035, 0.07), (-0.05, 0.025, 0.12)], [0.055, 0.032, 0.025]), l, 0.02).add(lambda P: path(P, [(-0.3, 0.07, -0.02), (-0.31, 0.045, 0.12), (-0.21, 0.035, 0.24), (-0.08, 0.03, 0.25)], [0.035, 0.036, 0.034, 0.014]), c, 0.02)
    s.cut(lambda P: ell(P, (0.0, -0.05, 0), (1, 0.055, 1)), None, 0.01)
    def paint(P, N, C, occ):
        t = fbm(P, 6, 3); C *= (0.92 + 0.35 * t)[:, None]; w = (P[:, 1] < 0.055 + 0.03 * t) & (N[:, 1] < 0.4); C[w] = C[w] * 0.5 + srgb(l) * 0.5; e = (np.hypot(P[:, 0] - 0.035, P[:, 1] - 0.1) < 0.012) & (np.abs(P[:, 2] - 0.165) > 0.03); C[e] = srgb("#1d120c"); return C
    return s.mesh((-0.4, -0.01, -0.36), (0.38, 0.3, 0.32), 0.0052, paint, 0.03, lambda P: 0.0022 * noise(P * V(26, 40, 26), 1, 1) + 0.0012 * noise(P, 80, 2))

def pigeon():
    s = Sculpt(); g = "#7d8590"
    s.add(lambda P: path(P, [(0, 0.075, -0.07), (0, 0.1, 0.0), (0, 0.125, 0.045)], [0.03, 0.05, 0.043]), g, 0.03).add(lambda P: path(P, [(0, 0.13, 0.05), (0, 0.18, 0.062)], [0.031, 0.02]), "#4d6a63", 0.02).add(lambda P: ell(P, (0, 0.198, 0.07), (0.018, 0.018, 0.022)), "#6a7280", 0.012).add(lambda P: cap(P, (0, 0.196, 0.09), (0, 0.19, 0.107), 0.006, 0.002), "#2b2726", 0.003)
    for x in (-1, 1): s.add(lambda P, x=x: ell(P, (x * 0.042, 0.1, -0.02), (0.014, 0.034, 0.075)), "#a3a9b0", 0.008).add(lambda P, x=x: cap(P, (x * 0.018, 0.055, 0.0), (x * 0.018, 0.004, 0.005), 0.005), "#a5493a", 0.004).add(lambda P, x=x: cap(P, (x * 0.018, 0.005, -0.008), (x * 0.018, 0.005, 0.026), 0.0045), "#a5493a", 0.003)
    s.add(lambda P: box(P, (0, 0.066, -0.13), (0.022, 0.005, 0.05), 0.004), "#5d646e", 0.02)
    def paint(P, N, C, occ): b = (np.abs(P[:, 0]) > 0.035) & (P[:, 2] < -0.03) & (np.sin(P[:, 2] * 180) > 0.35) & (P[:, 1] > .07); C[b] = srgb("#23262c"); return C
    return s.mesh((-0.07, -0.005, -0.19), (0.07, 0.23, 0.12), 0.0032, paint, 0.012)

SKIN = "#8f5b3c"
def head(s, x, y, z, hair="#17110f", topi=None, bun=False, look=0, skin=SKIN):
    E = lambda c, r: (lambda P: ell(P, (x + c[0], y + c[1], z + c[2]), r))
    s.add(E((0, 0.012, -0.004), (0.074, 0.1, 0.09)), skin, 0.015).add(E((0, -0.055, 0.026), (0.047, 0.048, 0.055)), skin, 0.03).add(lambda P: cap(P, (x, y + 0.012, z + 0.082), (x, y - 0.022, z + 0.097), 0.007, 0.0115), skin, 0.012).add(E((0, -0.05, 0.081), (0.018, 0.005, 0.008)), "#a8433c" if bun else "#7a4233", 0.003).add(E((0, -0.0595, 0.079), (0.0145, 0.005, 0.008)), "#a8433c" if bun else "#7a4233", 0.003)
    for q in (-1, 1): s.add(E((q * 0.036, -0.022, 0.063), (0.024, 0.022, 0.02)), skin, 0.02).add(E((q * 0.03, 0.012, 0.0765), (0.0135, 0.0062, 0.007)), "#c9b9a8", 0.002).add(E((q * 0.03, 0.012, 0.0795), (0.007, 0.0068, 0.0062)), "#120c0a", 0.001).add(lambda P, q=q: path(P, [(x + q * 0.015, y + 0.0145, z + 0.083), (x + q * 0.031, y + 0.0205, z + 0.0825), (x + q * 0.047, y + 0.014, z + 0.0725)], 0.0024), "#120c0a", 0.001).add(lambda P, q=q: path(P, [(x + q * 0.014, y + 0.033, z + 0.084), (x + q * 0.033, y + 0.04, z + 0.079), (x + q * 0.052, y + 0.03, z + 0.066)], [0.0018, 0.0024, 0.0012]), "#2a1c16", 0.001).add(E((q * 0.074, -0.004, 0.0), (0.011, 0.025, 0.015)), skin, 0.004)
    s.add(lambda P: smax(ell(P, (x, y + 0.026, z - 0.016), (0.083, 0.106, 0.096)), P[..., 2] - z - 0.05 + (P[..., 1] - y) * -0.6, 0.01), hair, 0.006); s.add(lambda P: cap(P, (x, y - 0.19, z - 0.015), (x, y - 0.075, z - 0.005), 0.046, 0.039), skin, 0.02)
    if bun:
        s.add(E((0, 0.02, -0.112), (0.05, 0.052, 0.042)), hair, 0.008).add(E((0, 0.052, 0.084), (0.0042, 0.0042, 0.004)), "#a50f12", 0.001)
        for i in range(6): a = i * 0.75 - 0.6; s.add(E((0.046 + 0.018 * np.cos(a), 0.05 + 0.026 * np.sin(a), -0.075 - 0.007 * i), (0.016, 0.016, 0.016)), "#b3121a", 0.002)
        for q in (-1, 1): s.add(E((q * 0.079, -0.037, 0.008), (0.0085, 0.012, 0.0085)), GOLD, 0.002)
    if topi: s.add(lambda P: smax(cap(P, (x, y + 0.06, z - 0.012), (x + 0.012, y + 0.15, z - 0.02), 0.092, 0.07), -(P[..., 1] - y - 0.055), 0.006), topi, 0.003)

def folds(k=1.0): return lambda P: k * 0.006 * np.sin(np.arctan2(P[..., 0], P[..., 2] + 1e-6) * 17 + 5 * noise(P, 2.5, 1)) * np.clip(1.1 - P[..., 1], 0, 1) + 0.0035 * noise(P, 13, 2)
def cloth(borders=()):
    def paint(P, N, C, occ):
        C *= (0.86 + 0.3 * fbm(P, 9, 3))[:, None]
        for lo, hi, c, only in borders: m = (P[:, 1] > lo) & (P[:, 1] < hi) & (np.abs(C - 0).sum(1) >= 0); near = np.abs(C / np.maximum(srgb(only), 1e-3) - 1).max(1) < 0.45; C[m & near] = srgb(c)
        return C
    return paint

FAIR, CHARCOAL, CLOTH, RED = "#b07a58", "#15121a", "#ece5d8", "#b01018"
def patasi(P, C, hem=0.3, dress=None):
    """Haku patasi: black cotton with a deep red hem, a slanting red edge, gold piping, and a dotted blouse."""
    x, y, z = P.T; blk = np.abs(C - srgb(CHARCOAL)).sum(1) < 0.02; skirt = blk & (y < 1.0); g = srgb("#d3a23c"); C[skirt & (y < hem)] = srgb(RED); C[skirt & (np.abs(y - hem) < 0.006)] = g
    d = (y - 0.72) * 0.62 - (x + 0.01) * 0.78; band = skirt & (z > 0.02) & (np.abs(d) < 0.052) & (y > hem); C[band] = srgb(RED); C[skirt & (z > 0.02) & (y > hem) & (np.abs(np.abs(d) - 0.054) < 0.005)] = g
    b = blk & (y >= 1.0); u = np.arctan2(x, z + 0.3) * 60 + x * 20; C[b] = C[b] * (1 + 0.9 * (np.sin(u * 1.3)[b] > 0.6))[:, None]; return C

def newari(pot):
    s = Sculpt(); K, W = CHARCOAL, CLOTH
    s.add(lambda P: path(P, [(0, 1.0, 0), (0, 0.8, -0.005), (0, 0.45, 0), (0, 0.1, 0.0)], [0.128, 0.16, 0.155, 0.168]) + np.abs(P[..., 2]) * 0.12, K, 0.05).add(lambda P: path(P, [(0, 1.05, 0), (0, 1.22, 0.012), (0, 1.33, 0.0)], [0.112, 0.128, 0.115]), K, 0.04).add(lambda P: cap(P, (-0.125, 1.365, -0.01), (0.125, 1.365, -0.01), 0.05), K, 0.05)
    torso = lambda P: smin(path(P, [(0, 1.0, 0), (0, 1.22, 0.012), (0, 1.34, 0.0)], [0.128, 0.13, 0.117]), cap(P, (-0.12, 1.365, -0.01), (0.13, 1.365, -0.01), 0.052), 0.05)
    s.add(lambda P: smax(torso(P) - 0.012 - 0.003 * np.sin((P[..., 0] * 0.6 + P[..., 1]) * 95), np.abs(P[..., 1] - 1.055) - 0.062, 0.012), W, 0.006)                                                       # patuka round the waist
    edge = lambda P: 1.165 + P[..., 0] * 0.28; s.add(lambda P: smax(smax(torso(P) - 0.02 - 0.003 * np.sin((P[..., 0] * 0.75 + P[..., 1]) * 70), edge(P) - P[..., 1], 0.008), P[..., 1] - 1.395 - P[..., 0] * 0.95, 0.008), W, 0.004)  # shawl from the right side up over the left shoulder
    s.add(lambda P: 0.7 * box(P + np.stack([0.009 * np.sin(P[..., 2] * 75 + P[..., 1] * 3) - 0.055 * np.clip(P[..., 1] - 1.12, 0, 1) - 0.02, 0 * P[..., 1], (P[..., 2] + 0.03) * 0.9 * np.clip(P[..., 1] - 0.95, 0, 0.5)], -1), (0.205, 1.12, -0.03), (0.011, 0.27, 0.085), 0.01), W, 0.012)
    arms = (((0.16, 1.36, 0), (0.25, 1.14, 0.03), (0.07, 1.05, 0.2)), ((-0.16, 1.36, 0), (-0.25, 1.14, 0.03), (-0.07, 1.055, 0.2))) if not pot else (((0.16, 1.36, 0), (0.28, 1.15, 0.02), (0.26, 1.02, 0.17)), ((-0.16, 1.36, 0), (-0.22, 1.12, 0.0), (-0.2, 0.96, 0.07)))
    for a, b, c in arms: s.add(lambda P, a=a, b=b, c=c: path(P, [a, b, c], [0.05, 0.041, 0.032]), K, 0.015).add(lambda P, b=b, c=c: ell(P, tuple(np.array(c) + (np.array(c) - np.array(b)) * 0.2), (0.026, 0.026, 0.03) if not pot else (0.025, 0.034, 0.03)), FAIR, 0.008).add(lambda P, b=b, c=c: ell(P, c, (0.036, 0.03, 0.034)), RED, 0.004)
    if pot: s.add(lambda P: ell(P, (0.31, 1.0, 0.13), (0.135, 0.12, 0.135)), GOLD, 0.004).add(lambda P: cap(P, (0.31, 1.1, 0.13), (0.31, 1.15, 0.13), 0.055, 0.05), GOLD, 0.012).add(lambda P: torus(P, (0.31, 1.175, 0.13), 0.062, 0.013, 1), GOLD, 0.006)
    n = 30
    for i in range(n): t = np.pi * i / (n - 1); s.add((lambda c: (lambda P: ell(P, c, (0.0082, 0.0082, 0.0082))))((-np.cos(t) * 0.062, 1.43 - np.sin(t) * 0.225, 0.07 + np.sin(t) ** 0.6 * 0.094)), RED if i % 5 else "#1a1010", 0.001)
    for x in (-0.07, 0.07): s.add(lambda P, x=x: ell(P, (x, 0.035, 0.07 + (0.06 if x > 0 else 0)), (0.042, 0.034, 0.11)), FAIR, 0.01).add(lambda P, x=x: box(P, (x, 0.012, 0.075 + (0.06 if x > 0 else 0)), (0.044, 0.012, 0.115), 0.01), GOLD, 0.003)
    head(s, 0, 1.6, 0.02, bun=True, skin=FAIR)
    def paint(P, N, C, occ):
        C = patasi(P, C); x, y, z = P.T; w = np.abs(C - srgb(W)).sum(1) < 0.02; e = 1.165 + x * 0.28; C[w & (y > 1.118) & (np.abs(y - e - 0.012) < 0.024) & (x < 0.185)] = srgb(RED); C[w & (x > 0.17) & (y < 0.92) & (y > 0.865)] = srgb(RED); return C * (0.9 + 0.2 * fbm(P, 11, 3))[:, None]
    f = lambda P: 0.0055 * np.sin(np.arctan2(P[..., 0], P[..., 2] + 1e-6) * 13 + 4 * noise(P, 2.5, 1)) * np.clip((0.95 - P[..., 1]) * 1.6, 0, 1) + 0.0018 * noise(P, 13, 2) * (P[..., 1] < 1.4)
    return s.figure((-0.36, -0.01, -0.3), (0.47, 1.78, 0.34), 0.0068, 1.49, paint, 0.045, f)

def woman_pot(): return newari(True)
def woman(): return newari(False)

def man_walk():
    s = Sculpt(); D, V_, = "#cfc4ab", "#2c2f38"
    s.add(lambda P: path(P, [(0.09, 0.88, 0), (0.1, 0.48, 0.13), (0.1, 0.1, 0.14)], [0.105, 0.078, 0.05]), D, 0.03).add(lambda P: path(P, [(-0.09, 0.88, 0), (-0.1, 0.48, -0.02), (-0.1, 0.12, -0.22)], [0.105, 0.078, 0.05]), D, 0.03).add(lambda P: path(P, [(0, 0.8, 0), (0, 1.0, 0)], [0.17, 0.16]), D, 0.03)
    s.add(lambda P: path(P, [(0, 1.0, 0), (0, 1.36, 0)], [0.15, 0.165]), V_, 0.03).add(lambda P: cap(P, (-0.14, 1.42, 0), (0.14, 1.42, 0), 0.066), V_, 0.04).add(lambda P: cap(P, (0, 1.34, 0.125), (0, 1.47, 0.075), 0.018, 0.05), D, 0.004).add(lambda P: smax(path(P, [(0, 1.05, 0), (0, 0.74, 0.0)], [0.158, 0.2]), 0.76 + 0.06 * np.abs(P[..., 0]) - P[..., 1], 0.01), D, 0.006)
    for q, z in ((-1, 0.16), (1, -0.12)): s.add(lambda P, q=q, z=z: path(P, [(q * 0.2, 1.42, 0), (q * 0.27, 1.14, z * 0.3), (q * 0.25, 0.94, z * 1.5)], [0.058, 0.046, 0.036]), D, 0.02).add(lambda P, q=q, z=z: ell(P, (q * 0.25, 0.87, z * 1.75), (0.027, 0.055, 0.035)), SKIN, 0.01)
    s.add(lambda P: ell(P, (0.1, 0.045, 0.2), (0.048, 0.045, 0.125)), "#2b1c14", 0.01).add(lambda P: ell(P, (-0.1, 0.055, -0.19), (0.048, 0.045, 0.12)), "#2b1c14", 0.01); head(s, 0, 1.67, 0.02, "#59524c", topi="#1b1718")
    def paint(P, N, C, occ):
        C *= (0.86 + 0.3 * fbm(P, 9, 3))[:, None]; m = (P[:, 1] > 1.725) & (np.abs(P[:, 0]) < .12); a = np.arctan2(P[:, 0], P[:, 2]) * 7; h = (P[:, 1] - 1.72) * 60; k = (np.floor(a) + np.floor(h)) % 3; pal = np.array([srgb("#a3271b"), srgb("#1c1a1c"), srgb("#d39a35")]); C[m] = pal[k[m].astype(int)] * 0.9; return C
    return s.figure((-0.36, -0.01, -0.36), (0.36, 1.88, 0.38), 0.0085, 1.535, paint, 0.05, lambda P: 0.0035 * noise(P * V(1, 0.5, 1), 13, 2) + 0.003 * np.sin(P[..., 1] * 40 + 6 * noise(P, 3)))

def seated(woman=False):
    s = Sculpt(); A, B = (CHARCOAL, CHARCOAL) if woman else ("#b9b19c", "#3a4a3f")
    s.add(lambda P: path(P, [(0, 0.14, -0.05), (0, 0.42, -0.04), (0, 0.6, 0.0)], [0.175, 0.15, 0.155]), B, 0.05).add(lambda P: cap(P, (-0.13, 0.66, 0), (0.13, 0.66, 0), 0.062), B, 0.04)
    for q in (-1, 1): s.add(lambda P, q=q: path(P, [(q * 0.1, 0.12, 0.0), (q * 0.27, 0.13, 0.2), (q * 0.02, 0.07, 0.29)], [0.115, 0.085, 0.06]), A, 0.04).add(lambda P, q=q: path(P, [(q * 0.18, 0.66, 0), (q * 0.27, 0.42, 0.06), (q * 0.13, 0.28, 0.24)], [0.056, 0.047, 0.036]), B, 0.02).add(lambda P, q=q: ell(P, (q * 0.08, 0.265, 0.28), (0.045, 0.028, 0.04)), SKIN, 0.01).add(lambda P, q=q: ell(P, (q * 0.07, 0.045, 0.33), (0.1, 0.035, 0.045)), SKIN, 0.01)
    if woman: s.add(lambda P: path(P, [(-0.15, 0.7, 0.05), (0.0, 0.5, 0.15), (0.13, 0.32, 0.13)], [0.06, 0.066, 0.055]), CLOTH, 0.012).add(lambda P: torus(P, (0, 0.36, -0.03), 0.135, 0.035, 1), CLOTH, 0.01)
    else: s.add(lambda P: torus(P, (0, 0.735, 0.0), 0.075, 0.03, 1), "#8d2a20", 0.01)
    head(s, 0, 0.88, 0.03, "#8b857e" if not woman else "#2a2320", topi=None if woman else "#1b1718", bun=woman, skin=FAIR if woman else SKIN)
    def seat(P, N, C, occ):
        x, y, z = P.T; k = np.abs(C - srgb(CHARCOAL)).sum(1) < 0.02; hem = k & (y < 0.32) & (np.hypot(x * 0.9, z - 0.05) > 0.235); C[hem] = srgb(RED); return C * (0.88 + 0.24 * fbm(P, 9, 3))[:, None]
    return s.figure((-0.42, -0.01, -0.28), (0.42, 1.1, 0.42), 0.0075, 0.775, seat, 0.045, lambda P: 0.004 * np.sin(P[..., 1] * 45 + 7 * noise(P, 3)) + 0.003 * noise(P, 14, 2))

def spout():
    """Hiti: the makara water spout."""
    s = Sculpt(); st = "#8d8574"; m = lambda f: (lambda P: f(np.concatenate([np.abs(P[..., :1]), P[..., 1:]], -1)))
    s.add(lambda P: path(P, [(0, 0, -0.1), (0, 0.03, 0.25), (0, 0.0, 0.5)], [0.15, 0.13, 0.095]), st, 0.03).add(lambda P: path(P, [(0, 0.1, 0.38), (0, 0.2, 0.55), (0, 0.32, 0.54), (0, 0.34, 0.45)], [0.08, 0.055, 0.04, 0.02]), st, 0.03).add(m(lambda P: ell(P, (0.105, 0.12, 0.28), (0.045, 0.045, 0.045))), st, 0.01).add(m(lambda P: path(P, [(0.07, 0.17, 0.33), (0.13, 0.19, 0.24), (0.15, 0.14, 0.1)], [0.022, 0.028, 0.012])), st, 0.01).cut(lambda P: cap(P, (0, 0.035, 0.36), (0, 0.02, 0.7), 0.05), "#2e2a22", 0.01)
    for i in range(4): s.add(m(lambda P, i=i: path(P, [(0.13, -0.05 + i * 0.05, 0.1 - i * 0.02), (0.17, 0.0 + i * 0.05, 0.02)], [0.025, 0.012])), st, 0.008)
    def paint(P, N, C, occ): l = fbm(P, 9, 4); C *= (0.9 + 0.3 * l)[:, None]; w = np.clip(l + 0.3 - P[:, 1] * 2, 0, 1)[:, None]; return C * (1 - 0.5 * w) + srgb("#4b5526") * 0.5 * w
    return s.mesh((-0.24, -0.2, -0.2), (0.24, 0.42, 0.66), 0.008, paint, 0.04, lambda P: 0.003 * noise(P, 40, 1))

ALL = dict(lakhey=lakhey, lion=lion, dog=dog, pigeon=pigeon, woman_pot=woman_pot, woman=woman, naga=naga, man_walk=man_walk, seated_man=seated, seated_woman=lambda: seated(True), spout=spout)
if __name__ == "__main__":
    for n in sys.argv[2:] or ALL: save(f"{sys.argv[1]}/{n}.glb", {n: ALL[n]()})
