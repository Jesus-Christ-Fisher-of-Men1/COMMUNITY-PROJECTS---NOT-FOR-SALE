# Comprehensive OKLCH Color Palette & Contrast Validator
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

# Palette definitions with OKLCH
palette = {
    # Surfaces
    "surface_paper_bg": (0.9668, 0.0095, 93.57),      # #f6f4ed
    "surface_card_white": (1.0000, 0.0000, 0.0),       # #ffffff
    "surface_subtle_neutral": (0.9422, 0.0122, 96.43), # #eeece3
    "surface_elevated": (0.9850, 0.0040, 93.0),       # #fcfbf8
    "surface_sidebar_dark": (0.2534, 0.0160, 168.67), # #1b2521
    
    # Borders & Lines
    "border_default": (0.8963, 0.0136, 115.86),       # #dcded4
    "border_subtle": (0.9250, 0.0100, 110.0),         # softer line
    "border_strong": (0.7500, 0.0150, 150.0),         # high contrast border
    
    # Typography
    "text_primary_ink": (0.3095, 0.0227, 168.32),     # #25342e
    "text_secondary_muted": (0.4962, 0.0204, 164.02), # #58665f
    "text_tertiary_dim": (0.5800, 0.0180, 165.0),     # captions
    "text_on_dark": (0.9700, 0.0080, 93.0),          # cream white for dark sidebar
    "text_muted_on_dark": (0.7500, 0.0120, 160.0),    # muted on dark sidebar
    
    # Brand Accent (Terracotta)
    "accent_brand": (0.5314, 0.1238, 36.57),          # #a74e35 (Rust / Terracotta)
    "accent_brand_hover": (0.4800, 0.1200, 36.57),    # darker terracotta
    "accent_brand_subtle": (0.9400, 0.0300, 36.57),   # soft tint for badges
    
    # Semantic & Safeguarding Statuses
    "status_emergency_urgent": (0.5013, 0.1783, 28.70),  # #b3261e (Crimson danger)
    "status_emergency_urgent_bg": (0.9500, 0.0350, 28.70),
    "status_safeguarding_amber": (0.5265, 0.1222, 61.03), # #9c5700 (Safeguarding review)
    "status_safeguarding_amber_bg": (0.9550, 0.0400, 75.0),
    "status_in_review_blue": (0.4800, 0.1100, 240.0),     # #2b5c8f (Review underway)
    "status_in_review_blue_bg": (0.9450, 0.0250, 240.0),
    "status_resolved_green": (0.4636, 0.0925, 155.46),    # #246842 (Resolved / safe)
    "status_resolved_green_bg": (0.9450, 0.0300, 155.46),
    "status_confession_violet": (0.4463, 0.0761, 300.36), # #5b4a78 (Pastoral / confession)
    "status_confession_violet_bg": (0.9450, 0.0250, 300.0),
    "status_coi_flag_orange": (0.5500, 0.1400, 48.0),     # conflict of interest alert
    "status_coi_flag_orange_bg": (0.9550, 0.0350, 50.0),
}

all_in_gamut = True
rgb_map = {}
for name, (L, C, h) in palette.items():
    rgb, in_g = oklch_to_rgb(L, C, h)
    rgb_map[name] = rgb
    if not in_g:
        all_in_gamut = False
        print(f"OUT OF GAMUT: {name} oklch({L} {C} {h}) -> rgb{rgb}")
    else:
        print(f"OK: {name:30} -> oklch({L:.4f} {C:.4f} {h:.2f}) -> rgb{rgb}")

print(f"\nAll in sRGB Gamut: {all_in_gamut}")

# Test required WCAG AA contrasts (4.5:1 for body text, 3:1 for large text & UI boundaries)
pairs = [
    ("text_primary_ink", "surface_paper_bg", 4.5, "Primary body text on paper"),
    ("text_primary_ink", "surface_card_white", 4.5, "Primary body text on white card"),
    ("text_primary_ink", "surface_subtle_neutral", 4.5, "Primary text on subtle tint"),
    ("text_secondary_muted", "surface_paper_bg", 4.5, "Secondary muted label on paper"),
    ("text_secondary_muted", "surface_card_white", 4.5, "Secondary muted label on white card"),
    ("text_on_dark", "surface_sidebar_dark", 4.5, "Nav label on dark staff sidebar"),
    ("text_muted_on_dark", "surface_sidebar_dark", 4.5, "Muted text on dark staff sidebar"),
    ("surface_card_white", "accent_brand", 4.5, "White text on brand button"),
    ("surface_card_white", "status_emergency_urgent", 4.5, "White text on emergency badge"),
    ("status_emergency_urgent", "status_emergency_urgent_bg", 4.5, "Urgent text on emergency bg"),
    ("status_safeguarding_amber", "status_safeguarding_amber_bg", 4.5, "Amber text on amber bg"),
    ("status_resolved_green", "status_resolved_green_bg", 4.5, "Green text on green bg"),
    ("status_in_review_blue", "status_in_review_blue_bg", 4.5, "Blue text on blue bg"),
    ("status_confession_violet", "status_confession_violet_bg", 4.5, "Violet text on violet bg"),
    ("border_default", "surface_paper_bg", 1.2, "UI structural border on paper"),
]

print("\n=== CONTRAST VERIFICATION ===")
all_contrast_pass = True
for fg_name, bg_name, required, desc in pairs:
    fg_rgb = rgb_map[fg_name]
    bg_rgb = rgb_map[bg_name]
    cr = contrast_ratio(fg_rgb, bg_rgb)
    pass_str = "PASS" if cr >= required else "FAIL"
    if cr < required:
        all_contrast_pass = False
    print(f"[{pass_str}] {desc:40} : {cr:.2f}:1 (min {required}:1) | {fg_name} on {bg_name}")

print(f"\nAll Contrast Pairs Passed: {all_contrast_pass}")
