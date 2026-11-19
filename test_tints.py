import math

def srgb_to_linear(c):
    c = c / 255.0
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

def linear_to_srgb(c):
    c = max(0.0, min(1.0, c))
    return 12.92 * c if c <= 0.0031308 else 1.055 * (c ** (1.0 / 2.4)) - 0.055

def srgb_to_oklab(r, g, b):
    lr, lg, lb = srgb_to_linear(r), srgb_to_linear(g), srgb_to_linear(b)
    l = 0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb
    m = 0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb
    s = 0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb

    l_ = l**(1/3) if l > 0 else 0
    m_ = m**(1/3) if m > 0 else 0
    s_ = s**(1/3) if s > 0 else 0

    L = 0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_
    a = 1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_
    b_val = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_
    return L, a, b_val

def hex_to_oklch(hx):
    hx = hx.lstrip('#')
    r, g, b = int(hx[0:2], 16), int(hx[2:4], 16), int(hx[4:6], 16)
    L, a, b_val = srgb_to_oklab(r, g, b)
    C = math.sqrt(a*a + b_val*b_val)
    h_deg = math.degrees(math.atan2(b_val, a)) % 360
    return L, C, h_deg

# Let's pick clean in-gamut sRGB tints:
# Emergency tint: #fce8e6
# Amber tint: #fef3e2
# Orange tint: #faebe1
for name, hx in [
    ("emergency_bg", "#fce8e6"),
    ("amber_bg", "#fef3e2"),
    ("orange_bg", "#faebe1"),
    ("blue_bg", "#e8f1fb"),
    ("green_bg", "#e8f4ed"),
    ("violet_bg", "#f1edf7")
]:
    L, C, h = hex_to_oklch(hx)
    print(f"{name}: hex={hx} -> OKLCH: {L:.4f} {C:.4f} {h:.2f}")
