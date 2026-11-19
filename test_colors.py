import math
import re

def srgb_to_linear(c):
    c = c / 255.0
    if c <= 0.04045:
        return c / 12.92
    else:
        return ((c + 0.055) / 1.055) ** 2.4

def rgb_to_oklab(r, g, b):
    # r, g, b in 0..1 linear
    l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b
    m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b
    s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b

    l_ = l ** (1/3) if l > 0 else 0
    m_ = m ** (1/3) if m > 0 else 0
    s_ = s ** (1/3) if s > 0 else 0

    L = 0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_
    a = 1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_
    b_val = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_
    return L, a, b_val

def hex_to_oklch(hex_str):
    hex_str = hex_str.lstrip('#')
    r = int(hex_str[0:2], 16)
    g = int(hex_str[2:4], 16)
    b = int(hex_str[4:6], 16)
    lin_r = srgb_to_linear(r)
    lin_g = srgb_to_linear(g)
    lin_b = srgb_to_linear(b)
    L, a, b_val = rgb_to_oklab(lin_r, lin_g, lin_b)
    C = math.sqrt(a*a + b_val*b_val)
    h_rad = math.atan2(b_val, a)
    h_deg = math.degrees(h_rad) % 360
    return L, C, h_deg

def oklch_to_srgb(L, C, h_deg):
    h_rad = math.radians(h_deg)
    a = C * math.cos(h_rad)
    b = C * math.sin(h_rad)

    l_ = L + 0.3963377774 * a + 0.2158037573 * b
    m_ = L - 0.1055613458 * a - 0.0638541728 * b
    s_ = L - 0.0894841775 * a - 1.2914855480 * b

    l = l_**3
    m = m_**3
    s = s_**3

    lin_r = +4.0767434752 * l - 3.3077115913 * m + 0.2309699291 * s
    lin_g = -1.2684380046 * l - 2.6097574011 * m + 0.3413193965 * s
    lin_b = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s

    # Check gamut
    in_gamut = (0.0 <= lin_r <= 1.0) and (0.0 <= lin_g <= 1.0) and (0.0 <= lin_b <= 1.0)

    # clamped for display
    def to_gamma(c):
        c = max(0.0, min(1.0, c))
        if c <= 0.0031308:
            return 12.92 * c
        else:
            return 1.055 * (c ** (1.0 / 2.4)) - 0.055

    r = round(to_gamma(lin_r) * 255)
    g = round(to_gamma(lin_g) * 255)
    b = round(to_gamma(lin_b) * 255)
    return (r, g, b), in_gamut, (lin_r, lin_g, lin_b)

def relative_luminance(r, g, b):
    lin_r = srgb_to_linear(r)
    lin_g = srgb_to_linear(g)
    lin_b = srgb_to_linear(b)
    return 0.2126 * lin_r + 0.7152 * lin_g + 0.0722 * lin_b

def contrast_ratio(rgb1, rgb2):
    L1 = relative_luminance(*rgb1)
    L2 = relative_luminance(*rgb2)
    lighter = max(L1, L2)
    darker = min(L1, L2)
    return (lighter + 0.05) / (darker + 0.05)

hex_colors = {
    "ink": "#25342e",
    "muted": "#58665f",
    "line": "#dcded4",
    "accent": "#a74e35",
    "paper": "#f6f4ed",
    "pure_white": "#ffffff",
    "paper_card": "#ffffff",
    "paper_subtle": "#eeece3",
    "urgent_red": "#b3261e",
    "safeguard_amber": "#9c5700",
    "success_green": "#246842",
    "confession_purple": "#5b4a78",
    "staff_ink": "#1e2a25",
    "staff_sidebar": "#1b2521",
    "staff_canvas": "#f4f3ec"
}

print("=== HEX TO OKLCH ===")
for name, hx in hex_colors.items():
    L, C, h = hex_to_oklch(hx)
    (r, g, b), in_gamut, lins = oklch_to_srgb(L, C, h)
    print(f"{name:18}: hex={hx} -> oklch({L:.4f} {C:.4f} {h:.2f}) -> rgb({r},{g},{b}) in_gamut={in_gamut}")

print("\n=== CONTRAST RATIOS ===")
paper_rgb, _, _ = oklch_to_srgb(*hex_to_oklch(hex_colors["paper"]))
ink_rgb, _, _ = oklch_to_srgb(*hex_to_oklch(hex_colors["ink"]))
muted_rgb, _, _ = oklch_to_srgb(*hex_to_oklch(hex_colors["muted"]))
accent_rgb, _, _ = oklch_to_srgb(*hex_to_oklch(hex_colors["accent"]))
white_rgb = (255, 255, 255)

print(f"ink on paper: {contrast_ratio(ink_rgb, paper_rgb):.2f}:1 (requires >= 4.5:1)")
print(f"muted on paper: {contrast_ratio(muted_rgb, paper_rgb):.2f}:1 (requires >= 4.5:1)")
print(f"accent on paper: {contrast_ratio(accent_rgb, paper_rgb):.2f}:1")
print(f"white on accent: {contrast_ratio(white_rgb, accent_rgb):.2f}:1 (for primary buttons)")
print(f"ink on white: {contrast_ratio(ink_rgb, white_rgb):.2f}:1")
