import math

# Reference standard D65 matrices for OKLab / sRGB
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

def oklab_to_linear_srgb(L, a, b_val):
    l_ = L + 0.3963377774 * a + 0.2158037573 * b_val
    m_ = L - 0.1055613458 * a - 0.0638541728 * b_val
    s_ = L - 0.0894841775 * a - 1.2914855480 * b_val

    l = l_**3
    m = m_**3
    s = s_**3

    lr = +4.0767434752 * l - 3.3077115913 * m + 0.2309699291 * s
    lg = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s
    lb = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s
    return lr, lg, lb

def oklch_to_rgb(L, C, h_deg):
    h_rad = math.radians(h_deg)
    a = C * math.cos(h_rad)
    b_val = C * math.sin(h_rad)
    lr, lg, lb = oklab_to_linear_srgb(L, a, b_val)
    in_gamut = (0.0 <= lr <= 1.0) and (0.0 <= lg <= 1.0) and (0.0 <= lb <= 1.0)
    r = round(linear_to_srgb(lr) * 255)
    g = round(linear_to_srgb(lg) * 255)
    b = round(linear_to_srgb(lb) * 255)
    return (r, g, b), in_gamut, (lr, lg, lb)

def hex_to_oklch(hx):
    hx = hx.lstrip('#')
    r, g, b = int(hx[0:2], 16), int(hx[2:4], 16), int(hx[4:6], 16)
    L, a, b_val = srgb_to_oklab(r, g, b)
    C = math.sqrt(a*a + b_val*b_val)
    h_deg = math.degrees(math.atan2(b_val, a)) % 360
    return L, C, h_deg

def relative_luminance(r, g, b):
    lr, lg, lb = srgb_to_linear(r), srgb_to_linear(g), srgb_to_linear(b)
    return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb

def contrast_ratio(rgb1, rgb2):
    L1 = relative_luminance(*rgb1)
    L2 = relative_luminance(*rgb2)
    return (max(L1, L2) + 0.05) / (min(L1, L2) + 0.05)

# Verify with #25342e
L, C, h = hex_to_oklch("#25342e")
rgb, in_g, lins = oklch_to_rgb(L, C, h)
print(f"#25342e -> OKLCH({L:.4f}, {C:.4f}, {h:.2f}) -> RGB={rgb}, in_gamut={in_g}")

# Notice muted #58665f contrast ratio:
L_mut, C_mut, h_mut = hex_to_oklch("#58665f")
rgb_mut, _, _ = oklch_to_rgb(L_mut, C_mut, h_mut)
rgb_paper, _, _ = oklch_to_rgb(*hex_to_oklch("#f6f4ed"))
print(f"Muted #58665f on paper: {contrast_ratio(rgb_mut, rgb_paper):.2f}:1")

# If muted needs WCAG AA normal text (>= 4.5:1), what darker shade works?
for dark_hex in ["#4e5c55", "#47544e", "#43504a", "#3f4c47"]:
    L_d, C_d, h_d = hex_to_oklch(dark_hex)
    rgb_d, in_g, _ = oklch_to_rgb(L_d, C_d, h_d)
    cr = contrast_ratio(rgb_d, rgb_paper)
    print(f"Darker muted {dark_hex} -> oklch({L_d:.4f} {C_d:.4f} {h_d:.2f}) on paper: {cr:.2f}:1 (gamut: {in_g})")
