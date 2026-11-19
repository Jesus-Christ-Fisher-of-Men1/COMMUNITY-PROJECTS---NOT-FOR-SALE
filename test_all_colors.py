import math

def srgb_to_linear(c):
    c = c / 255.0
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

def linear_to_srgb(c):
    c = max(0.0, min(1.0, c))
    return 12.92 * c if c <= 0.0031308 else 1.055 * (c ** (1.0 / 2.4)) - 0.055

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
    in_gamut = (-0.0001 <= lr <= 1.0001) and (-0.0001 <= lg <= 1.0001) and (-0.0001 <= lb <= 1.0001)
    r = round(linear_to_srgb(lr) * 255)
    g = round(linear_to_srgb(lg) * 255)
    b = round(linear_to_srgb(lb) * 255)
    return (r, g, b), in_gamut

def relative_luminance(r, g, b):
    lr, lg, lb = srgb_to_linear(r), srgb_to_linear(g), srgb_to_linear(b)
    return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb

def contrast_ratio(rgb1, rgb2):
    L1 = relative_luminance(*rgb1)
    L2 = relative_luminance(*rgb2)
    return (max(L1, L2) + 0.05) / (min(L1, L2) + 0.05)

colors = {
    # Surfaces
    "surface_paper": (0.9668, 0.0095, 93.57),
    "surface_white": (1.0000, 0.0000, 0.0),
    "surface_subtle": (0.9422, 0.0122, 96.43),
    "surface_elevated": (0.9850, 0.0040, 93.0),
    "surface_sidebar": (0.2534, 0.0160, 168.67),
    
    # Text
    "text_ink": (0.3095, 0.0227, 168.32),
    "text_muted": (0.4962, 0.0204, 164.02),
    "text_dim": (0.5800, 0.0180, 165.0),
    "text_on_dark": (0.9700, 0.0080, 93.0),
    "text_muted_on_dark": (0.7500, 0.0120, 160.0),
    
    # Borders
    "border_default": (0.8963, 0.0136, 115.86),
    "border_subtle": (0.9250, 0.0100, 110.0),
    "border_focus": (0.3095, 0.0227, 168.32),
    
    # Accent
    "accent_brand": (0.5314, 0.1238, 36.57),
    "accent_hover": (0.4800, 0.1200, 36.57),
    "accent_subtle": (0.9492, 0.0211, 56.13),
    
    # Semantic
    "urgent_crimson": (0.5013, 0.1783, 28.70),
    "urgent_bg": (0.9464, 0.0221, 24.44),
    
    "amber_safeguard": (0.5265, 0.1222, 61.03),
    "amber_bg": (0.9682, 0.0254, 78.92),
    
    "blue_review": (0.4800, 0.1100, 240.0),
    "blue_bg": (0.9543, 0.0166, 250.84),
    
    "green_resolved": (0.4636, 0.0925, 155.46),
    "green_bg": (0.9562, 0.0157, 160.62),
    
    "violet_confession": (0.4463, 0.0761, 300.36),
    "violet_bg": (0.9521, 0.0139, 304.14),
    
    "orange_coi": (0.5500, 0.1400, 48.0),
    "orange_bg": (0.9492, 0.0211, 56.13)
}

print("=== CHECKING ALL COLORS IN GAMUT ===")
rgb_cache = {}
all_pass = True
for name, (L, C, h) in colors.items():
    rgb, in_g = oklch_to_rgb(L, C, h)
    rgb_cache[name] = rgb
    if not in_g:
        all_pass = False
        print(f"FAILED GAMUT: {name}")
    else:
        print(f"OK: {name:20} -> RGB: {rgb}")

print(f"\nAll in Gamut: {all_pass}")

print("\n=== VERIFYING CONTRAST PAIRS ===")
pairs = [
    ("text_ink", "surface_paper", 4.5),
    ("text_ink", "surface_white", 4.5),
    ("text_ink", "surface_subtle", 4.5),
    ("text_muted", "surface_paper", 4.5),
    ("text_muted", "surface_white", 4.5),
    ("text_on_dark", "surface_sidebar", 4.5),
    ("text_muted_on_dark", "surface_sidebar", 4.5),
    ("surface_white", "accent_brand", 4.5),
    ("surface_white", "urgent_crimson", 4.5),
    ("urgent_crimson", "urgent_bg", 4.5),
    ("amber_safeguard", "amber_bg", 4.5),
    ("blue_review", "blue_bg", 4.5),
    ("green_resolved", "green_bg", 4.5),
    ("violet_confession", "violet_bg", 4.5),
    ("orange_coi", "orange_bg", 4.5),
    ("border_default", "surface_paper", 1.2),
]

contrast_ok = True
for fg, bg, req in pairs:
    cr = contrast_ratio(rgb_cache[fg], rgb_cache[bg])
    status = "PASS" if cr >= req else "FAIL"
    if cr < req:
        contrast_ok = False
    print(f"[{status}] {fg:18} on {bg:18} = {cr:.2f}:1 (min {req}:1)")

print(f"\nAll Contrast OK: {contrast_ok}")
